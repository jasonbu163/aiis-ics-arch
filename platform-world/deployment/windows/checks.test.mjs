// 无服务回归。临时目录必须由操作人指定到本任务隔离区。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {productionBrand,settings} from './build.mjs'
import {decrypt} from './backup.mjs'
import {save,hash,digest,manifest,json} from './common.mjs'
import * as fs from 'node:fs'
import {dirname} from 'node:path'
import {parseEnv} from 'node:util'
const base=process.env.PW006_TEST_DIR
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
    for (const [frontend,backend] of [[{VITE_SCHEDULING_ADOPTED:'true'},{}],[{VITE_API_BASE_URL:'other'},{}],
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
  for (const name of ['.env.example','.env.docker.dev.example','.env.docker.prod.example']) {
    const template=read(join(import.meta.dirname,'../../backend-python',name))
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
    read:path=>files.get(path)??'MYSQL_USER=pwapp\nMYSQL_DATABASE=example',save:(path,value)=>files.set(path,value),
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
  assert.match(files.get(join('site','base.env')),/^MYSQL_USER=pwpython/m)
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
    const ctx={s,input,join,site:'site',root:'root',database:'pw_ics',check,existsSync:()=>false,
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

test('Only an initialized, undeployed site may retry across a tests and diagnostics update',()=>{
  const source=read(join(import.meta.dirname,'external.mjs'))
  const part=source.slice(source.indexOf('function retryWithFixes('),source.indexOf('function execute('))
  const s={ready:true,pairs:{},commit:'a'.repeat(40)}
  let changes=['deployment/windows/common.mjs','frontend-typescript/tests/module-registry/price-page.test.mjs']
  const run=()=>changes.map(p=>'platform-world/'+p).join('\0')+'\0'
  const retry=(action='deploy')=>runInNewContext(part+'\nretryWithFixes(s,action,commit)',{s,action,commit:'b'.repeat(40),run,root:'root'})
  assert.ok(retry())
  assert.equal(retry('init-db'),false)
  s.ready=false
  assert.equal(retry(),false)
  s.ready=true
  s.pairs['python-ts']={}
  assert.equal(retry(),false)
  s.pairs={}
  changes.push('backend-python/main.py')
  assert.equal(retry(),false)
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

test('Stopped web update swaps only dist and restores it if saving state fails', {skip:!base},()=>{
  const site=mkdtempSync(join(base,'refresh-')), dir=join(site,'v1')
  try {
    const dist=join(dir,'source/frontend-typescript/dist')
    fs.mkdirSync(dist,{recursive:true})
    fs.mkdirSync(join(dir,'settings'))
    save(join(dir,'settings/settings.json'),{frontend:{},backend:{},files:{}})
    save(join(site,'base.env'),'MYSQL_PASSWORD=fake')
    save(join(dir,'source/frontend-typescript/index.html'),'source')
    save(join(dir,'source.json'),{'frontend-typescript/index.html':hash('source')})
    save(join(dist,'index.html'),'old')
    const state={backend:'python',variant:'typescript',current:{version:'v1',api:'same',dist,assets:digest(manifest(dist))}}
    const src=read(join(import.meta.dirname,'build.mjs'))
    const code=src.slice(src.indexOf('function updateWeb('),src.indexOf('export function compileWeb('))
    const update=persist=>runInNewContext(code+'\nupdateWeb(state,site,persist)',{
      ...fs,join,dirname,parseEnv,site,state,persist,settings,json,read,hash,check,digest,manifest,pw:site,productionBrand,
      compileWeb(web){
        assert.equal(read(join(web,'index.html')),'source')
        fs.mkdirSync(join(web,'dist'))
        save(join(web,'dist/index.html'),'new')
        return digest(manifest(join(web,'dist')))
      }})
    assert.throws(()=>update(()=>{throw Error('save failed')}),/save failed/)
    assert.equal(read(join(dist,'index.html')),'old')
    update(next=>{state.current=next})
    assert.equal(read(join(dist,'index.html')),'new')
    assert.equal(state.current.assets,digest(manifest(dist)))
    assert.equal(state.current.api,'same')
    assert.ok(!readdirSync(dir).some(name=>name.startsWith('web-update-')))
  } finally {rmSync(site,{recursive:true,force:true})}
})
