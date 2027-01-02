// 无服务回归。临时目录必须由操作人指定到本任务隔离区。
import {test} from 'node:test'
import {parseEnv} from 'node:util'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {productionBrand,settings} from './build.mjs'
import {decrypt} from './backup.mjs'
import {buildSource,save,hash,digest,manifest} from './common.mjs'
import * as fs from 'node:fs'
import {endpoints,matchesPort,matchesContainer,matchesPublished,portOverlay,addresses} from './endpoints.mjs'
import {stageExternal} from './build.mjs'
const base=process.env.PW006_TEST_DIR
test('Builds default to domestic sources and allow only the official alternative',()=>{
  assert.equal(buildSource({}),'cn')
  assert.equal(buildSource({PW_SOURCE:'cn'}),'cn')
  assert.equal(buildSource({PW_SOURCE:'official'}),'official')
  assert.throws(()=>buildSource({PW_SOURCE:'unknown'}),/PW_SOURCE/)
})

test('Public help and invalid arguments leave the site untouched',{skip:!base || !!spawnSync('pwsh',['-NoProfile','-NonInteractive','-Command','exit 0']).error},()=>{
  const folder=mkdtempSync(join(base,'拒绝 cases '))
  try {
    for (const [args,code] of [[[],0],[['-Help'],0],[['--help'],0],[['start','-Frontend','js'],1],[['invalid'],1],
      [['install','-Backend','csharp','-Frontend','ts'],1],[['install','-Backend','csharp','-Frontend','js'],1]]) {
      const r=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',join(import.meta.dirname,'pw.ps1'),...args],
        {encoding:'utf8',cwd:folder,env:{...process.env,LOCALAPPDATA:folder,PW006_REHEARSAL:folder,DOCKER_HOST:'invalid'}})
      assert.equal(r.status,code)
      assert.deepEqual(readdirSync(folder),[])
    }
  } finally {rmSync(folder,{recursive:true})}
})
test('Pending rejects unsafe configuration',{skip:!base},()=>{
  const folder=mkdtempSync(join(base,'配置 '))
  try {
    save(join(folder,'settings.json'),{backend:{},frontend:{VITE_SCHEDULING_ADOPTED:'true'},files:{}})
    assert.equal(settings(folder).frontend.VITE_SCHEDULING_ADOPTED,'true')
    assert.throws(()=>settings(folder,true),/Scheduling mismatch/)
    for (const [frontend,backend] of [[{VITE_API_BASE_URL:'other'},{}],
      [{},{MYSQL_HOST:'other'}],[{},{PLC_FACTS_V2_ENABLED:'true'}],[{},{OBSERVATION_ENABLED:'true'}]]) {
      save(join(folder,'settings.json'),{backend,frontend,files:{}})
      assert.throws(()=>settings(folder))
    }
  } finally {rmSync(folder,{recursive:true})}
})
test('Damaged backup is rejected before opening a database',()=>{
  assert.throws(()=>decrypt(Buffer.alloc(64),'00'.repeat(32)))
})
import {checkRights,checkSchemas,checkServer} from './database.mjs'
test('Wrong server, extra schema and missing grants are rejected before maintenance',()=>{
  const uuid='00000000-0000-0000-0000-000000000001'
  const identity=[uuid,'8.4.6',28800,1].join('\t')
  const databases=['mysql','sys','information_schema','performance_schema','pwtest'].join('\n')
  checkServer(uuid,identity)
  checkSchemas('pwtest',databases)
  assert.throws(()=>checkServer('other',identity))
  assert.throws(()=>checkSchemas('pwtest',databases+'\nother'))
  checkRights('pwtest','localhost','GRANT USAGE ON *.* TO `migrator`@`localhost`\n'+
    'GRANT SELECT, SHOW VIEW, TRIGGER, EVENT, CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE ON `pwtest`.* TO `migrator`@`localhost`')
  assert.throws(()=>checkRights('pwtest','localhost','GRANT USAGE ON *.* TO `migrator`@`localhost`'))
})
import {read,validateSite} from './common.mjs'
import {runtime,validateImages} from './csharp.mjs'
test('Installation defaults precede I/O and C# escalation requires explicit confirmation',()=>{
  const ps=read(join(import.meta.dirname,'pw.ps1'))
  assert.match(ps,/\$Backend='python'/)
  assert.match(ps,/\$Frontend='ts'/)
  assert.match(ps,/\$mode='Daily'/)
  assert.match(ps,/\$answer -cne 'DAILY'/)
  assert.ok(ps.indexOf('Write-Output')<ps.indexOf('Get-ChildItem Env:'))
  assert.ok(ps.indexOf('csharp.mjs')<ps.indexOf('New-Item'))
  for(const key of ['DOTNET_','ASPNETCORE_','AIIS_','VITE_','NODE_OPTIONS','DOCKER_HOST']) assert.ok(ps.includes(key))
})
test('r2 Python state and paired C# state cannot cross backend, mode, port or frontend',()=>{
  const id='pwabcdef123456',project=id+'db'
  for (const backend of ['python','csharp']) for(const frontend of ['js','ts']) {
    const site='/mac/'+backend+'/'+frontend+'/r1/site'
    const s={id,site,project,backend,frontend,variant:frontend==='ts'?'typescript':'javascript',
      volume:project+'_mysql_data',network:project+'_default',db:'a'.repeat(64),host:'10.0.0.0/255.255.255.0',
      port:28661+(frontend==='js'?1:0),current:{version:'v1'}}
    if (backend==='csharp') {
      const mode=frontend==='js'?'Daily':'ReadOnly',maintenance='sha256:'+'e'.repeat(64)
      Object.assign(s,{mode,maintenance,source:'10.0.0.0/24',tls:project+'-tls',port:s.port+10,current:{backend,mode,maintenance,frontend}})
      assert.throws(()=>validateSite({...s,mode:mode==='Daily'?'ReadOnly':'Daily'},site,true))
    }
    validateSite(s,site,true)
    for (const patch of [{port:0},{backend:'unknown'},{backend:backend==='python'?'csharp':'python'},{frontend:frontend==='ts'?'js':'ts'}])
      assert.throws(()=>validateSite({...s,...patch},site,true))
  }
})
test('Local materials reject wrong commit, platform, swapped roles and reused IDs',()=>{
  const m={commit:'1'.repeat(40),platform:'linux/arm64',csharp:'sha256:'+'a'.repeat(64),maintenance:'sha256:'+'b'.repeat(64)}
  const get=Id=>({Id,Os:'linux',Architecture:'arm64',Config:Id===m.csharp?{
    User:'app',Entrypoint:['dotnet','AIIS.Backend.Api.dll','--aiis-container'],Healthcheck:{Test:['CMD','dotnet','AIIS.Backend.Api.dll','--aiis-ready']},
    Env:['SSL_CERT_FILE=/run/pw/ca.pem','SSL_CERT_DIR=/etc/aiis-empty-certs']}:{WorkingDir:'/app',Cmd:['python','main.py']}})
  validateImages(m,m.commit,get)
  for(const change of [{platform:'linux/amd64'},{commit:'2'.repeat(40)},{maintenance:m.csharp},{csharp:m.maintenance,maintenance:m.csharp}])
    assert.throws(()=>validateImages({...m,...change},m.commit,get))
})
test('Runtime binds the selected identity, separate random keys and empty action grants',()=>{
  const s={id:'pwabcdef123456',uuid:'00000000-0000-0000-0000-000000000001',source:'10.0.0.0/24',mode:'ReadOnly'}
  const {Runtime:r,Auth:a}=runtime(s,'a'.repeat(48),{})
  assert.equal(r.Account,'pwapp@'+s.source)
  assert.equal(r.AccessMode,s.mode)
  assert.equal(a.OperatorPermissionsJson,'[]')
  assert.equal(a.SupervisorPermissionsJson,'[]')
  assert.notEqual(r.SigningKeyBase64,r.BindingKeyBase64)
  assert.equal(Buffer.from(r.BindingKeyBase64,'base64').length,32)
  assert.throws(()=>runtime({...s,mode:'admin'},'a'.repeat(48),{}))
})
import {recoveryInput} from './backup.mjs'
import {runInNewContext} from 'node:vm'
test('C4 recovery preserves passwords with LF, CRLF and trailing spaces',()=>{
  for(const newline of ['\n','\r\n']) for(const password of ['testpassword','testpassword ',' leading space ']) {
    for (const end of ['',newline]) assert.deepEqual(recoveryInput('key'+newline+password+end),['key',password])
  }
  assert.throws(()=>recoveryInput('key\npassword\nextra\n'))
})
test('C4 backup failure only restores traffic after a verified account lock',()=>{
  // 只执行正式的停写至回退分支与转储窗口，所有外部动作都由内存替身提供。
  const source=name=>read(join(import.meta.dirname,name+'.mjs'))
  const entry=source('operations')
  const backup=source('backup')
  const database=source('database')
  const script=database.slice(database.indexOf('function revoke('),database.indexOf('export function grants('))+
    backup.slice(backup.indexOf('function backup('),backup.indexOf('  const time='))+'}\n'+
    '(function(){'+entry.slice(entry.indexOf("  record('drain')"),entry.indexOf('try { await execute()'))+')()'
  const usage='GRANT USAGE ON *.* TO `backup`@`localhost`'
  const denied='ERROR 3118 (HY000): locked'
  for(const [response,grants=usage,next=null] of [[denied],['ERROR 2002 (HY000): offline'],['ERROR 1045 (28000): denied'],['success'],
    [denied,usage+'\nGRANT SELECT ON `pw123456789abc`.* TO `backup`@`localhost`'],
    [denied,usage+'\nGRANT SELECT ON `pw123456789abc`.* TO `backup`@`localhost`',{}],
    [denied,usage.replace('backup','other')],[denied,usage.replace('localhost','%')],[denied,usage+' WITH GRANT OPTION']]) {
    const events=[],s={backend:'csharp',uuid:'test',current:{version:'v1'}}
    const context={process:{env:{}},s,c:s.current,running:true,previous:'running',next,site:'site',key:'',input:{},join,
      console:{log(){},error(){}},hex:()=> 'a'.repeat(48),quiet(){},layout(){},check(ok){assert.ok(ok)},
      record(phase){s.phase=phase},halt(){events.push('halt')},stopDB(){events.push('stop')},start(){events.push('start')},
      sql(_,query){
        if(query==='SELECT @@server_uuid') return s.uuid
        if(query.startsWith('SELECT user ')) return 'backup'
        if(query.startsWith('SELECT account_locked')) return 'Y'
        if(query.startsWith('SHOW GRANTS')) return grants
        return ''
      },
      docker(args){
        if(args.includes('mysqldump')) throw Error('dump failed')
        events.push('probe')
        if(response==='success') throw Error('unexpected login')
        return response
      }}
    const locked=grants===usage && response.startsWith('ERROR 3118 ')
    assert.throws(()=>runInNewContext(script,context),locked?/dump failed/:/remain isolated/)
    assert.deepEqual(events,['halt',...(grants===usage?['probe']:[]),locked?'start':'stop'])
    assert.equal(s.phase,locked?'running':'backup')
  }
})
test('C4 interrupted grants are sealed only after revocation and a lock probe',()=>{
  const ops=read(join(import.meta.dirname,'operations.mjs'))
  const db=read(join(import.meta.dirname,'database.mjs'))
  const script=db.slice(db.indexOf('function revoke('),db.indexOf('export function grants('))+
    ops.slice(ops.indexOf("  if (['migration','backup'"),ops.indexOf("  check(['running','stopped']"))
  for(const [phase,user] of [['migration','migrator'],['bootstrap-csharp','bootstrap'],['backup','backup']]) {
    const host='10.0.0.0/255.255.255.0'
    const account='`'+user+'`@`'+(user==='backup'?'localhost':host)+'`'
    const usage='GRANT USAGE ON *.* TO '+account
    for(const [denied,grants=usage] of [[true],[false],[true,usage+'\nGRANT SELECT ON *.* TO '+account],[true,usage.replace(user,'wrong')]]) {
      const events=[],s={phase,host,uuid:'test',maintenance:'sha256:'+'a'.repeat(64)}
      const testProbe=()=>{events.push('probe');if(!denied) throw Error('connection refused')}
      const context={s,action:'stop',process:{env:{}},online(){},check(ok){assert.ok(ok)},console:{log(){}},
        hex:()=> 'a'.repeat(48),stopDB(){events.push('stop')},record(p){events.push(p)},
        deniedLogin:testProbe,docker(){testProbe();return 'ERROR 3118 (HY000): locked'},
        sql(_,query){
          if(query==='SELECT @@server_uuid') return s.uuid
          if(query.startsWith('SELECT user ')) return user
          if(query.startsWith('SELECT account_locked')) return 'Y'
          if(query.startsWith('SHOW GRANTS')) return grants
          if(query.startsWith('REVOKE ')) events.push('revoke')
          if(query.includes('IDENTIFIED BY') && query.endsWith('ACCOUNT LOCK')) events.push('rotate-locked')
          return ''
        }}
      if(grants!==usage) {
        assert.throws(()=>runInNewContext(script,context))
        assert.deepEqual(events,['revoke','stop'])
        continue
      }
      if(denied) runInNewContext(script,context)
      else assert.throws(()=>runInNewContext(script,context),/connection refused/)
      assert.deepEqual(events,['revoke','rotate-locked','probe','stop',...(denied?['sealed']:[])])
    }
  }
})

import {check,pythonSite,sharedTarget} from './common.mjs'
test('Fresh templates omit legacy performance and optional private paths',()=>{
  for (const name of ['../../backend-python/.env.example','../python-typescript/app.env.example']) {
    const template=read(join(import.meta.dirname,name))
    assert.doesNotMatch(template,/^(PERFORMANCE_INTEGRATION_|PERFORMANCE_MAPPING_|\w+_PROFILE_FILE=|ACQ_CONSUMPTION_CREDENTIALS_FILE=)/m)
  }
})
test('Shared install uses one migration, one DB and non-overlapping probes',async()=>{
  const ops=read(join(import.meta.dirname,'operations.mjs'))
  const body=ops.slice(ops.indexOf('  if (initial) {'),ops.indexOf("  if (['migration','backup'"))
  const events=[],files=new Map()
  const image='sha256:'+'b'.repeat(64)
  const context={check,join,pythonSite,local:false,initial:true,choice:'shared',site:'site',front:'ts',
    input:{mode:'ReadOnly',key:'key',commit:'a'.repeat(40)},hex:n=>'a'.repeat(2*n),hash:()=>'',existsSync:()=>false,
    portFree(){},sharedImages:()=>({maintenance:image}),record(){},mkdirSync(){},
    read:path=>files.get(path)??read(join(import.meta.dirname,'..',path)),save:(path,value)=>files.set(path,value),
    build(state,site,commit,record){
      const c={project:state.backend,contract:'same',image:state.backend==='python'?image:'cs',commit}
      if (state.backend==='csharp') Object.assign(c,{backend:'csharp',mode:state.mode,maintenance:image,frontend:'js'})
      state.candidate=c
      record('build')
      return c
    },
    provision(s){events.push('db');Object.assign(s,{db:'a'.repeat(64),host:'10.0.0.0/255.255.255.0',source:'10.0.0.0/24'})},
    initialize(){events.push('init')},compose(){},halt(s){events.push('stop '+s.backend)},
    start(s,c){events.push(s.backend+' '+s.port);assert.equal(c.project,s.backend)}}
  const state=await runInNewContext('(async()=>{let s;await (async()=>{'+body.replaceAll('import.meta.dirname',"'dir'")+'})();return s})()',context)
  assert.deepEqual(events,['db','init','csharp 18082','stop csharp','python 18081'])
  const app=parseEnv(files.get(join('site','base.env')))
  assert.equal(app.MYSQL_USER,'pwpython')
  assert.equal(app.MYSQL_DATABASE,state.id)
  assert.equal(app.MYSQL_PASSWORD,'a'.repeat(48))
  assert.equal(app.JWT_SECRET_KEY,'a'.repeat(64))
  assert.equal(app.ADMIN_BOOTSTRAP_ENABLED,'False')
  validateSite(state,'site',false)
  const py=pythonSite(state)
  assert.equal(py.network,state.network)
  assert.equal(py.id,state.id)
  assert.equal(py.current,state.python)
  assert.throws(()=>validateSite({...state,mode:'Daily'},'site',false))
  assert.throws(()=>validateSite({...state,python:{...py.current,commit:'wrong'}},'site',false))
  assert.throws(()=>sharedTarget('start-csharp','python',true))
  assert.throws(()=>sharedTarget('start-python','csharp',true))
  assert.equal(sharedTarget('start-csharp','python',false),'csharp')
  assert.equal(sharedTarget('start','python',false),'python')
})
import {run,failureSummary} from './common.mjs'
test('Maintenance errors display missing keys without leaking raw output',()=>{
  const output=JSON.stringify({stage:'preflight',status:'failed',reason:'missing_environment',missing:['PW_EXPECTED_HOST'],secret:'private-marker'})
  assert.throws(()=>run(process.execPath,['-e','console.log('+JSON.stringify(output)+');process.exitCode=2']),
    err=>err.message.includes('preflight missing_environment PW_EXPECTED_HOST') && !err.message.includes('private-marker'))
})

test('External pw_ics runs migration and bootstrap once, without DB container operations',()=>{
  const src=read(join(import.meta.dirname,'external.mjs'))
  const part=src.slice(src.indexOf('function probe('),src.indexOf('function pairState('))
  let trusted=0
  const events=[],s={uuid:'00000000-0000-4000-8000-000000000001',hostName:'host.docker.internal',port:3306}
  const context={s,check,join,site:'site',file:'state',hex:()=> 'abcd',save(){},Buffer,console:{log(){},warn(){}},
    app:{MYSQL_USER:'pw_ics_app'},input:{action:'init-db',admin:'synthetic-password'},head:'e4122104c101',database:'pw_ics',
    docker(args){assert.deepEqual([...args],['volume','create','extabcd-evidence'])},
    maintenance(state,env,code){
      if(code.includes('SHOW GRANTS')) return JSON.stringify(['pw_ics',s.uuid,'pw_ics_app@10.0.0.1','client','8.0.45',true,28800,trusted,
        s.migrated?80:0,['GRANT USAGE ON *.*','GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\\_ics`.*'],['e4122104c101']])
      if(code.includes('CURRENT_USER()')) return 'pw_ics_mig@10.0.0.1'
      if(code.includes("run_maintenance('schema')")){
        assert.equal(env.PW_EXPECTED_SERVER_UUID,s.uuid)
        assert.equal(env.PW_EXPECTED_DATABASE,'pw_ics')
        events.push('schema')
        return '{"revision":"fixture","status":"completed"}\n'.repeat(40)
      }
      assert.ok(code.includes("run_maintenance('bootstrap-users')"))
      events.push('admin')
      return 'status=created username=admin'
    }}
  const run=()=>runInNewContext(part+'\ninitialize(s,input,app)',context)
  assert.equal(runInNewContext(part+'\nprobe(s,app).tables',context),0)
  assert.throws(run,/enable trigger creation/)
  assert.deepEqual(events,[])
  trusted=1
  run()
  assert.ok(s.ready)
  assert.throws(run,/untouched empty schema/)
  assert.deepEqual(events,['schema','admin'])
})

test('External production uses the application account for Daily and preserves explicit read-only',()=>{
  const source=read(join(import.meta.dirname,'external.mjs'))
  const script=source.slice(source.indexOf('function pairState('),source.indexOf('function execute('))
  const app={MYSQL_USER:'pw_ics_app',MYSQL_PASSWORD:'app-fixture'}
  for(const readOnly of [false,true]){
    const s={pairs:{},networkId:'net',hostName:'db.example',uuid:'uuid',port:3306}
    const input={pair:'csharp-js',readOnly,reader:'reader-fixture'}
    const events=[]
    const ctx={s,input,join,csharpGrants:()=>false,endpoints:()=>({}),addresses:()=>'',site:'site',root:'root',database:'pw_ics',check,existsSync:()=>false,
      read:()=> 'BEGIN CERTIFICATE',parseEnv:()=>app,hash:()=> 'hash',isIP:()=>4,verifyImages:()=>({}),
      probe:(_,env)=>({tables:40,account:env.MYSQL_USER+'@10.0.0.1'}),inspect:()=>({Id:'net',Architecture:'amd64'}),
      docker:args=>events.push(args[0]),buildImage:name=>events.push(name),json:()=>({}),secret:()=> 'stub',
      build:state=>({mode:state.mode}),composeCs:(_,c,dir,doc)=>{ctx.runtime=doc.Runtime},
      save(){},file:'file',console:{log(){}}}
    runInNewContext(script+'\ndeploy(s,input)',ctx)
    assert.equal(ctx.runtime.AccessMode,readOnly?'ReadOnly':'Daily')
    assert.equal(ctx.runtime.Account,(readOnly?'pw_ics_ro':'pw_ics_app')+'@10.0.0.1')
    assert.deepEqual(events,['pull','csharp'])
  }
})

test('Windows failures identify the step and source without printing credentials or assertions',()=>{
  const report=failureSummary('cmd.exe',['/d','/c','pnpm','test:modules'],{
    status:1,stdout:String.raw`not ok 2 - private-marker
    location: 'C:\Users\private-marker\frontend-typescript\tests\module-registry\price-page.test.mjs:21:1'
    actual: 'private-marker'
    error: 'ENOENT: no such file or directory, scandir private-marker'`,
    stderr:'Authorization: Bearer private-marker\nMYSQL_PASSWORD=private-marker'})
  assert.match(report,/pnpm test:modules failed: 1/)
  assert.match(report,/ENOENT/)
  assert.match(report,/tests\/module-registry\/price-page.test.mjs:21:1/)
  assert.doesNotMatch(report,/private-marker|Users|Authorization|MYSQL_PASSWORD/)
  const pull=failureSummary('docker',['--context','desktop-linux','pull','private-marker'],{
    status:1,stderr:'failed to resolve source metadata https://user:private-marker@host/token: i/o timeout'})
  assert.match(pull,/docker pull failed: 1.*timed out/)
  assert.doesNotMatch(pull,/private-marker|https/)
  const install=failureSummary('pnpm',['install'],{status:1,stderr:'ERR_PNPM_FETCH_403 private-marker'})
  assert.match(install,/ERR_PNPM_FETCH_403/)
  assert.doesNotMatch(install,/private-marker/)
})

test('External command dispatch accepts a newer checkout for deploy and update only',()=>{
  const source=read(join(import.meta.dirname,'external.mjs'))
  const body=source.slice(source.indexOf('function execute('),source.indexOf('let fd'))
  const state={ready:true,commit:'old',pairs:{}}
  const invoke=action=>runInNewContext(body+'\nexecute(input)',{
    input:{action,pair:'python-ts',commit:'new'},file:'site',json:()=>state,check,
    updates:['update-ports'],deploy:()=>1,switchPair:()=>2
  })
  assert.equal(invoke('deploy'),1)
  assert.equal(invoke('update-ports'),2)
  assert.throws(()=>invoke('init-db'),/Checkout changed/)
})

test('Migration changes block backend replacement without executing SQL',()=>{
  const source=read(join(import.meta.dirname,'external.mjs'))
  const part=source.slice(source.indexOf('function checkMigrationFiles('),source.indexOf('const updates='))
  const inspect=changed=>runInNewContext(part+'\ncheckMigrationFiles(prior,commit)',{
    check,root:'root',prior:'a'.repeat(40),commit:'b'.repeat(40),run:(cmd,args)=>{
      assert.equal(cmd,'git')
      assert.equal(args.at(-1),'backend-python/alembic/versions')
      return changed
    }})
  inspect('')
  assert.throws(()=>inspect('new.py'),/Migration files changed/)
})

test('Only public production brand values and the selected artwork enter the build', {skip:!base},()=>{
  const src=mkdtempSync(join(base,'logo-')), web=join(src,'copy')
  const folder=join(src,'src/assets/brand'), dest=join(web,'src/assets/brand')
  try {
    for (const dir of [folder,dest]) fs.mkdirSync(dir,{recursive:true})
    save(join(src,'.env'),'VITE_SYSTEM_NAME_ZH_CN=development')
    save(join(src,'.env.docker.dev'),'VITE_BRAND_LOGO_FILE=other.png')
    assert.deepEqual(productionBrand(src,web),{})
    for (const name of ['logo.png','other.png']) save(join(folder,name),name)
    save(join(src,'.env.production'),'VITE_BRAND_LOGO_FILE=logo.png\nVITE_SYSTEM_SUBTITLE_ZH_CN=""\nVITE_API_BASE_URL=private\nVITE_FRONTEND_MOCK_ENABLED=true\nMYSQL_PASSWORD=private')
    assert.deepEqual(productionBrand(src,web),{VITE_BRAND_LOGO_FILE:'logo.png',VITE_SYSTEM_SUBTITLE_ZH_CN:''})
    assert.deepEqual(readdirSync(dest),['logo.png'])
    for (const name of ['../other.png','https://host/logo.png','missing.png','script.js']) {
      save(join(src,'.env.production'),'VITE_BRAND_LOGO_FILE='+name)
      assert.throws(()=>productionBrand(src,web),/VITE_BRAND_LOGO_FILE/)
    }
  } finally {rmSync(src,{recursive:true,force:true})}
})

test('Separate host bindings, old loopback, explicit LAN and invalid input', {skip:!base},()=>{
  const dir=mkdtempSync(join(base,'ports-'))
  try {
    for (const [pair,name,web,api,target] of [['python-ts','python-typescript',18081,18108,8000],['csharp-js','csharp-javascript',18082,18109,18108]]) {
      const folder=join(dir,name)
      fs.mkdirSync(folder)
      const initial=endpoints(pair,null,dir)
      assert.equal(initial.web.port,web)
      assert.equal(initial.api.port,api)
      assert.equal(initial.api.ip,'127.0.0.1')
      const file=join(folder,'.env.prod')
      save(file,'FRONTEND_BIND_IP=0.0.0.0\nFRONTEND_HOST_PORT=8888\nBACKEND_BIND_IP=192.0.2.15\nBACKEND_HOST_PORT=9090')
      const ports=endpoints(pair,null,dir)
      assert.match(addresses(ports),/0.0.0.0:8888.*192.0.2.15:9090/)
      const args=[]
      portOverlay(args,dir,target===18108,ports)
      assert.ok(read(args[1]).includes('192.0.2.15:9090:'+target))
      assert.ok(matchesPort([{published:'9090',host_ip:'192.0.2.15',target,protocol:'tcp'}],ports.api,target))
      const node={HostConfig:{PortBindings:{[target+'/tcp']:[{HostIp:'192.0.2.15',HostPort:'9090'}]}}}
      assert.ok(matchesContainer(node,ports.api,target))
      assert.ok(!matchesContainer(node,null,target))
      assert.ok(matchesContainer({HostConfig:{}},null,target))
      for (const value of ['FRONTEND_BIND_IP=x','BACKEND_HOST_PORT=0','BACKEND_HOST_PORT=65536','BACKEND_HOST_PORT='+web]) {
        save(file,value)
        assert.throws(()=>endpoints(pair,null,dir))
      }
    }
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('Docker Desktop defers NIC mapping until start and may leave a busy port unpublished',()=>{
  const binding={ip:'192.0.2.15',port:42888}
  const node={State:{Running:false,Status:'created'},HostConfig:{PortBindings:{
    '8000/tcp':[{HostIp:'127.0.0.1',HostPort:''}]}},NetworkSettings:{Ports:{'8000/tcp':[]}}}
  assert.ok(matchesContainer(node,binding,8000))
  node.State.Status='exited'
  assert.ok(matchesContainer(node,binding,8000))
  assert.ok(!matchesContainer(node,{...binding,ip:'127.0.0.1'},8000))
  assert.ok(!matchesContainer(node,{...binding,ip:'0.0.0.0'},8000))
  node.State={Running:true,Status:'running'}
  assert.ok(!matchesContainer(node,binding,8000))
  node.HostConfig.PortBindings['8000/tcp']=[{HostIp:binding.ip,HostPort:'42888'}]
  assert.ok(!matchesPublished(node,binding,8000))
  node.NetworkSettings.Ports['8000/tcp']=[{HostIp:binding.ip,HostPort:'42889'}]
  assert.ok(!matchesPublished(node,binding,8000))
  node.NetworkSettings.Ports['8000/tcp']=[{HostIp:binding.ip,HostPort:'42888'}]
  assert.ok(matchesPublished(node,binding,8000))
})

test('Both production pairs reject a healthy API or Web container without its published port',()=>{
  const source=read(join(import.meta.dirname,'application.mjs'))
  const start=source.slice(source.indexOf('function startWeb('),source.indexOf('function pythonProbe('))
  for (const backend of ['python','csharp']) for (const missing of ['api','web']) {
    const ports={api:{ip:'192.0.2.15',port:42888},web:{ip:'192.0.2.15',port:42881}}
    const context={s:{external:true,backend},c:{api:'api',web:'web',ports},
      check,matchesPublished,docker(){},healthy(){},authenticate(){},pythonProbe(){},
      inspect(_,service) {
        const target=service==='web'?80:backend==='csharp'?18108:8000
        const key=target+'/tcp',binding=ports[service]
        const map=[{HostIp:binding.ip,HostPort:String(binding.port)}]
        return {State:{Running:true},HostConfig:{PortBindings:{[key]:map}},
          NetworkSettings:{Ports:{[key]:service===missing?[]:map}}}
      }}
    assert.throws(()=>runInNewContext(start+'\nstartWeb(s,c)',context),
      missing==='api'?/API port not published/:/Web port not published/)
  }
})

test('Port change keeps installed assets, backend image, volume and private settings for either backend',{skip:!base},()=>{
  const site=mkdtempSync(join(base,'upgrade-'))
  try {
    for (const cs of [false,true]) {
      const version=cs?'cs':'py', dir=join(site,version), dist=join(dir,'dist'), nginx=join(dir,'nginx.conf')
      fs.mkdirSync(dist,{recursive:true})
      fs.mkdirSync(join(dir,'settings'))
      const front=join(dir,'source',cs?'frontend-javascript':'frontend-typescript')
      fs.mkdirSync(front,{recursive:true})
      save(join(front,'.env.production'),'VITE_SYSTEM_NAME_EN_US=prior\nVITE_UNKNOWN=marker')
      save(join(dist,'index.html'),'installed')
      save(nginx,'proxy')
      save(join(dir,cs?'runtime.json':'app.env'),'unchanged')
      const current={version,project:'p',image:'image',volume:'private',mode:'ReadOnly',commit:'old',nginx,dist,
        assets:digest(manifest(dist)),conf:digest([{},hash('unchanged'),hash('proxy')])}
      const next=stageExternal({id:'site',current,backend:cs?'csharp':'python',variant:cs?'javascript':'typescript'},site,'new',false,null,{})
      for (const key of ['assets','image','volume','commit','mode','conf']) assert.equal(next[key],current[key])
      assert.deepEqual(next.inputs,{VITE_SYSTEM_NAME_EN_US:{owned:false,value:'prior'}})
      assert.notEqual(next.dist,current.dist)
      assert.equal(read(join(next.dist,'index.html')),'installed')
    }
  } finally {rmSync(site,{recursive:true,force:true})}
})

test('Switch, rollback and failed health check preserve state and never run two versions',()=>{
  const source=read(join(import.meta.dirname,'external.mjs'))
  const body=source.slice(source.indexOf('function restore('),source.indexOf('function execute('))
  for (const running of [false,true]) for (const fail of [false,true]) {
    const old={version:'old'},next={version:'next'}
    let saved={pairs:{'python-ts':old}},live=running?'old':null
    const ctx={check,running,site:'site',file:'file',console:{log(){},error(){}},addresses:()=>'',prepare:()=>next,
      save:(_,s)=>{saved=structuredClone(s)},pairState:(s,pair)=>({current:s.pairs[pair]}),
      verify:(_,c)=>[live===c.version,live===c.version],
      halt:(_,c)=>{if(live===c.version) live=null},
      launch:(_,c)=>{assert.equal(live,null);live=c.version;if(fail&&live==='next')throw Error('unhealthy')}}
    const switchTo=action=>runInNewContext(body+'\nswitchPair(s,input,running)',{...ctx,s:structuredClone(saved),input:{action,pair:'python-ts'}})
    if (fail) assert.throws(()=>switchTo('update'),/unhealthy/)
    else {
      switchTo('update')
      assert.equal(saved.pairs['python-ts'].version,'next')
      assert.equal(saved.previous['python-ts'].version,'old')
      switchTo('rollback')
    }
    assert.equal(live,running?'old':null)
    assert.equal(saved.pairs['python-ts'].version,'old')
    assert.ok(!saved.switching)
  }
})

import {roleInputs,pageGrants,pythonGrants,csharpGrants,pythonActions,pythonApplication,checkPythonMigration} from './permissions.mjs'
test('External page grants are versioned, independent of branding and preserved for legacy updates',{skip:!base},()=>{
  const dir=mkdtempSync(join(base,'page-grants-'))
  try {
    const folder=join(dir,'settings')
    fs.mkdirSync(folder)
    const file=join(dir,'.env.production'),cfg=join(folder,'settings.json')
    save(cfg,{frontend:{},backend:{},files:{}})
    save(file,'VITE_SYSTEM_NAME_EN_US=Site\nMYSQL_PASSWORD=secret')
    assert.deepEqual(pageGrants(dir,folder),{})
    const both={VITE_SUPERVISOR_PAGE_ACCESS_JSON:'["plan.list","performance.list"]',VITE_OPERATOR_PAGE_ACCESS_JSON:'["performance.list"]'}
    save(file,Object.entries(both).map(([key,value])=>key+"='"+value+"'").join('\n')+'\nVITE_API_BASE_URL=ignored')
    assert.deepEqual(pageGrants(dir,folder),both)
    assert.deepEqual(settings(folder).frontend,both)
    const snapshot=read(cfg)
    save(file,"VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]'")
    assert.throws(()=>pageGrants(dir,folder),/subset/)
    assert.equal(read(cfg),snapshot)
    save(file,"VITE_OPERATOR_PAGE_ACCESS_JSON='[]'")
    assert.deepEqual(pageGrants(dir,folder),{...both,VITE_OPERATOR_PAGE_ACCESS_JSON:'[]'})
    rmSync(file)
    assert.deepEqual(pageGrants(dir,folder),{})
    assert.equal(settings(folder).frontend.VITE_SUPERVISOR_PAGE_ACCESS_JSON,both.VITE_SUPERVISOR_PAGE_ACCESS_JSON)
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('Backend grants allow only registered actions and leave site credentials and modes intact',{skip:!base},()=>{
  const dir=mkdtempSync(join(base,'api-grants-'))
  try {
    const file=join(dir,'.env.prod'), csFile=join(dir,'.env.docker.prod')
    const old={Runtime:{AccessMode:'ReadOnly',ConnectionString:'private'},Auth:{PermissionMode:'actions',SupervisorPermissionsJson:'[]',OperatorPermissionsJson:'[]'}}
    const doc=structuredClone(old)
    assert.deepEqual(pythonGrants(dir,{}),{SUPERVISOR_API_PERMISSIONS_JSON:'[]',OPERATOR_API_PERMISSIONS_JSON:'[]'})
    assert.equal(csharpGrants(dir,doc),false)
    save(file,`SUPERVISOR_API_PERMISSIONS_JSON='["performance.write"]'
OPERATOR_API_PERMISSIONS_JSON='["performance.read"]'
API_PERMISSION_MODE=legacy
MYSQL_PASSWORD=ignored
JWT_SECRET_KEY=ignored
`)
    assert.throws(()=>pythonGrants(dir,{}),/Migrate/)
    save(file,read(file).replace('API_PERMISSION_MODE=legacy',''))
    const app=pythonGrants(dir,{})
    assert.deepEqual(app,{SUPERVISOR_API_PERMISSIONS_JSON:'["performance.write"]',OPERATOR_API_PERMISSIONS_JSON:'["performance.read"]'})
    assert.equal(csharpGrants(dir,doc),false)
    save(csFile,read(file))
    assert.ok(csharpGrants(dir,doc))
    assert.deepEqual(doc.Runtime,old.Runtime)
    assert.deepEqual(doc.Auth,{PermissionMode:'actions',SupervisorPermissionsJson:'["performance.write"]',OperatorPermissionsJson:'["performance.read"]'})
    assert.equal(csharpGrants(dir,doc),false)
    for (const value of ['invalid','["unknown.read"]','["plan.read"]','["performance.write","performance.write"]','["bad-secret-marker"]']) {
      save(file,"SUPERVISOR_API_PERMISSIONS_JSON='"+value+"'")
      save(csFile,read(file))
      for (const apply of [()=>pythonGrants(dir,app),()=>csharpGrants(dir,doc)]) {
        assert.throws(apply,e=>/JSON/.test(e.message)&&!e.message.includes('bad-secret-marker'))
      }
    }
    save(csFile,"OPERATOR_API_PERMISSIONS_JSON='[]'")
    assert.ok(csharpGrants(dir,doc))
    assert.equal(doc.Auth.OperatorPermissionsJson,'[]')
    assert.equal(doc.Auth.SupervisorPermissionsJson,app.SUPERVISOR_API_PERMISSIONS_JSON)
    save(file,"SUPERVISOR_API_PERMISSIONS_JSON='[\"control_agent.scopes.read\"]'")
    save(csFile,read(file))
    assert.throws(()=>csharpGrants(dir,doc),/unsupported API action/)
    assert.ok(pythonGrants(dir,{}).SUPERVISOR_API_PERMISSIONS_JSON)
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('C# API updates isolate changed Auth in a new private volume, with original logs and rollback intact',()=>{
  const src=read(join(import.meta.dirname,'external.mjs'))
  const code=src.slice(src.indexOf('function prepare('),src.indexOf('function restore('))
  for (const action of ['update-web','update-ports','update-backend','update']) {
    const old={version:'v1',volume:'private-old',logs:'logs',uid:123,commit:'old'}
    const next={...old,version:'v2',project:'testv2'}
    const calls=[]
    const context={structuredClone,state:{current:old,backend:'csharp',networkId:'net'},input:{action,commit:'new'},check,join,
      site:'test',root:'root',endpoints:()=>({}),inspect:()=>({Id:'net'}),checkMigrationFiles(){},buildImage:()=> 'image',
      verifyImages:()=>({uid:123}),stageExternal:()=>next,run:(_,args)=>args.includes('rev-parse')?'new':'',
      json:()=>({Runtime:{Account:'pw_ics_app@127.0.0.1'}}),checkMounts(){},
      csharpGrants:()=>{calls.push('read');return true},composeCs:s=>{assert.equal(s.source,'127.0.0.1');calls.push('new')},
      createCs:()=>calls.push('reuse')}
    runInNewContext(code+'\nprepare(state,input)',context)
    const changed=action==='update'||action==='update-backend'
    assert.deepEqual(calls,changed?['read','new']:['reuse'])
    assert.equal(next.volume,changed?'testv2-profiles':'private-old')
    assert.equal(next.logs,old.logs)
    assert.equal(old.volume,'private-old')
  }
})

test('Python update stages both grants without modifying the rollback version or replacing secrets',{skip:!base},()=>{
  const site=mkdtempSync(join(base,'grants-stage-'))
  try {
    const dir=join(site,'old'),cfg=join(dir,'settings'),front=join(site,'frontend-typescript')
    const api=join(site,'deployment','python-typescript'),nginx=join(dir,'nginx.conf')
    fs.mkdirSync(cfg,{recursive:true})
    fs.mkdirSync(front)
    fs.mkdirSync(api,{recursive:true})
    save(join(cfg,'settings.json'),{frontend:{},backend:{},files:{}})
    save(nginx,'proxy')
    const app="MYSQL_PASSWORD='keep-me'\nJWT_SECRET_KEY='keep-key'\nAPI_PERMISSION_MODE='actions'\nSUPERVISOR_API_PERMISSIONS_JSON='[]'\nOPERATOR_API_PERMISSIONS_JSON='[]'\n"
    save(join(dir,'app.env'),app)
    save(join(site,'base.env'),app)
    fs.mkdirSync(join(dir,'source','frontend-typescript'),{recursive:true})
    save(join(dir,'source','frontend-typescript','.env.production'),read(join(import.meta.dirname,'../../frontend-typescript/.env.example')))
    save(join(front,'.env.prod'),"VITE_SUPERVISOR_PAGE_ACCESS_JSON='[\"plan.list\"]'")
    save(join(front,'nginx.conf'),'proxy')
    fs.mkdirSync(join(site,'backend-python'))
    save(join(site,'backend-python/.env.prod'),"MYSQL_PASSWORD=ignored\nSUPERVISOR_API_PERMISSIONS_JSON='[\"plan.read\"]'")
    const code=read(join(import.meta.dirname,'build.mjs'))
    const stage=code.slice(code.indexOf('function stageExternal('),code.indexOf('function publicAssets('))
    const write=code.slice(code.indexOf('function saveApp('),code.indexOf('export function build('))
    const old={version:'old',nginx,conf:digest([manifest(cfg),hash(app),hash('proxy')])}
    const ctx={structuredClone,site,pw:site,join,dirname,copyFileSync:fs.copyFileSync,cpSync:fs.cpSync,mkdirSync:fs.mkdirSync,readFileSync:fs.readFileSync,hash,read,save,check,digest,manifest,settings,productionBrand,pageGrants,pythonGrants,pythonApplication,
      state:{current:old,backend:'python',variant:'typescript'},hex:()=> 'test',docker(){},
      parseEnv,source:()=>({'frontend-typescript/nginx.conf':hash('proxy')}),
      compileWeb:(_,env)=>{assert.equal(env.VITE_OPERATOR_PAGE_ACCESS_JSON,'[]')
        assert.equal(env.VITE_BRAND_LOGO_FILE,'demo-organization-logo.svg')
        assert.equal(env.VITE_SUPERVISOR_PAGE_ACCESS_JSON,'["plan.list"]');return 'built'}}
    const next=runInNewContext(stage.replaceAll('import.meta.dirname',"'dir'")+write+"\nstageExternal(state,site,'new',true,'image',{})",ctx)
    const runtime=parseEnv(read(join(site,next.version,'app.env')))
    assert.equal(runtime.SUPERVISOR_API_PERMISSIONS_JSON,'["plan.read"]')
    assert.equal(runtime.API_PERMISSION_MODE,undefined)
    assert.equal(runtime.MYSQL_PASSWORD,'keep-me')
    assert.equal(runtime.JWT_SECRET_KEY,'keep-key')
    assert.notEqual(next.conf,old.conf)
    assert.equal(read(join(dir,'app.env')),app)
    assert.deepEqual(settings(cfg).frontend,{})
    assert.equal(settings(join(site,next.version,'settings')).frontend.VITE_SUPERVISOR_PAGE_ACCESS_JSON,'["plan.list"]')
  } finally {rmSync(site,{recursive:true,force:true})}
})

test('Python authorization migration preserves existing reads and distinguishes omission from revocation',()=>{
  const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
  const old={API_PERMISSION_MODE:'actions',[S]:'["scheduling.config","performance.write"]',[O]:'["performance.read"]',
    JWT_SECRET_KEY:'private',MYSQL_PASSWORD:'secret',OBSERVATION_SCOPES_JSON:'{"devices":[]}',
    ACQ_CONSUMPTION_CREDENTIALS_FILE:'/run/pw/consumers.json',OBSERVATION_PROFILE_FILE:'',
    PLC_FACTS_V2_PROFILE_FILE:'/old',PW_TARGET_JSON:'stale',OBSERVATION_ENABLED:'false'}
  const next=pythonApplication(old,pythonActions({},old))
  assert.deepEqual(next,{[S]:'["scheduling.config","performance.write","scheduling.read","performance.read"]',
    [O]:old[O],JWT_SECRET_KEY:'private',MYSQL_PASSWORD:'secret',OBSERVATION_SCOPES_JSON:old.OBSERVATION_SCOPES_JSON,
    ACQ_CONSUMPTION_CREDENTIALS_FILE:old.ACQ_CONSUMPTION_CREDENTIALS_FILE})
  assert.deepEqual(pythonActions({[O]:'[]'},next),{[S]:next[S],[O]:'[]'})
  assert.throws(()=>pythonActions({[S]:'[]'},next),/subset/)
  for (const key of ['scheduling.write','scheduling.config']) {
    assert.throws(()=>pythonActions({[S]:JSON.stringify([key])},old),/confirm scheduling.read/)
    assert.throws(()=>pythonActions({API_PERMISSION_MODE:'actions'},{[S]:JSON.stringify([key])}),/confirm/)
  }
  for (const env of [{API_PERMISSION_MODE:'legacy'},{ROLE_API_PERMISSIONS_JSON:'{}'},{[S]:'["plan","plan.read"]'}])
    assert.throws(()=>pythonActions(env))
})

test('Python recovery reuses exact credentials, business profiles and actions across both probes',()=>{
  const src=read(join(import.meta.dirname,'recover.mjs'))
  const code=src.slice(src.indexOf('  const profiles='),src.indexOf("  record('verified-offline')"))
  const calls=[],files={}
  const app={JWT_SECRET_KEY:'original',MYSQL_PASSWORD:'password',SUPERVISOR_API_PERMISSIONS_JSON:'["plan.read"]',
    OBSERVATION_PROFILE_FILE:'/run/pw/obs.json',ACQ_CONSUMPTION_CREDENTIALS_FILE:'/run/pw/consumers.json'}
  const b={settings:{'obs.json':'rules','consumers.json':'grants','plc.json':'retired'}}
  runInNewContext(code,{app,b,check,join,dir:'site',cs:false,process:{env:{}},password:'masked',image:'original-image',
    s:{network:'private'},id:'sample',mkdirSync(){},save:(path,value)=>files[path]=value,
    counts(){},reconciliation(){},layout(){},checkTrigger(){},online(){},
    docker(args,opts){if(args[0]==='run')calls.push({args,env:opts.env})}})
  assert.equal(calls.length,2)
  assert.deepEqual(files,{[join('site','profiles','obs.json')]:'rules',[join('site','profiles','consumers.json')]:'grants'})
  for (const {args,env} of calls) {
    assert.ok(args.includes(join('site','profiles')+':/run/pw:ro'))
    assert.deepEqual({...env},{...app,MYSQL_DATABASE:'sample',MYSQL_HOST:'mysql',MYSQL_PORT:'3306',
      MYSQL_USER:'pwapp',BACKEND_WORKERS:'1',TASK_INTEGRATION_ENABLED:'false'})
  }
})

test('Managed Python applies only the two role overrides and preserves omitted host bindings',{skip:!base},()=>{
  const dir=mkdtempSync(join(base,'python-ports-'))
  try {
    const folder=join(dir,'python-typescript'),file=join(folder,'.env.prod')
    fs.mkdirSync(folder)
    const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
    const ports={web:{ip:'192.0.2.3',port:8888},api:{ip:'192.0.2.5',port:9090}}
    const app={[S]:'["plan.read","monitor.read"]',[O]:'["monitor.read"]'}
    save(join(folder,'.env.docker.prod'),S+"='[]'")
    assert.deepEqual(pythonGrants(folder,app),app)
    const example=read(join(import.meta.dirname,'../python-typescript/.env.prod.example'))
    save(file,example)
    assert.deepEqual(pythonGrants(folder,app),app)
    save(file,O+"='[]'\nPW_ENV_FILE=ignored\nMYSQL_PASSWORD=ignored\nJWT_SECRET_KEY=ignored")
    assert.deepEqual(pythonGrants(folder,app),{...app,[O]:'[]'})
    assert.deepEqual(endpoints('python-ts',{ports},dir),ports)
    assert.equal(endpoints('python-ts',{version:'old'},dir),undefined)
    save(file,"FRONTEND_HOST_PORT=9443\n"+S+"='[\"monitor.read\"]'")
    assert.throws(()=>endpoints('python-ts',{ports},dir),/FRONTEND_HOST_PORT/)
    assert.deepEqual(pythonGrants(folder,app),{...app,[S]:'["monitor.read"]'})
    assert.deepEqual(pythonGrants(folder,{}),{[S]:'["monitor.read"]',[O]:'[]'})
    save(file,S+"='[]'")
    assert.throws(()=>pythonGrants(folder,app),/subset/)
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('Explicit migration check compares only effective role overrides and reveals no secrets',{skip:!base},()=>{
  const dir=mkdtempSync(join(base,'role-migration-'))
  try {
    const api=join(dir,'backend-python'),deploy=join(dir,'deployment'),prod=join(deploy,'python-typescript')
    fs.mkdirSync(api)
    fs.mkdirSync(prod,{recursive:true})
    const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
    for (const mode of ['dev','prod']) {
      const old=join(api,'.env.docker.'+mode), next=mode==='dev'?join(deploy,'.env.dev'):join(prod,'.env.prod')
      assert.throws(()=>checkPythonMigration(mode,deploy),/No previous/)
      save(old,'MYSQL_PASSWORD=ignored')
      assert.throws(()=>checkPythonMigration(mode,deploy),/No previous/)
      save(old,"MYSQL_PASSWORD=ignored\nAPI_PERMISSION_MODE=actions\n"+O+"='[\"scheduling.write\"]'")
      assert.throws(()=>checkPythonMigration(mode,deploy),/missing or conflicting/)
      save(next,O+"='[\"scheduling.write\"]'")
      assert.throws(()=>checkPythonMigration(mode,deploy),/confirm scheduling.read/)
      save(next,O+"='[\"scheduling.read\",\"scheduling.write\"]'")
      const original=manifest(dir)
      checkPythonMigration(mode,deploy)
      assert.deepEqual(manifest(dir),original)
      save(next,O+"='[]'")
      assert.throws(()=>checkPythonMigration(mode,deploy),/missing or conflicting/)
      save(old,S+"='[\"plan.write\"]'\n"+O+"='[]'")
      save(next,S+"='[\"plan.read\",\"plan.write\"]'\n"+O+"='[]'")
      checkPythonMigration(mode,deploy)
      save(next,S+"='[\"plan.write\"]'\n"+O+"='[\"private-marker\"]'")
      assert.throws(()=>checkPythonMigration(mode,deploy),e=>/JSON/.test(e.message)&&!e.message.includes('private-marker'))
    }
    assert.throws(()=>checkPythonMigration('invalid',deploy))
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('External Python first install keeps credentials in the private application file',{skip:!base},()=>{
  const pw=mkdtempSync(join(base,'first-python-'))
  try {
    const source=read(join(import.meta.dirname,'external.mjs'))
    const setup=source.slice(source.indexOf('const external='),source.indexOf('function maintenance('))
    const app=runInNewContext(setup+"\napplication({hostName:'example.invalid',port:3307},'secret-marker')",{
      root:join(import.meta.dirname,'../..'),join,read,parseEnv,check,hex:n=>'a'.repeat(n*2)})
    assert.equal(app.MYSQL_HOST,'example.invalid')
    assert.equal(app.MYSQL_PORT,'3307')
    assert.equal(app.MYSQL_USER,'pw_ics_app')
    assert.equal(app.MYSQL_DATABASE,'pw_ics')
    assert.equal(app.ADMIN_BOOTSTRAP_ENABLED,'False')
    const deployment=join(pw,'deployment','python-typescript')
    fs.mkdirSync(deployment,{recursive:true})
    save(join(deployment,'.env.prod'),"MYSQL_PASSWORD=ignored\nJWT_SECRET_KEY=ignored\nSUPERVISOR_API_PERMISSIONS_JSON='[\"plan.read\"]'\nFRONTEND_HOST_PORT=9999")
    const code=read(join(import.meta.dirname,'build.mjs'))
    const write=code.slice(code.indexOf('function saveApp('),code.indexOf('export function build('))
    const stage=code.slice(code.indexOf('  let app=cs?'),code.indexOf('  const web=join(input,front)'))
    save(join(pw,'base.env'),Object.entries(app).map(([k,v])=>k+"='"+v+"'").join('\n'))
    runInNewContext(write+stage,{inputs:{},pw,site:pw,dir:pw,cs:false,active:null,backend:{},state:{external:true},
      join,read,save,parseEnv,check,pythonActions,pythonApplication,pythonGrants})
    const result=parseEnv(read(join(pw,'app.env')))
    assert.equal(result.SUPERVISOR_API_PERMISSIONS_JSON,'["plan.read"]')
    assert.equal(result.OPERATOR_API_PERMISSIONS_JSON,'[]')
    assert.equal(result.JWT_SECRET_KEY,'a'.repeat(64))
    assert.equal(result.MYSQL_PASSWORD,'secret-marker')
    assert.equal(result.FRONTEND_HOST_PORT,undefined)
  } finally {rmSync(pw,{recursive:true,force:true})}
})

test('ARCH-PW-037 managed versions isolate sites, inherited roles, binding ownership and public values',{skip:!base},()=>{
  const pw=mkdtempSync(join(base,'components-'))
  try {
    const deploy=join(pw,'deployment')
    for (const folder of ['deployment/python-typescript','deployment/csharp-javascript','frontend-typescript',
      'backend-python','backend-csharp','frontend-javascript','settings','previous','build'])
      fs.mkdirSync(join(pw,folder),{recursive:true})
    const api=join(deploy,'python-typescript'),front=join(pw,'frontend-typescript'),back=join(pw,'backend-python')
    const bindings=(port)=>({web:{ip:'127.0.0.1',port},api:{ip:'127.0.0.2',port:port+1}})
    const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
    const old={[S]:'["plan.read"]',[O]:'["plan.read"]'}
    const inputs={}
    save(join(back,'.env.docker.prod'),S+'=invalid')
    save(join(api,'.env.prod'),O+'=["plan.read"]')
    save(join(back,'.env.prod'),O+'=[]\nMYSQL_PASSWORD=marker')
    save(join(front,'.env.prod'),"VITE_SYSTEM_SUBTITLE_EN_US=''\nVITE_SECRET=marker\nBACKEND_HOST_PORT=1")
    for (const [pair,ports] of [['python-ts',bindings(19001)],['python-ts',bindings(29001)],['csharp-js',bindings(39001)]])
      assert.deepEqual(endpoints(pair,{ports},deploy,{}),ports)
    assert.equal(endpoints('python-ts',{version:'old'},deploy,{}),undefined)
    const overwritten=pythonGrants(api,old,inputs,true)
    assert.deepEqual(overwritten,{...old,[O]:'[]'})
    save(join(back,'.env.prod'),'BACKEND_HOST_PORT=33333')
    const next=endpoints('python-ts',{ports:bindings(19001)},deploy,inputs)
    assert.equal(next.api.port,33333)
    rmSync(join(back,'.env.prod'))
    save(join(api,'.env.prod'),O+'=["plan.read"]\nBACKEND_HOST_PORT=11111')
    assert.deepEqual(pythonGrants(api,overwritten,inputs,true),overwritten)
    assert.deepEqual(endpoints('python-ts',{ports:next},deploy,inputs),next)
    const cs=join(pw,'backend-csharp'),doc={Auth:{SupervisorPermissionsJson:old[S],OperatorPermissionsJson:old[O]}}
    save(join(cs,'.env.prod'),O+'=[]')
    save(join(cs,'.env.docker.prod'),O+'=["plan.read"]')
    const grants={}
    assert(csharpGrants(cs,doc,grants,true))
    rmSync(join(cs,'.env.prod'))
    assert(!csharpGrants(cs,doc,grants,true))
    assert.equal(doc.Auth.OperatorPermissionsJson,'[]')
    const cfg=join(pw,'settings'),page='VITE_OPERATOR_PAGE_ACCESS_JSON'
    save(join(cfg,'settings.json'),{frontend:{VITE_SUPERVISOR_PAGE_ACCESS_JSON:'["plan.list"]',[page]:'["plan.list"]'}})
    save(join(front,'.env.prod'),read(join(front,'.env.prod'))+'\n'+page+'=[]')
    assert.equal(pageGrants(front,cfg,inputs,true)[page],'[]')
    const previous=join(pw,'previous'),web=join(pw,'build')
    assert.throws(()=>productionBrand(front,web,{},previous),/Restore original/)
    save(join(previous,'.env.production'),read(join(import.meta.dirname,'../../frontend-typescript/.env.example')))
    assert.equal(productionBrand(front,web,inputs,previous).VITE_SYSTEM_SUBTITLE_EN_US,'')
    rmSync(join(front,'.env.prod'))
    save(join(front,'.env.production'),page+'=["plan.list"]\nVITE_SYSTEM_SUBTITLE_EN_US=old')
    assert.equal(productionBrand(front,web,inputs,previous).VITE_SYSTEM_SUBTITLE_EN_US,'')
    assert.equal(pageGrants(front,cfg,inputs,true)[page],'[]')
    assert(!JSON.stringify(inputs).includes('marker'))
    const build=read(join(import.meta.dirname,'build.mjs'))
    const pnpm=build.slice(build.indexOf('function pnpm('),build.indexOf('const profiles'))
    const env=runInNewContext(pnpm+'\npnpm([],"test")',{process:{env:{VITE_SECRET:'marker',vite_logo:'marker'}},
      buildSource:()=>'',windows:false,run:(_,args,options)=>options.env})
    assert(!JSON.stringify(env).includes('marker'))
  } finally {rmSync(pw,{recursive:true,force:true})}
})

test('ARCH-PW-037 F1 reappearing legacy inputs cannot broaden inherited bindings or grants',{skip:!base},()=>{
  const pw=mkdtempSync(join(base,'returning-'))
  try {
    const deploy=join(pw,'deployment'),pair=join(deploy,'python-typescript')
    fs.mkdirSync(pair,{recursive:true})
    const current={ports:{web:{ip:'127.0.0.1',port:19181},api:{ip:'127.0.0.1',port:19182}}}
    const inputs={}
    assert.deepEqual(endpoints('python-ts',current,deploy,inputs),current.ports)
    save(join(pair,'.env.prod'),'FRONTEND_BIND_IP=0.0.0.0')
    assert.throws(()=>endpoints('python-ts',current,deploy,inputs),/FRONTEND_BIND_IP/)
    const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
    const installed={[S]:'["plan.read"]',[O]:'[]'}
    const web=join(pw,'frontend-typescript')
    fs.mkdirSync(web)
    save(join(pw,'settings.json'),{frontend:{}})
    save(join(web,'.env.production'),'VITE_SUPERVISOR_PAGE_ACCESS_JSON=["plan.list"]')
    assert.throws(()=>pageGrants(web,pw,{},true),/VITE_SUPERVISOR_PAGE_ACCESS_JSON/)
    for (const cs of [false,true]) {
      const snapshot={}
      roleInputs({},installed,installed,snapshot,cs)
      roleInputs({},{},installed,snapshot,cs)
      assert.throws(()=>roleInputs({},{[O]:installed[S]},installed,snapshot,cs),/OPERATOR_API_PERMISSIONS_JSON/)
      assert.deepEqual(roleInputs({[O]:'[]'},{[O]:installed[S]},installed,snapshot,cs),installed)
    }
  } finally {rmSync(pw,{recursive:true,force:true})}
})

test('ARCH-PW-037 F2 compare Python actions by source and effective permission set',()=>{
  const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
  const legacy={API_PERMISSION_MODE:'actions',[S]:'["scheduling.write"]',[O]:'[]'}
  const current=pythonApplication({},pythonActions(legacy))
  assert.deepEqual(roleInputs({},legacy,current,{}),current)
  assert.throws(()=>roleInputs({[S]:legacy[S]},legacy,current,{}),/confirm scheduling.read/)
  assert.throws(()=>roleInputs({API_PERMISSION_MODE:'actions'},{[S]:legacy[S]},current,{}),/confirm scheduling.read/)
  assert.throws(()=>roleInputs({},{...legacy,[S]:'["plan.write"]'},current,{}),/SUPERVISOR_API_PERMISSIONS_JSON/)
})

test('ARCH-PW-037 F3 incomplete or invalid old branding cannot fall back to a demo',{skip:!base},()=>{
  const pw=mkdtempSync(join(base,'lost-brand-'))
  try {
    const front=join(pw,'frontend-typescript'),previous=join(pw,'old'),web=join(pw,'candidate')
    for (const dir of [front,previous,web]) fs.mkdirSync(dir)
    const template=read(join(import.meta.dirname,'../../frontend-typescript/.env.example'))
    save(join(web,'.env.example'),template)
    save(join(front,'.env.prod'),"VITE_SYSTEM_SUBTITLE_EN_US=''")
    for (const old of ['', '# comment', 'VITE_SYSTEM_NAME_EN_US=Site', 'VITE_UNKNOWN=ignored',
        template.replace('VITE_BRAND_LOGO_FILE=demo-organization-logo.svg','VITE_BRAND_LOGO_FILE='),
        template.replace('VITE_BRAND_LOGO_ALIGN=center','VITE_BRAND_LOGO_ALIGN=bad')]) {
      save(join(front,'.env.production'),old)
      assert.throws(()=>productionBrand(front,web,{},previous),/VITE_/)
    }
    save(join(front,'.env.production'),'# only')
    assert.equal(productionBrand(front,web,{}).VITE_SYSTEM_SUBTITLE_EN_US,'')
    save(join(previous,'.env.production'),template)
    assert.equal(productionBrand(front,web,{},previous).VITE_SYSTEM_SUBTITLE_EN_US,'')
  } finally {rmSync(pw,{recursive:true,force:true})}
})
