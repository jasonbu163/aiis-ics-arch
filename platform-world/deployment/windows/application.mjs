// 每个候选使用独立项目。只允许经检查的容器按原 ID 启停。
import {addresses,matchesContainer,matchesPublished,matchesPort,portOverlay} from './endpoints.mjs'
import {join} from 'node:path'
import {check,digest,docker,hash,healthy,inspect,manifest,read,save} from './common.mjs'
import {composeCs,authenticate,checkMounts} from './csharp.mjs'
import {checkAccess,layout,online,quiet,sql} from './database.mjs'
export function compose(s,c,site) {
  if (s.backend==='csharp') return composeCs(s,c,site)
  const base=join(import.meta.dirname,'..')
  const dir=join(site,c.version)
  const file=join(dir,'compose.env')
  const vars={PW_BACKEND_IMAGE:c.tag,PW_DB_NETWORK:s.network,PW_PRIVATE_VOLUME:c.volume,PW_DIST_DIR:c.dist,
    PW_LOG_DIR:join(site,'logs'),PW_ENV_FILE:join(dir,'app.env'),PW_NGINX:c.nginx,FRONTEND_HOST_PORT:s.port}
  save(file,Object.entries(vars).map(([k,v])=>k+"='"+String(v).replaceAll('\\','/')+"'").join('\n')+'\n')
  const cmd=['compose','-p',c.project,'--env-file',file,'-f',join(base,'python-'+s.variant,'docker-compose.prod.yml'),
    '-f',join(base,'docker-compose.app-private.yml'),'-f',join(import.meta.dirname,'application.yml')]
  portOverlay(cmd,dir,false,c.ports)
  const config=JSON.parse(docker([...cmd,'config','--format','json']))
  const {backend:b,frontend:f}=config.services
  check(Object.keys(config.services).length===2 && matchesPort(b.ports,c.ports?.api,8000) && !b.extra_hosts && !b.build && b.image===c.tag &&
    b.volumes.length===3 && b.volumes.some(v=>v.target==='/run/pw' && v.read_only && v.source==='private_profiles') &&
    config.volumes.private_profiles.name===c.volume && config.networks.dbnet.name===s.network &&
    Object.keys(b.networks).sort().join()==='dbnet,default' && Object.keys(f.networks).join()==='default' &&
    matchesPort(f.ports,c.ports?.web??{ip:'127.0.0.1',port:s.port},80) &&
    f.volumes.length===2 && f.volumes.every(v=>v.read_only) && f.image.startsWith('nginx:1.27-alpine@sha256:'),'Unsafe application compose')
  c.nginxImage=inspect('image',f.image).Id
  check(inspect('image',c.tag).Id===c.image,'Changed backend image')
  docker([...cmd,'create','--no-build','--pull','never'])
  c.api=inspect('container',b.container_name).Id
  c.web=inspect('container',f.container_name).Id
}
export function verify(s,c,site) {
  const dir=join(site,c.version)
  check(digest(manifest(c.dist))===c.assets &&
    digest([manifest(join(dir,'settings')),hash(read(join(dir,s.backend==='csharp'?'runtime.json':'app.env'))),hash(read(c.nginx))])===c.conf,'Runtime files changed')
  const api=inspect('container',c.api)
  const web=inspect('container',c.web)
  check(api.Id===c.api && web.Id===c.web && api.Image===c.image && web.Image===c.nginxImage &&
    [api,web].every(n=>n.Config.Labels['com.docker.compose.project']===c.project) &&
    api.Mounts.some(m=>m.Name===c.volume && m.Destination==='/run/pw' && !m.RW) &&
    inspect('volume',c.volume).Labels['pw.site']===s.id,'Application identity mismatch')
  if (s.external) check(matchesContainer(web,c.ports?.web??{ip:'127.0.0.1',port:s.port},80) &&
    matchesContainer(api,c.ports?.api,s.backend==='csharp'?18108:8000),'Unexpected external port bindings')
  if (s.backend==='csharp') {
    check(api.Mounts.length===2 && api.Mounts.some(m=>m.Name===c.logs && m.RW && m.Destination==='/app/logs') &&
      inspect('volume',c.logs).Labels['pw.site']===s.id && (s.external||!Object.keys(api.HostConfig.PortBindings??{}).length) &&
      Object.keys(api.NetworkSettings.Networks).sort().join()===[s.network,c.project+'_app'].sort().join() &&
      Object.keys(web.NetworkSettings.Networks).join()===c.project+'_app' && c.caDigest===s.caDigest,'C# network or mounts')
  }
  return [api.State.Running,web.State.Running]
}
export function halt(s,c,site) {
  const [api,web]=verify(s,c,site)
  if (web) docker(['stop','--signal','SIGQUIT','-t','60',c.web])
  if (api) docker(['stop','-t','90',c.api])
  check(!verify(s,c,site).some(Boolean) && [c.web,c.api].every(id=>inspect('container',id).State.ExitCode!==137),'Unclean shutdown, reconcile writes')
  if (!s.external) quiet(s)
}
export function start(s,c,site,password) {
  const [api,web]=verify(s,c,site)
  if (s.external) throw new Error("Use the external database entry")
  online(s)
  check(layout(s)===s.layout && sql(s,`SELECT COUNT(*) FROM ${s.id}.users WHERE role='admin' AND is_active=1`)!=='0','Schema or admin mismatch')
  if (s.backend==='csharp') { checkAccess(s); checkMounts(c) }
  startWeb(s,c,site,password,api,web)
}
export function startWeb(s,c,site,password,api,web) {
  if (!api) docker(['start',c.api])
  healthy(c.api)
  if (s.external && c.ports) check(matchesPublished(inspect('container',c.api),c.ports.api,s.backend==='csharp'?18108:8000),'API port not published')
  if (s.backend==='csharp') authenticate(c.api,password)
  else pythonProbe(c,site,password)
  if (!web) docker(['start',c.web])
  healthy(c.web)
  if (s.external && c.ports) check(matchesPublished(inspect('container',c.web),c.ports.web,80),'Web port not published')
  const base=s.external?addresses(c.ports,s.port):'http://127.0.0.1:'+s.port
  const body=docker(['exec',c.web,'wget','-qO-','http://127.0.0.1/'])
  check(body===read(join(c.dist,'index.html')).trim(),'Web version mismatch')
  docker(['exec',c.web,'wget','-qO-','http://127.0.0.1/api/v1/health'])
  console.log('Ready',base,c.version,c.commit)
  if (s.backend==='csharp') {
    const {Modules}=JSON.parse(read(join(site,c.version,'runtime.json')))
    console.log('C#',s.mode,'Observation profile:',!!c.observationDigest,'Acquisition adopted:',Modules.Acquisition.Adopted,
      'Scheduling adopted:',Modules.Scheduling.Adopted,'User management writes, machine writes and control unavailable.')
  }
}
function pythonProbe(c,site,password) {
  const expected=manifest(join(site,c.version,'settings'))
  delete expected['settings.json']
  const probe=`
import httpx,sys,os,hashlib,json
request=json.load(sys.stdin)
assert {f.name:hashlib.sha256(open(f.path,'rb').read()).hexdigest() for f in os.scandir('/run/pw')}==request['files']
assert os.stat('/run/pw').st_uid==0 and os.stat('/run/pw').st_mode&0o777==0o700
for f in os.scandir('/run/pw'): assert f.stat().st_uid==0 and f.stat().st_mode&0o777==0o600
base='http://127.0.0.1:8000/api/v1/auth/'
assert httpx.get(base+'me').status_code in (401,403)
pwd=request['password']
if pwd:
 data=httpx.post(base+'login',json={'username':'admin','password':pwd}).raise_for_status().json()['data']
 me=httpx.get(base+'me',headers={'Authorization':'Bearer '+data['accessToken']}).raise_for_status().json()['data']
 assert me['role']=='admin' and me['username']=='admin' and me['isActive']
`
  docker(['exec','-i',c.api,'python','-c',probe],{input:JSON.stringify({files:expected,password:password??''})})
}
