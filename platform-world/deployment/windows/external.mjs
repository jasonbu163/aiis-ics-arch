// 外置 pw_ics 专用入口。仅连接既有 MySQL，绝不调用容器数据库生命周期。
import {lstatSync,closeSync,existsSync,mkdirSync,openSync,unlinkSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {join,resolve} from 'node:path'
import {parseEnv} from 'node:util'
import {homedir} from 'node:os'
import {isIP} from 'node:net'
import {check,docker,hash,hex,inspect,json,read,run,save} from './common.mjs'
import {csharpGrants} from './permissions.mjs'
import {addresses,endpoints} from './endpoints.mjs'
import {build,stageExternal} from './build.mjs'
import {compose,halt,startWeb,verify} from './application.mjs'
import {composeCs,createCs,checkMounts,verifyImages} from './csharp.mjs'

const site=process.argv[2]
if (!site) {console.log('Use external.ps1 help');process.exit(0)}
const root=resolve(import.meta.dirname,'../..')
const file=join(site,'external.json'), lock=join(site,'external.lock')
const external=parseEnv(read(join(root,'deployment/.env.external.example')))
const database=external.MYSQL_DATABASE, head='e4122104c101'
const template=()=>parseEnv(read(join(root,'deployment/python-typescript/app.env.example')))
const buildImage=name=>docker(['build','--quiet',join(root,'backend-'+name)],{timeout:1800000})
const secret=()=>randomBytes(32).toString('base64')
function application(s,password) {
  check(password && !/['\r\n\\$]/.test(password),'Use a non-empty app password without quotes, backslash, dollar or line breaks')
  return {...template(),...external,MYSQL_HOST:s.hostName,MYSQL_PORT:String(s.port),
    MYSQL_PASSWORD:password,JWT_SECRET_KEY:hex(32)}
}
// 凭据仅通过 stdin 送入一次性维护进程，检查与写入均核对同一目标。
function maintenance(s,env,code,evidence=false) {
  const args=['run','--rm','-i',...(evidence?['-v',s.evidence+':/evidence']:[]),
    s.maintenance,'python','-c','import os,sys,json\nos.environ.update(json.load(sys.stdin))\n'+code]
  return docker(args,{input:JSON.stringify(env)})
}
function probe(s,app) {
  let out
  try {out=maintenance(s,app,`
import pymysql,ssl
from common.mysql_compat import mysql_supported
tls=ssl.create_default_context(cadata=os.environ['SITE_CA']) if 'SITE_CA' in os.environ else None
with pymysql.connect(ssl=tls,host=os.environ['MYSQL_HOST'],port=int(os.environ['MYSQL_PORT']),
 user=os.environ['MYSQL_USER'],password=os.environ['MYSQL_PASSWORD'],database='pw_ics',connect_timeout=7) as conn:
 with conn.cursor() as q:
  q.execute("""SELECT DATABASE(),@@server_uuid,CURRENT_USER(),USER(),VERSION(),
  TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),@@log_bin=0 OR @@log_bin_trust_function_creators=1,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE())""")
  result=list(q.fetchone())
  q.execute("SHOW GRANTS")
  result.append([row[0].split(' TO ')[0] for row in q.fetchall()])
  if result[7]:
   q.execute("SELECT version_num FROM alembic_version")
   result.append([row[0] for row in q.fetchall()])
  result.insert(5,mysql_supported(result[4]))
  print(json.dumps(result))
`)} catch (error) {
    throw Error('Cannot inspect pw_ics. Check host/port, MySQL login, TLS and alembic_version if nonempty. '+(error.summary??''))
  }
  const [db,uuid,account,client,version,supported,offset,trusted,tables,grants,revisions]=JSON.parse(out)
  console.log(db,uuid,account,'client',client,'MySQL',version,'offset',offset,'trigger policy',trusted,'tables',tables)
  check(db===database && /^[a-f0-9-]{36}$/.test(uuid) && (!s.uuid||s.uuid===uuid),'Wrong MySQL instance')
  check(offset===28800,'Expected Shanghai database clock')
  check(supported,'Expected MySQL 8 (>= 8.0.17)')
  if (!tables) {
    if (!trusted) console.warn('DBA must review binlog trigger restrictions before init-db')
  } else if (!s.ready) check(revisions?.length===1 && revisions[0]===head,'Not an empty DB or expected migrated schema')
  const reader=app.MYSQL_USER==='pw_ics_ro'
  const rights=reader?'SELECT':'SELECT, INSERT, UPDATE, DELETE'
  check(account.startsWith(app.MYSQL_USER+'@') && !account.endsWith('@%') && grants.length===2 && grants.includes('GRANT USAGE ON *.*') &&
    grants.includes('GRANT '+rights+' ON `pw\\_ics`.*'),'Check account and literal pw_ics grants (escape underscore)')
  return {uuid,account,tables,trusted}
}
function initialize(s,input,app) {
  const target=probe(s,app)
  check(input.admin && input.admin.length>=12 && input.admin.length<=20 && Buffer.byteLength(input.admin)<=72,'Invalid admin password length')
  if (input.action==='init-db') {
    check(!target.tables && !s.evidence,'Only an untouched empty schema can be initialized')
    check(target.trusted===1,'DBA must enable trigger creation before init-db')
    const mig={...app,MYSQL_USER:'pw_ics_mig',MYSQL_PASSWORD:input.migration}
    const account=maintenance(s,mig,`
from database import sync_engine
with sync_engine.connect() as c:
 print(c.exec_driver_sql("SELECT CURRENT_USER()").scalar())
`).split('\n').at(-1)
    check(/^pw_ics_mig@[0-9a-fA-F.:/]+$/.test(account),'Use a source-restricted pw_ics_mig account')
    const op='ext'+hex(8)
    s.evidence=op+'-evidence'
    console.log('Migration evidence volume',s.evidence)
    const env={...mig,PW_OPERATION_ID:op,PW_EXPECTED_DATABASE:database,PW_EXPECTED_HOST:s.hostName,
      PW_EXPECTED_PORT:String(s.port),PW_EXPECTED_SERVER_UUID:s.uuid,PW_EXPECTED_ACCOUNT:account,
      PW_WRITES_PAUSED:'1',ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE:'/evidence/energy.json'}
    docker(['volume','create',s.evidence])
    save(file,s)
    try {
      const output=maintenance(s,env,`
os.chmod('/evidence',0o700)
from main import run_maintenance
sys.exit(run_maintenance('schema'))`,true)
      const steps=output.split('\n').filter(line=>line.startsWith('{"revision":'))
      save(join(site,op+'.jsonl'),steps.join('\n')+'\n')
      check(steps.length===40,'Incomplete migration evidence')
      s.migrated=true
      save(file,s)
    } catch(error) {
      if (error.message.includes(' preflight ') && !error.steps?.length) {delete s.evidence;save(file,s)}
      if (error.steps?.length) save(join(site,op+'.jsonl'),error.steps.join('\n')+'\n')
      throw error
    } finally {console.log('DBA: lock migrator, revoke temporary grants and verify trigger definer rights now.')}
  }
  check(s.migrated && !s.ready && probe(s,app).tables,'Bootstrap only after this installation completed migration')
  const output=maintenance(s,{...app,ADMIN_BOOTSTRAP_ENABLED:'True',ADMIN_BOOTSTRAP_PASSWORD:input.admin},`
from main import run_maintenance
from database import sync_engine
with sync_engine.connect() as c:
 if c.exec_driver_sql("SELECT @@server_uuid,DATABASE()").one()!=("${s.uuid}","pw_ics"):
  sys.exit(2)
sys.exit(run_maintenance('bootstrap-users'))`)
  check(output.includes('status=created username=admin')||output.includes('status=exists username=admin'),'Check admin bootstrap')
  s.ready=true
  save(file,s)
  console.log('pw_ics ready. Existing admin passwords are never reset.')
}
function pairState(s,pair) {
  const cs=pair==='csharp-js'
  return {...s,database,external:true,shared:true,site,backend:cs?'csharp':'python',frontend:cs?'js':'ts',
    variant:cs?'javascript':'typescript',port:cs?18082:18081,mode:s.pairs[pair]?.mode??'Daily',current:s.pairs[pair]}
}
function deploy(s,input) {
  const {pair,commit}=input
  check(!s.pairs[pair] && !existsSync(join(site,'pending')),'Pair already deployed or unexpected pending settings')
  const state=pairState(s,pair)
  const inputs={}
  const ports=endpoints(pair,undefined,undefined,inputs)
  if (s.commit!==commit) {
    checkMigrationFiles(s.commit,commit)
    state.maintenance=buildImage('python')
  }
  const app=parseEnv(read(join(site,'base.env')))
  check(probe(s,app).tables,'Missing schema')
  if (!s.networkId) {
    s.networkId=docker(['network','create','--internal',s.network])
    save(file,s)
  }
  check(inspect('network',s.network).Id===s.networkId,'Unexpected network')
  docker(['pull','nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10'])
  let images,doc
  if (pair==='csharp-js') {
    state.mode=input.readOnly?'ReadOnly':'Daily'
    const credentials=input.readOnly?{...app,MYSQL_USER:'pw_ics_ro',MYSQL_PASSWORD:input.reader}:app
    check(credentials.MYSQL_PASSWORD && !/[\r\n\0]/.test(credentials.MYSQL_PASSWORD),'Missing database password')
    const ca=read(join(site,'ca.pem'))
    check(ca.includes('BEGIN CERTIFICATE')&&!ca.includes('PRIVATE KEY'),'Expected public MySQL CA only')
    const login=probe(s,{...credentials,SITE_CA:ca})
    state.source=login.account.split('@')[1]
    check(isIP(state.source)===4,'C# needs an IP-scoped application account')
    s.caDigest=state.caDigest=hash(ca)
    images=verifyImages({commit,platform:'linux/'+inspect('image',state.maintenance).Architecture,maintenance:state.maintenance,csharp:buildImage('csharp')},commit)
    doc=json(join(root,'deployment/csharp-javascript/runtime.example.json'))
    csharpGrants(join(root,'backend-csharp'),doc,inputs)
    doc.Runtime={ConnectionString:'Server='+s.hostName+';Port='+s.port+';Database=pw_ics;User ID='+credentials.MYSQL_USER+';Password="'+credentials.MYSQL_PASSWORD.replaceAll('"','""')+'"',
      Database:database,ServerUuid:s.uuid,Account:login.account,AccessMode:state.mode,SigningKeyBase64:secret(),BindingKeyBase64:secret()}

  }
  const c=build(state,site,commit,console.log,images,input.readOnly?input.reader:app.MYSQL_PASSWORD,inputs)
  c.ports=ports
  if (doc) composeCs(state,c,site,doc)
  else compose(state,c,site)
  s.pairs[pair]=c
  s.commit=commit
  s.maintenance=state.maintenance
  save(file,s)
  console.log('Created',pair,addresses(ports,state.port))
}
// 只比较已部署后端与候选的迁移文件。此入口从不执行迁移或修改数据库。
function checkMigrationFiles(prior,commit) {
  check(/^[a-f0-9]{40}$/.test(prior) && /^[a-f0-9]{40}$/.test(commit),'Unsupported revision')
  const migrations=run('git',['-C',root,'diff','--name-only','--no-renames',prior,commit,'--','backend-python/alembic/versions'])
  check(!migrations,'Migration files changed. Review database compatibility separately before deploying')
}
const updates=['update','update-web','update-backend','update-ports']
function launch(state,c) {
  if (state.backend==='csharp') checkMounts(c)
  else check(probe(state,parseEnv(read(join(site,c.version,'app.env')))).tables,'Missing schema')
  startWeb(state,c,site,undefined,false,false)
}
function prepare(state,{action,commit,pair}) {
  const cs=state.backend==='csharp', old=state.current
  const inputs=structuredClone(old.inputs??{})
  const ports=action==='update'||action==='update-ports'?endpoints(pair,old,undefined,inputs):old.ports
  const web=action==='update'||action==='update-web'
  const backend=action==='update'||action==='update-backend'
  check(inspect('network',state.network).Id===state.networkId,'Unexpected network')
  if (action==='update-ports') check(JSON.stringify(ports)!==JSON.stringify(old.ports),'Port mappings unchanged')
  let image
  if (backend) {
    checkMigrationFiles(old.apiCommit??old.commit,commit)
    image=buildImage(state.backend)
    if (cs) {
      const info=verifyImages({commit,platform:old.platform,maintenance:state.maintenance,csharp:image},commit)
      check(info.uid===old.uid,'Changed C# runtime UID')
    }
  }
  const next=stageExternal(state,site,commit,web,image,ports,inputs)
  check(run('git',['-C',root,'rev-parse','HEAD'])===commit &&
    !run('git',['-C',root,'status','--porcelain','--untracked-files=all']),'Checkout changed during update')
  if (cs) {
    checkMounts(next)
    const doc=backend && json(join(site,next.version,'runtime.json'))
    if (doc && csharpGrants(join(root,'backend-csharp'),doc,inputs,true)) {
      // 只给候选版创建新配置卷。旧容器、旧密钥和日志卷保持不变。
      next.volume=next.project+'-profiles'
      state.source=doc.Runtime.Account.split('@')[1]
      composeCs(state,next,site,doc)
    } else createCs(state,next,site)
  } else compose(state,next,site)
  return next
}
// 切换前保存旧版和候选 ID。中断后必须先停止候选，才能恢复原应用。
function restore(s,pair) {
  const state=pairState(s,pair), old=state.current
  const {next,running}=s.switching
  halt(state,next,site)
  const flags=verify(state,old,site)
  if (running && !flags.every(Boolean)) {
    if (flags.some(Boolean)) halt(state,old,site)
    launch(state,old)
  } else if (!running && flags.some(Boolean)) halt(state,old,site)
  const saved={...s}
  delete saved.switching
  save(file,saved)
  console.log('Restored',pair,old.version)
}
function switchPair(s,input,running) {
  const {pair,action}=input
  const state=pairState(s,pair), old=state.current
  check(old,'Deploy this pair first')
  const next=action==='rollback'?s.previous?.[pair]:prepare(state,input)
  check(next,'No previous deployment for this pair')
  check(!verify(state,next,site).some(Boolean),'Candidate already running')
  s.switching={pair,next,running}
  save(file,s)
  try {
    if (running) halt(state,old,site)
    launch(state,next)
    if (!running) halt(state,next,site)
    const saved={...s,pairs:{...s.pairs,[pair]:next},previous:{...s.previous,[pair]:old}}
    delete saved.switching
    save(file,saved)
  } catch (error) {
    console.error('Switch failed, restoring previous deployment')
    restore(s,pair)
    throw error
  }
  console.log(action,pair,next.version,running?'running':'stopped',addresses(next.ports,state.port))
}
function execute(input) {
  const {action,pair,commit}=input
  if (action==='check'||action==='attach') {
    check(database==='pw_ics' && external.MYSQL_USER==='pw_ics_app','Unexpected external template')
    input.hostName ||= external.MYSQL_HOST
    input.port ||= Number(external.MYSQL_PORT)
    if (action==='attach') check(!existsSync(file)&&input.uuid,'Attach requires a new site and approved database UUID')
    check(/^[a-z0-9.-]+$/i.test(input.hostName)&&Number.isInteger(input.port),'Invalid host or port')
    const s=existsSync(file)?json(file):{id:'pw'+hex(6),hostName:input.hostName,port:input.port,commit,pairs:{}}
    check(s.hostName===input.hostName && s.port===input.port && s.commit===commit,'Target or checkout changed')
    s.network=s.id+'apps'
    s.maintenance??=buildImage('python')
    const app=application(s,input.app)
    const target=probe(s,app)
    if (action==='attach') {
      check(target.tables && target.uuid===input.uuid,'Expected an initialized database with the supplied UUID')
      const admin=maintenance(s,app,`
from database import sync_engine
with sync_engine.connect() as c:
 print(c.exec_driver_sql("SELECT COUNT(*) FROM users WHERE role='admin' AND is_active=1 AND @@server_uuid='${target.uuid}'").scalar())
`)
      check(Number(admin.split('\n').at(-1))>0,'No active administrator')
      s.ready=true
    } else check(!target.tables || s.migrated || s.ready,'Existing database: inspect it before a separate attach')
    s.uuid=target.uuid
    if (existsSync(file)) check(parseEnv(read(join(site,'base.env'))).MYSQL_PASSWORD===input.app,'App password changed since initial check')
    if (!existsSync(file)) {
      mkdirSync(join(site,'logs'),{recursive:true})
      save(join(site,'base.env'),Object.entries(app).map(([k,v])=>k+"='"+v+"'").join('\n')+'\n')
      save(file,s)
    }
    console.log(s.ready?'Verified initialized pw_ics':'Verified application connection. Migration account checked during init-db.')
    return
  }
  const s=json(file)
  if (s.switching) {
    const target=s.switching.pair
    console.log('Interrupted switch. Recover with rollback',target)
    if (action==='status') return
    check(action==='rollback' && pair===target,'Resolve interrupted switch first')
    return restore(s,pair)
  }
  check(!commit||s.commit===commit||updates.includes(action)||action==='deploy','Checkout changed')
  if (['init-db','bootstrap'].includes(action)) {
    const app=parseEnv(read(join(site,'base.env')))
    check(app.MYSQL_PASSWORD===input.app,'App password differs from check')
    check(!s.ready,'Database already initialized')
    return initialize(s,input,app)
  }
  check(s.ready,'Run check and init-db first')
  const running=[]
  for (const [name,c] of Object.entries(s.pairs)) {
    const state=pairState(s,name)
    const flags=verify(state,c,site)
    console.log(name,'api/web',...flags,addresses(c.ports,state.port),c.version,c.commit,'previous',s.previous?.[name]?.version??'none')
    if (updates.includes(action)||action==='rollback') check(flags[0]===flags[1],'Partial site. Stop and reconcile first')
    if (flags.some(Boolean)) running.push(name)
    if (action==='stop' && flags.some(Boolean)) halt(state,c,site)
  }
  if (action==='status'||action==='stop') return
  check(['python-ts','csharp-js'].includes(pair),'Invalid pair')
  if (updates.includes(action)||action==='rollback') {
    check(running.every(name=>name===pair),'Stop the other active pair first')
    return switchPair(s,input,running.length===1)
  }
  check(!running.length,'Stop the active pair first')
  if (action==='deploy') return deploy(s,input)
  const state=pairState(s,pair), c=state.current
  check(action==='start' && c,'Deploy this pair before starting it')
  launch(state,c)
}
let fd
try {
  if (process.platform==='linux') {
    const st=lstatSync(site)
    check(site===join(homedir(),'.local','share','aiis','pw-external') && st.isDirectory() &&
      st.uid===process.getuid() && !(st.mode&0o077),'Use linux-prod.sh with a private site directory')
    check(docker(['context','inspect','default','--format','{{.Endpoints.docker.Host}}']).startsWith('unix://'),'Local Docker socket required')
  } else {
    check(process.platform==='win32' && site===join(process.env.LOCALAPPDATA,'AIIS','PW-External'),'Use external.ps1')
    check(docker(['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}']).toLowerCase()==='npipe:////./pipe/dockerdesktoplinuxengine','Local Docker Desktop required')
  }
  fd=openSync(lock,'wx')
  execute(json(0))
} catch (e) {
  console.error(e.code??(e.constructor===Error?e.message:'Check private configuration and connection'))
  process.exitCode=1
} finally {if(fd!==undefined){closeSync(fd);unlinkSync(lock)}}
