// 单独授权的灾备演练。只向本次新建的内部网络和全新空卷导入，不接管或改写原安装。
import {existsSync,lstatSync,mkdirSync,readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {parseEnv} from 'node:util'
import {pythonActions} from './permissions.mjs'
import {authenticate,checkMounts,mountRuntime,runtime,validateImages} from './csharp.mjs'
import {check,docker,hash,healthy,hex,inspect,read,save,vacant} from './common.mjs'
import {counts,decrypt,reconciliation,recoveryInput} from './backup.mjs'
import {checkAccess,checkTrigger,grants,identity,layout,online,provision,revoke,sql} from './database.mjs'
const [file,expected,dir,confirm,backend='python',frontend,mode]=process.argv.slice(2)
const cs=backend==='csharp'
if (!file) {console.log('See README: isolated recovery only. Provide backup path, SHA256, fresh private folder and approval.');process.exit(0)}
process.umask(0o077)
let s
try {
  check(confirm==='APPROVED-NEW-INSTANCE' && resolve(dir)===dir && (cs || !existsSync(dir)),'Require new approved destination')
  const data=readFileSync(file)
  check(hash(data)===expected,'Backup digest mismatch')
  const [key,password]=recoveryInput(read(0))
  const b=decrypt(data,key)
  check((b.backend??'python')===backend && ['python','csharp'].includes(backend) && (cs || !b.version.backend && !frontend && !mode),'Wrong backup backend')
  if (cs) {
    check(b.version.backend==='csharp' && b.frontend===frontend && b.version.frontend===frontend && ['ts','js'].includes(frontend) &&
      b.mode===mode && b.version.mode===mode && ['Daily','ReadOnly'].includes(mode) &&
      b.tls?.server==='mysql' && b.tls.trust==='VerifyFull' && b.version.caDigest===hash(b.tls.ca) &&
      b.version.runtimeDigest===hash(JSON.stringify(JSON.parse(b.app))),'Wrong combination or damaged C# material')
    if (process.platform==='darwin') check(mode===(frontend==='js'?'Daily':'ReadOnly') &&
      dir.includes('/mac/csharp/'+frontend+'/'),'Wrong rehearsal destination')
  }
  check(/^pw[a-f0-9]{12}$/.test(b.database) && password && /^sha256:[a-f0-9]{64}$/.test(b.version.image),'Invalid manifest')
  // 恢复固定使用备份的原镜像及同版授权，旧 actions 标记随原输入读取。
  const app=cs?{MYSQL_PASSWORD:hex(24)}:parseEnv(b.app)
  if (!cs) pythonActions({},app)
  const endpoint=docker(['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'])
  check(process.platform==='darwin' ? endpoint==='unix://'+homedir()+'/.docker/run/docker.sock' :
    process.platform==='win32' && endpoint.toLowerCase()==='npipe:////./pipe/dockerdesktoplinuxengine','Local Docker required')
  const image=b.version.image
  check(inspect('image',image).Id===image,'Original production image required')
  if (cs) {
    const m={csharp:image,maintenance:b.version.maintenance,commit:b.version.commit,platform:b.version.platform}
    validateImages(m,m.commit,id=>inspect('image',id))
  }
  // 同一恢复命令遇中断，仅允许封存本次全新 C# 恢复实例，不重做导入。
  if (existsSync(dir)) {
    const path=join(dir,'recovery.json')
    check(lstatSync(dir).isDirectory() && lstatSync(path).isFile() && lstatSync(path).nlink===1,'Linked recovery record')
    const old=JSON.parse(read(path))
    check(cs && old.phase==='restore' && old.site===dir && old.package===expected && old.original===b.uuid &&
      old.uuid!==b.uuid && /^[a-f0-9-]{36}$/.test(old.uuid) && old.id===b.database &&
      /^[a-f0-9]{64}$/.test(old.netId) && /^sha256:[a-f0-9]{64}$/.test(old.mysql) &&
      old.backend===backend && old.frontend===frontend && old.mode===mode && old.image===image && old.maintenance===b.version.maintenance &&
      /^pwrestore[a-f0-9]{12}$/.test(old.project) && old.network===old.project+'_default' &&
      old.volume===old.project+'_mysql_data' && old.tls===old.project+'-tls' && !old.current && !old.candidate &&
      /^\d+(\.\d+){3}\/\d+(\.\d+){3}$/.test(old.host) && /^[a-f0-9]{64}$/.test(old.db) &&
      Number.isSafeInteger(old.pid) && old.pid>0,'Not an interrupted recovery')
    try { process.kill(old.pid,0); throw new Error('Recovery process still present') }
    catch (error) { if (error.code!=='ESRCH') throw error }
    identity(old)
    s=old
    online(s)
    revoke(s,'migrator')
    save(path,{...s,phase:'sealed'})
    throw new Error('Interrupted import sealed; a fresh destination is required')
  }
  mkdirSync(dir,{mode:0o700})
  const id=b.database
  const project='pwrestore'+hex(6)
  s={project,id,network:project+'_default',volume:project+'_mysql_data',evidence:project+'-evidence',original:b.uuid,image}
  if (cs) Object.assign(s,{site:dir,package:expected,pid:process.pid,backend,frontend,mode,maintenance:b.version.maintenance,tls:project+'-tls'})
  const record=phase=>{s.phase=phase;save(join(dir,'recovery.json'),s);console.log(phase)}
  provision(s,dir,record)
  check(s.uuid!==b.uuid,'Refuse source instance')
  const account="'migrator'@'"+s.host+"'"
  const pwd=hex(24)
  const old='DEFINER=`migrator`@`'+b.host+'`'
  check(b.sql.split(old).length===4,'Expected three audited triggers')
  const dump=b.sql.replaceAll(old,'DEFINER=`migrator`@`'+s.host+'`')
  record('restore')
  sql(s,`CREATE USER ${account} IDENTIFIED BY '${pwd}' ACCOUNT LOCK`)
  try {
    sql(s,`GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,SELECT,TRIGGER ON ${id}.* TO ${account};
      ALTER USER ${account} ACCOUNT UNLOCK`)
    docker(['run','--rm','-i','--network',s.network,'-e','MYSQL_PWD',s.mysql,'mysql','--default-character-set=utf8mb4',
      '-hmysql','-umigrator',id],{input:dump,env:{...process.env,MYSQL_PWD:pwd}})
  } finally {
    revoke(s,'migrator',pwd)
  }
  if (cs) record('import-closed')
  grants(s,app)
  if (cs) {
    checkAccess(s)
    const original=JSON.parse(b.app)
    check(original.Runtime.ServerUuid===b.uuid && original.Runtime.Account==='pwapp@'+b.tls.source &&
      original.Runtime.Database===id && s.caDigest!==b.version.caDigest,'Stale database binding')
    const settings=JSON.parse(b.settings['settings.json'])
    const doc=runtime(s,app.MYSQL_PASSWORD,settings.backend,original)
    const c=s.current={image,uid:b.version.uid,volume:project+'-profiles',logs:project+'-logs'}
    record('rebind')
    let observation
    if (b.settings['observation.json']) {
      const old=JSON.parse(b.settings['observation.json'])
      check(old.target.schema===id && old.target.serverUuid===b.uuid,'Wrong observation binding')
      old.target.serverUuid=s.uuid
      observation=JSON.stringify(old)
    }
    mountRuntime(s,c,doc,observation)
    save(join(dir,'runtime.json'),doc)
  }
  const profiles=join(dir,'profiles')
  if (!cs) {
    mkdirSync(profiles,{mode:0o700})
    for (const name of ['task.json','obs.json','consumers.json']) {
      if (Object.hasOwn(b.settings,name)) save(join(profiles,name),b.settings[name])
    }
  }
  const probe=()=>{
    check(counts(s)===b.counts && reconciliation(s)===b.reconciliation,'Restored schema, keys or counts differ')
    if (cs) {
      checkAccess(s)
      const c=s.current
      checkMounts(c)
      const name=project+'-backend'
      vacant('container',name)
      c.api=docker(['run','--pull=never','--rm','-d','--name',name,'--network',s.network,
        '-v',c.volume+':/run/pw:ro','-v',c.logs+':/app/logs','-e','DOTNET_ENVIRONMENT=Production',
        '-e','ASPNETCORE_ENVIRONMENT=Production','-e','AIIS_RUNTIME_CONFIG=/run/pw/runtime.json',image])
      record('probe-csharp')
      try {
        healthy(c.api)
        authenticate(c.api,password)
      } finally {
        docker(['stop','-t','60',c.api])
        delete c.api
      }
      return
    }
    checkTrigger(s,app,image)
    const env={...app,BACKEND_WORKERS:'1',MYSQL_DATABASE:id,MYSQL_HOST:'mysql',MYSQL_PORT:'3306',MYSQL_USER:'pwapp',TASK_INTEGRATION_ENABLED:'false'}
    docker(['run','--rm','-i','--network',s.network,'-v',profiles+':/run/pw:ro',...Object.keys(env).flatMap(k=>['-e',k]),image,'python','-c',`
import sys,subprocess,time,httpx
server=subprocess.Popen(['python','main.py'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(90):
  try:
   if httpx.get('http://127.0.0.1:8000/health').is_success: break
  except httpx.TransportError: pass
  time.sleep(1)
 url='http://127.0.0.1:8000/api/v1/auth/'
 token=httpx.post(url+'login',json={'username':'admin','password':sys.stdin.read()}).raise_for_status().json()['data']['accessToken']
 assert httpx.get(url+'me',headers={'Authorization':'Bearer '+token}).raise_for_status().json()['data']['role']=='admin'
finally:
 server.terminate()
 server.wait(timeout=60)
`],{input:password,env:{...process.env,...env}})
  }
  s.layout=layout(s)
  probe()
  docker(['restart',s.db])
  online(s)
  check(layout(s)===s.layout,'Restore schema changed on restart')
  probe()
  record('verified-offline')
} catch (e) {
  console.error('Recovery refused or incomplete',s?.phase??'verification',e.constructor===Error && !e.code ? e.message : 'check backup and key')
  process.exitCode=1
} finally {
  if (s?.db && identity(s)) docker(['stop','-t','90',s.db])
}
