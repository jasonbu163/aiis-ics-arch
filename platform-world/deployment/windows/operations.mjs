// pw.ps1 的内部入口。一次操作持有一个排他锁，状态按阶段原子落盘。
import {appendFileSync,closeSync,existsSync,mkdirSync,openSync,writeFileSync,statfsSync,unlinkSync,lstatSync} from 'node:fs'
import {createServer} from 'node:net'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {check,validateSite,docker,hash,hex,json,read,save} from './common.mjs'
import {materials} from './csharp.mjs'
import {build} from './build.mjs'
import {checkAccess,identity,initialize,layout,online,provision,revoke} from './database.mjs'
import {compose,halt,start,verify} from './application.mjs'
import {backup} from './backup.mjs'
const [action,front,site,choice='stored']=process.argv.slice(2)
if (!action) {console.log('Use pw.ps1 help');process.exit(0)}
process.umask(0o077)
const local=process.platform==='darwin'
const file=join(site,'state.json')
const lock=join(site,'operation.lock')
let s,fd
function record(phase) {
  s.phase=phase
  save(file,s)
  appendFileSync(join(site,'history.jsonl'),JSON.stringify({time:new Date(Date.now()+28800000).toISOString().replace('Z','+08:00'),
    phase,project:s.project,network:s.network,volume:s.volume,db:s.db,uuid:s.uuid,current:s.current?.version,candidate:s.candidate})+'\n',{mode:0o600})
  console.log(phase)
}
async function portFree(port) {
  const server=createServer()
  await new Promise((ok,fail)=>server.once('error',()=>fail(new Error('Loopback port occupied'))).listen(port,'127.0.0.1',ok))
  server.close()
}
function stopDB() {
  if (identity(s)) docker(['stop','-t','90',s.db])
  check(!identity(s),'Database still running')
}
function preflight() {
  const endpoint=docker(['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'])
  check(local ? endpoint==='unix://'+homedir()+'/.docker/run/docker.sock' :
    /^npipe:\/\/\/\/\.\/pipe\/dockerDesktopLinuxEngine$/i.test(endpoint),'Local Docker Desktop only')
  check(docker(['info','--format','{{.OSType}}'])==='linux','Linux containers required')
  check(docker(['compose','run','--help']).includes('--env-from-file'),'Upgrade Compose')
}
async function execute() {
  check(['install','update','backup','start','stop'].includes(action) && ['ts','js'].includes(front),'Bad arguments')
  check(!/['\r\n$]/.test(site) && (local ? /^\/.*\/\.local\/ARCH-PW-006\/(dev|qa)\/mac\/(python|csharp)\/(ts|js)\/[\w-]+\/site$/.test(site) :
    process.platform==='win32' && site===join(process.env.LOCALAPPDATA,'AIIS','PW')) && site===resolve(site),'Invalid site')
  const input=json(0)
  check(action==='install'?['python','csharp'].includes(choice):choice==='stored','Selection only accepted on install')
  if (local && action==='install') {
    check(site.includes('/mac/'+choice+'/'+front+'/'),'Rehearsal combination mismatch')
    if (choice==='csharp') check(input.mode===(front==='js'?'Daily':'ReadOnly'),'Rehearsal mode mismatch')
  }
  if (existsSync(lock)) {
    const owner=json(lock)
    check(Number.isSafeInteger(owner.pid) && owner.pid>0,'Invalid lock; review ownership')
    try { process.kill(owner.pid,0); throw new Error('Operation in progress') }
    catch (error) { if (error.code!=='ESRCH') throw error }
    // 过期锁只能由 stop 在复核原有资源后处置。无权凭目录名认领未知资源。
    check(action==='stop','Stale lock: verify process termination and run stop')
    s=json(file)
    validateSite(s,site,local)
    preflight()
    identity(s)
    check(json(lock).nonce===owner.nonce,'Lock changed')
    unlinkSync(lock)
  }
  fd=openSync(lock,'wx',0o600)
  writeFileSync(fd,JSON.stringify({pid:process.pid,nonce:hex(8)}))
  const initial=action==='install'
  check(initial!==existsSync(file),'Missing or existing site')
  for (const name of ['history.jsonl','state.json','application.secret','ca.pem','maintenance.env','base.env','db.env','key.protected','logs','pending','backups']) {
    const stat=lstatSync(join(site,name),{throwIfNoEntry:false})
    check(!stat || !stat.isSymbolicLink() && (stat.isDirectory() || stat.nlink===1),'Linked site file')
  }
  if (!initial) {
    s=json(file)
    validateSite(s,site,local)
  }
  if (initial || action==='update') {
    const space=statfsSync(site)
    check(space.bavail*space.bsize>3*1024**3,'Need 3 GiB available')
    check(input.password?.length>=12 && input.password.length<=20 && Buffer.byteLength(input.password)<=72 && !/[\r\n\x00]/.test(input.password),'Use 12–20 characters for admin password')
  }
  preflight()
  if (initial) {
    const id='pw'+hex(6)
    const project=id+'db'
    const cs=choice==='csharp'
    const images=cs?materials(site,input.commit):undefined
    if (cs) check(['Daily','ReadOnly'].includes(input.mode),'Invalid access mode')
    const port=local?(site.includes('/qa/')?28761:28661)+(front==='js'?1:0)+(cs?10:0):18081
    await portFree(port)
    const key=local?hex(32):input.key
    if (local) save(join(site,'key.protected'),key)
    s={site,id,backend:choice,frontend:front,variant:front==='ts'?'typescript':'javascript',port,project,network:project+'_default',
      volume:project+'_mysql_data',evidence:id+'-evidence',keyCheck:hash(key)}
    if (cs) {
      Object.assign(s,{mode:input.mode,maintenance:images.maintenance,tls:project+'-tls'})
      save(join(site,'application.secret'),hex(24))
      if (local) save(join(site,'operator.test'),'Aa1!'+hex(7))
    }
    record('prepare')
    mkdirSync(join(site,'logs'))
    const template=read(join(import.meta.dirname,'../../backend-python/.env.docker.prod.example'))
    save(join(site,cs?'maintenance.env':'base.env'),template.replace(/^MYSQL_DATABASE=.*$/m,'MYSQL_DATABASE='+id)
      .replace(/^MYSQL_PASSWORD=.*$/m,'MYSQL_PASSWORD='+hex(24)).replace(/^JWT_SECRET_KEY=.*$/m,'JWT_SECRET_KEY='+hex(32))
      .replace(/^API_PERMISSION_MODE=.*$/m,'API_PERMISSION_MODE=actions'))
    const c=build(s,site,input.commit,record,images)
    provision(s,site,record)
    initialize(s,site,input.password,record)
    record('compose')
    compose(s,c,site)
    record('start')
    start(s,c,site,input.password)
    s.current=c
    delete s.candidate
    record('running')
    return
  }
  if (['migration','backup','bootstrap-csharp'].includes(s.phase)) {
    check(action==='stop','Interrupted permission window; use stop to isolate')
    online(s)
    try {
      revoke(s,s.phase==='migration'?'migrator':s.phase==='backup'?'backup':'bootstrap')
    } finally { stopDB() }
    record('sealed')
  }
  check(['running','stopped'].includes(s.phase),'Incomplete operation; inspect isolated state')
  const c=s.current
  const running=identity(s)
  check(verify(s,c,site).every(v=>v===running),'Partial service state')
  if (action==='start') {
    if (!running) await portFree(s.port)
    start(s,c,site)
    record('running')
    return
  }
  if (action==='stop') {
    if (running) { halt(s,c,site); stopDB() }
    record('stopped')
    return
  }
  const key=local?read(join(site,'key.protected')):input.key
  check(hash(key)===s.keyCheck,'Unavailable backup key')
  const previous=running?'running':'stopped'
  let next
  try {
    if (action==='update') {
      const images=s.backend==='csharp'?materials(site,input.commit):undefined
      if (images) check(images.maintenance===s.maintenance && images.csharp===c.image,'Changed image contract requires compatibility review')
      next=build(s,site,input.commit,record,images)
      if (!next) {console.log('Unchanged');return}
      compose(s,next,site)
    }
    online(s)
    if (s.backend==='csharp') checkAccess(s)
    check(layout(s)===s.layout,'Schema drift; no switch')
  } catch (error) {
    if (!running && identity(s)) stopDB()
    record(previous)
    throw error
  }
  record('drain')
  halt(s,c,site)
  let backupClosed=false
  try {
    record('backup')
    backup(s,site,key,()=>{backupClosed=true})
    check(backupClosed,'Backup closure not confirmed')
    if (next) {
      record('switch')
      start(s,next,site,input.password)
      if (!running) halt(s,next,site)
      s.previous=c
      s.current=next
      delete s.candidate
    } else if (running) start(s,c,site)
    if (!running) stopDB()
    record(previous)
  } catch (error) {
    s.current=c
    const failed=s.phase
    if (failed==='backup' && !backupClosed) {
      stopDB()
      throw new Error('Backup account closure unverified; remain isolated and use stop')
    }
    if (next) halt(s,next,site)
    check(layout(s)===s.layout,'Keep isolated; incompatible structure')
    if (running) start(s,c,site,s.backend==='csharp'?input.password:undefined)
    else stopDB()
    record(previous)
    console.error('Failed during',failed,'prior state restored:',previous)
    throw error
  }
}
try { await execute() } catch (e) {
  console.error('Failed at',s?.phase??'preflight',e.code??(e.constructor===Error?e.message:'invalid input'),'. Keep state. See README recovery.')
  if (s?.db && action==='install' && fd!==undefined) {
    try { if (s.candidate?.web) halt(s,s.candidate,site); stopDB() } catch { console.error('Verify isolation immediately') }
  }
  process.exitCode=1
} finally { if (fd!==undefined) {closeSync(fd);unlinkSync(lock)} }
