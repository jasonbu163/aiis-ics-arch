// 单套 C# 使用已核准的本机镜像；共库首装从同一提交构建并核对镜像。
import {matchesPort,portOverlay} from './endpoints.mjs'
import {lstatSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {check,digest,docker,hash,inspect,json,manifest,read,run,save,vacant} from './common.mjs'
const base=join(import.meta.dirname,'../csharp-javascript')
const imageId=/^sha256:[a-f0-9]{64}$/
export function validateImages(m,commit,get) {
  check(/^[a-f0-9]{40}$/.test(commit) && m.commit===commit && imageId.test(m.csharp) && imageId.test(m.maintenance) &&
    m.csharp!==m.maintenance && /^linux\/(arm64|amd64)$/.test(m.platform),'Expected audited local image IDs and source commit')
  const app=get(m.csharp),maint=get(m.maintenance)
  for (const [image,id] of [[app,m.csharp],[maint,m.maintenance]]) {
    check(image.Id===id && image.Os+'/'+image.Architecture===m.platform,'Image platform or identity mismatch')
  }
  check(app.Config.User==='app' && app.Config.Entrypoint?.join()==='dotnet,AIIS.Backend.Api.dll,--aiis-container' &&
    app.Config.Healthcheck?.Test?.join()==='CMD,dotnet,AIIS.Backend.Api.dll,--aiis-ready' &&
    app.Config.Env.includes('SSL_CERT_FILE=/run/pw/ca.pem') && app.Config.Env.includes('SSL_CERT_DIR=/etc/aiis-empty-certs'),
    'BE-021 production image required')
  check(maint.Config.Cmd?.join()==='python,main.py' && !maint.Config.Entrypoint?.length &&
    maint.Config.WorkingDir==='/app','Wrong Python maintenance image')
}
// 共库首装直接构建同一干净提交的两个镜像，后续使用不可变 ID。
export function sharedImages(commit) {
  const root=resolve(import.meta.dirname,'../../..')
  const git=(...args)=>run('git',['-C',root,...args])
  check(process.platform==='win32' && git('rev-parse','HEAD')===commit &&
    !git('status','--porcelain','--untracked-files=all'),'Clean Windows checkout required')
  const build=name=>{
    console.log('Building backend-'+name)
    return docker(['build','--quiet',join(root,'platform-world','backend-'+name)],{timeout:1800000})
  }
  const m={commit,platform:'linux/amd64',csharp:build('csharp'),maintenance:build('python')}
  check(git('rev-parse','HEAD')===commit && !git('status','--porcelain','--untracked-files=all'),'Checkout changed')
  return verifyImages(m,commit)
}
export function materials(site,commit) {
  const path=join(site,'..','PW-images.json')
  const st=lstatSync(path)
  check(st.isFile() && st.nlink===1 && st.size<=1024,'Private local image manifest required')
  const m=json(path)
  const endpoint=docker(['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'])
  check(process.platform==='darwin'?endpoint==='unix://'+homedir()+'/.docker/run/docker.sock':
    process.platform==='win32' && endpoint.toLowerCase()==='npipe:////./pipe/dockerdesktoplinuxengine','Local Desktop required')
  return verifyImages(m,commit)
}
export function verifyImages(m,commit) {
  validateImages(m,commit,id=>inspect('image',id))
  const uid=docker(['run','--pull=never','--rm','--network','none','--entrypoint','id',m.csharp,'-u'])
  check(/^[1-9]\d*$/.test(uid),'Non-root app UID required')
  docker(['run','--pull=never','--rm','--network','none',m.maintenance,'python','-c',
    "import cryptography,pymysql,pathlib; assert all(pathlib.Path(p).is_file() for p in ['main.py','scripts/maintenance/bootstrap_or_migrate_schema.py'])"])
  return {csharp:m.csharp,maintenance:m.maintenance,platform:m.platform,uid}
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  if (!process.argv[2]) console.log('Use pw.ps1 install -Backend csharp')
  else try {
    const images=materials(process.argv[2],process.argv[3])
    console.log('Local C# and maintenance images verified',images.platform,images.csharp,images.maintenance)
  } catch { console.error('Missing or invalid local PW-images.json, Docker Desktop or image. No installation created.');process.exitCode=1 }
}
export function createVolume(name,owner) {
  vacant('volume',name)
  docker(['volume','create','--label','pw.site='+owner,name])
  check(inspect('volume',name).Labels['pw.site']===owner,'Volume owner mismatch')
}
export function certificates(s) {
  // 通过维护镜像的锁定 cryptography 生成每实例独立根和服务器证书。根私钥不落盘。
  const uid=docker(['run','--rm','--pull=never','--network','none','--entrypoint','id',s.mysql,'-u','mysql'])
  check(/^[1-9]\d*$/.test(uid),'MySQL UID required')
  createVolume(s.tls,s.project)
  const code=`
import datetime as dt,os,sys
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization as ser
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID,ExtendedKeyUsageOID
uid=int(sys.argv[1])
os.umask(0o077)
now=dt.datetime.now(dt.timezone.utc)
def key():return rsa.generate_private_key(65537,3072)
def name(value):return x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,value)])
def cert(subject,issuer,k):
 return x509.CertificateBuilder().subject_name(subject).issuer_name(issuer).public_key(k.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-dt.timedelta(minutes=5)).not_valid_after(now+dt.timedelta(days=365))
ca,server=key(),key()
root=name('PW '+sys.argv[2])
anchor=cert(root,root,ca).add_extension(x509.BasicConstraints(ca=True,path_length=0),critical=True).sign(ca,hashes.SHA256())
leaf=cert(name('mysql'),root,server).add_extension(x509.SubjectAlternativeName([x509.DNSName('mysql')]),critical=False).add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]),critical=False).sign(ca,hashes.SHA256())
pem=ser.Encoding.PEM
for file,data in [('ca.pem',anchor.public_bytes(pem)),('server.pem',leaf.public_bytes(pem)),('server.key',server.private_bytes(pem,ser.PrivateFormat.PKCS8,ser.NoEncryption()))]:
 path='/out/'+file
 with open(path,'xb') as f:f.write(data)
 os.chmod(path,0o400)
 os.chown(path,uid,-1)
os.chmod('/out',0o700)
os.chown('/out',uid,-1)
print(anchor.public_bytes(pem).decode(),end='')
`
  const ca=docker(['run','--rm','--pull=never','--network','none','-v',s.tls+':/out',s.maintenance,'python','-c',code,uid,s.project])+'\n'
  check(ca.startsWith('-----BEGIN CERTIFICATE-----') && !ca.includes('PRIVATE'),'Certificate generation failed')
  save(join(s.site,'ca.pem'),ca)
  s.caDigest=hash(ca)
}
export function runtime(s,password,options,template=json(join(base,'runtime.example.json'))) {
  check(['ReadOnly','Daily'].includes(s.mode) && /^[0-9a-f]{48}$/.test(password) && /^[0-9a-f-]{36}$/.test(s.uuid) &&
    /^pw[0-9a-f]{12}$/.test(s.id) && /^\d+(\.\d+){3}\/\d+$/.test(s.source),'Invalid C# runtime target')
  template.Runtime={ConnectionString:'Server=mysql;Port=3306;Database='+s.id+';User ID=pwapp;Password='+password,
    Database:s.id,Account:'pwapp@'+s.source,ServerUuid:s.uuid,AccessMode:s.mode,
    SigningKeyBase64:randomBytes(32).toString('base64'),BindingKeyBase64:randomBytes(32).toString('base64')}
  template.Auth={PermissionMode:'actions',SupervisorPermissionsJson:options.SUPERVISOR_API_PERMISSIONS_JSON??'[]',
    OperatorPermissionsJson:options.OPERATOR_API_PERMISSIONS_JSON??'[]'}
  template.Modules.Scheduling.Adopted=options.SCHEDULING_ADOPTED==='true'
  template.Modules.Acquisition.Adopted=options.ACQUISITION_ADOPTED==='true'
  return template
}
export function mountRuntime(s,c,doc,observation) {
  const ca=read(join(s.site,'ca.pem'))
  check(hash(ca)===s.caDigest && doc.Runtime.Database===(s.external?s.database:s.id) && doc.Runtime.ServerUuid===s.uuid &&
    doc.Runtime.Account===(s.external?(s.mode==='Daily'?'pw_ics_app@':'pw_ics_ro@'):'pwapp@')+s.source && doc.Runtime.AccessMode===s.mode,'Wrong runtime identity')
  if (observation) {
    const {target}=JSON.parse(observation)
    check(target.schema===(s.external?s.database:s.id) && target.serverUuid===s.uuid && Buffer.byteLength(observation)<=1048576,'Observation target mismatch')
    doc.Profiles.Observation='observation.json'
    c.observationDigest=hash(observation)
  }
  const reuseLogs=s.external && c.logs===s.current?.logs
  createVolume(c.volume,s.id)
  if (!reuseLogs) createVolume(c.logs,s.id)
  const payload=JSON.stringify(doc)
  docker(['run','--rm','-i','--pull=never','--network','none','--user','0','--entrypoint','sh',
    '-v',c.volume+':/private',...(reuseLogs?[]:['-v',c.logs+':/out']),c.image,'-ec',
    'umask 077; IFS= read -r runtime; printf %s "$runtime" > /private/runtime.json; cat > /private/ca.pem; chmod 400 /private/*; chmod 700 /private; chown -R app:app /private'+
      (reuseLogs?'':'; chmod 700 /out; chown -R app:app /out')],
    {input:payload+'\n'+ca})
  if (observation) docker(['run','--rm','-i','--pull=never','--network','none','--entrypoint','sh',
    '-v',c.volume+':/private',c.image,'-ec','umask 077; cat > /private/observation.json; chmod 400 /private/observation.json'],{input:observation})
  c.runtimeDigest=hash(payload)
  c.caDigest=s.caDigest
  checkMounts(c)
}
export function checkMounts(c) {
  const files=c.observationDigest?['runtime.json','ca.pem','observation.json']:['runtime.json','ca.pem']
  const report=docker(['run','--rm','--pull=never','--network','none','--entrypoint','sh',
    '-v',c.volume+':/run/pw:ro','-v',c.logs+':/app/logs',c.image,'-ec',
    'cd /run/pw; test -w /app/logs; test ! -w /run/pw; test "$(ls -A | wc -l)" -eq "$#"; stat -c %u:%a /run/pw /app/logs "$@"; sha256sum "$@"','sh',...files])
  const digests=[c.runtimeDigest,c.caDigest,c.observationDigest]
  check(report.split('\n').join('|')===[c.uid+':700',c.uid+':700',...files.map(()=>c.uid+':400'),
    ...files.map((name,i)=>digests[i]+'  '+name)].join('|'),'C# runtime permission or digest mismatch')
}
export function csModel(s,c,site) {
  const file=join(site,c.version,'compose.env')
  const vars={PW_BACKEND_IMAGE:c.image,PW_DB_NETWORK:s.network,PW_PRIVATE_VOLUME:c.volume,PW_LOG_VOLUME:c.logs,
    PW_DIST_DIR:c.dist,PW_LOG_DIR:site,PW_RUNTIME_DIR:site,PW_NGINX:c.nginx,PW_WEB_PORT:s.port}
  save(file,Object.entries(vars).map(([k,v])=>k+"='"+String(v).replaceAll('\\','/')+"'").join('\n')+'\n')
  const cmd=['compose','-p',c.project,'--env-file',file,'-f',join(base,'docker-compose.prod.yml'),'-f',join(import.meta.dirname,'csharp.yml')]
  portOverlay(cmd,join(site,c.version),true,c.ports)
  const model=JSON.parse(docker([...cmd,'config','--format','json']))
  const {backend:b,web:w}=model.services
  check(Object.keys(model.services).length===2 && b.image===c.image && !b.build && matchesPort(b.ports,c.ports?.api,18108) && !b.extra_hosts &&
    b.pull_policy==='never' && w.pull_policy==='never' && b.environment.DOTNET_ENVIRONMENT==='Production' &&
    b.environment.ASPNETCORE_ENVIRONMENT==='Production' && b.environment.AIIS_RUNTIME_CONFIG==='/run/pw/runtime.json' &&
    Object.keys(b.environment).length===3 && model.networks.database.name===s.network &&
    Object.keys(b.networks).sort().join()==='app,database' && Object.keys(w.networks).join()==='app' &&
    model.volumes.private.name===c.volume && model.volumes.logs.name===c.logs && b.volumes.length===2 &&
    b.volumes.some(v=>v.target==='/run/pw'&&v.source==='private'&&v.read_only) &&
    b.volumes.some(v=>v.target==='/app/logs'&&v.source==='logs'&&!v.read_only) &&
    matchesPort(w.ports,c.ports?.web??{ip:'127.0.0.1',port:s.port},80) &&
    w.volumes.length===2 && w.volumes.every(v=>v.read_only) && w.image.startsWith('nginx:1.27-alpine@sha256:'),'Unsafe C# compose')
  return {cmd,b,w}
}
export function composeCs(s,c,site,externalDoc) {
  const dir=join(site,c.version)
  const doc=externalDoc??runtime(s,read(join(site,'application.secret')),json(join(dir,'settings/settings.json')).backend)
  const observation=json(join(dir,'settings/settings.json')).files['observation.json']?read(join(dir,'settings/observation.json')):undefined
  if (observation) doc.Profiles.Observation='observation.json'
  save(join(dir,'runtime.json'),doc)
  c.conf=digest([manifest(join(dir,'settings')),hash(read(join(dir,'runtime.json'))),hash(read(c.nginx))])
  mountRuntime(s,c,doc,observation)
  createCs(s,c,site)
}
export function createCs(s,c,site) {
  const {cmd,b,w}=csModel(s,c,site)
  c.nginxImage=inspect('image',w.image).Id
  docker([...cmd,'create','--no-build','--pull','never'])
  c.api=inspect('container',b.container_name).Id
  c.web=inspect('container',w.container_name).Id
}
// 容器内使用现有 .NET readiness 和本地 HTTP。请求经标准输入，口令与令牌不进入参数或输出。
export function authenticate(api,password) {
  docker(['exec',api,'dotnet','AIIS.Backend.Api.dll','--aiis-ready'])
  function request(method,path,body='',token='') {
    const input=[method+' /api/v1/'+path+' HTTP/1.0','Host: localhost','Connection: close','Content-Type: application/json',
      'Content-Length: '+Buffer.byteLength(body),...(token?['Authorization: Bearer '+token]:[]),'',body].join('\r\n')
    const response=docker(['exec','-i',api,'bash','-ec','exec 3<>/dev/tcp/127.0.0.1/18108; cat >&3; cat <&3'],{input,timeout:15000})
    const [headers,text]=response.split('\r\n\r\n')
    return {status:Number(headers.split(' ')[1]),text}
  }
  check(request('GET','auth/me').status===401,'Expected anonymous rejection')
  if (!password) return
  const auth=request('POST','auth/login',JSON.stringify({username:'admin',password}))
  check(auth.status===200,'C# sign-in rejected')
  const token=JSON.parse(auth.text).data.accessToken
  const me=request('GET','auth/me','',token)
  check(me.status===200 && JSON.parse(me.text).data.role==='admin' &&
    request('GET','plans?page=1&pageSize=5','',token).status===200,'C# role or Plan read failed')
}
