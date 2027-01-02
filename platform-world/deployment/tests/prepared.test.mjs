// 离线 CLI 替身。运行实际 create、init-dev、stop 和 up 控制流，不连接引擎。
import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import cp from 'node:child_process'
import {syncBuiltinESMExports} from 'node:module'
import {randomBytes,createHash} from 'node:crypto'
import {userInfo} from 'node:os'
import {isIPv4} from 'node:net'
import * as fs from 'node:fs'
import {join,resolve} from 'node:path'
import {parseEnv} from 'node:util'
import {runInNewContext} from 'node:vm'
import * as common from '../windows/common.mjs'
import * as bootstrap from '../lib/bootstrap.mjs'
import * as projectFns from '../lib/project.mjs'
import * as bind from '../lib/bind.mjs'
import * as storage from '../lib/storage.mjs'
import * as engine from '../lib/engine.mjs'
import * as prepared from '../lib/prepared.mjs'
import {candidate} from '../lib/prepare.mjs'
import {certificates} from '../windows/csharp.mjs'
import {actions,development,select,directories} from '../lib/component-env.mjs'
import {roleInputs,pythonActions,pythonApplication} from '../windows/permissions.mjs'

const cwd=resolve(import.meta.dirname,'..'),root=resolve(cwd,'..')
const base=resolve(root,'../.local/ARCH-PW-037')
fs.mkdirSync(base,{recursive:true})
const fixture=fs.mkdtempSync(join(base,'inputs-'))
after(()=>fs.rmSync(fixture,{recursive:true,force:true}))
const roles=['maintenance','python','typescript']
const env={PW_PREPARED_COMMIT:'1'.repeat(40),...Object.fromEntries(roles.map((r,i)=>
  ['PW_PREPARED_'+r.toUpperCase(),'sha256:'+String(i+1).repeat(64)]))}
const record=prepared.receipt(env),platform='linux/amd64'
const mysqlId='sha256:'+'a'.repeat(64)
const prefix=candidate(fixture,'cn',platform)
const expected={maintenance:{},python:{},typescript:{}}
const tracked=[]
function add(path,text) {
  const file=join(fixture,path)
  fs.mkdirSync(resolve(file,'..'),{recursive:true})
  fs.writeFileSync(file,text)
  const blob=createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0'+text).digest('hex')
  tracked.push('100644 blob '+blob+'\t'+path)
}
for (const path of ['backend-python/.dockerignore','backend-python/Dockerfile.dev.dockerignore',
  'frontend-typescript/Dockerfile.dev.dockerignore','frontend-typescript/Dockerfile.dev',
  'backend-python/Dockerfile','backend-python/Dockerfile.dev']) add(path,common.read(join(root,path)))
for (const file of ['alembic/versions/v.py','app/main.py','common/a.py','config/policy.yaml','core/a.py','database/a.py',
  'projection/a.py','scripts/maintenance/init.py','alembic.ini','main.py','settings.py','pyproject.toml','uv.lock']) {
  const text=file==='uv.lock'?'https://mirrors.aliyun.com/pypi/packages/abc':file
  add('backend-python/'+file,text)
  expected.maintenance[file]=[common.hash(text)]
  if (['pyproject.toml','uv.lock'].includes(file)) expected.python[file]=expected.maintenance[file]
}
for (const file of ['package.json','pnpm-lock.yaml','pnpm-workspace.yaml']) {
  add('frontend-typescript/'+file,file)
  expected.typescript[file]=[common.hash(file)]
}
add('backend-python/app/dashboard/mocks/dashboard.py','ignored')
add('backend-python/app/plans/draft.md','ignored')
let staged=''
function git(args) {
  const [,dir,cmd,...rest]=args
  assert.equal(dir,fixture)
  switch(cmd) {
    case 'rev-parse': return {status:0,stdout:record.commit}
    case 'merge-base': return {status:0,stdout:''}
    case 'show': return {status:0,stdout:common.read(join(root,rest[0].split('platform-world/')[1]))}
    case 'ls-tree': return {status:0,stdout:tracked.filter(row=>rest.slice(3).some(path=>
      row.endsWith('\t'+path) || row.includes('\t'+path+'/'))).join('\0')}
    case 'diff': return {status:0,stdout:rest.includes('backend-python/app')?staged:''}
    default: assert.fail(cmd)
  }
}
function mockGit(t) {
  const mock=t.mock.method(cp,'spawnSync',(cmd,args)=>{assert.equal(cmd,'git');return git(args)})
  syncBuiltinESMExports()
  t.after(()=>{mock.mock.restore();syncBuiltinESMExports()})
}
const mysql=storage.image

test('one bare flag, correct pair, nonempty trusted receipt and scoped tag',t=>{
  mockGit(t)
  assert.equal(candidate('/home/user/ics-system/aiis-ics-arch/platform-world','cn',platform),'pw-prepare-76128d262c3ad187')
  const options=(args,pair='python-ts')=>projectFns.projectOptions('dev',args,pair)
  const flag='--use-prepared'
  assert(options(['--task','ARCH-PW-034',flag,'--storage','volume','--round','01']).reuse)
  for (const args of [[flag,flag],[flag,'yes'],['--use-prepared=true']]) assert.throws(()=>options(args))
  assert.throws(()=>options([flag],'csharp-js'))
  assert.throws(()=>prepared.receipt({}),/PW_PREPARED_COMMIT.*PW_PREPARED_TYPESCRIPT/)
  for (const value of ['',record.ids[0],'sha256:123']) assert.throws(()=>prepared.receipt({...env,PW_PREPARED_PYTHON:value}))
  assert.throws(()=>prepared.manifests('0'.repeat(40),fixture),/ancestry/)
  const actual=prepared.manifests(record.commit,fixture)
  assert(!actual.maintenance['app/dashboard/mocks/dashboard.py'])
  assert(Object.keys(actual.maintenance).some(k=>k.startsWith('alembic/versions/')))
  assert.deepEqual(Object.keys(actual.python).sort(),['pyproject.toml','uv.lock'])
  assert.equal(Object.keys(actual.typescript).length,3)
})

test('source edits, additions, removals, staged changes, lock drift and incompatible recipes',t=>{
  mockGit(t)
  const verify=()=>prepared.manifests(record.commit,fixture)
  for (const file of ['backend-python/app/new.py','backend-python/alembic/versions/v.py','backend-python/uv.lock',
    'backend-python/scripts/maintenance/init.py','frontend-typescript/pnpm-lock.yaml','backend-python/Dockerfile']) {
    const path=join(fixture,file)
    const original=fs.existsSync(path)?common.read(path):null
    try {
      fs.writeFileSync(path,'changed')
      assert.throws(verify)
      fs.unlinkSync(path)
      if (original) assert.throws(verify)
    } finally { if (original) fs.writeFileSync(path,original) }
  }
  try {
    staged='backend-python/app/main.py'
    assert.throws(verify,/staged/)
    staged='backend-python/app/plans/draft.md'
    verify()
  } finally { staged='' }
})

test('equivalent uv source substitution works, arbitrary lock substitution fails',t=>{
  mockGit(t)
  const f=inventory()
  const replace=url=>{
    for (const r of ['maintenance','python']) f.content[r]=f.content[r].replace(/^.*  uv.lock$/m,common.hash(url)+'  uv.lock')
  }
  replace('https://files.pythonhosted.org/packages/abc')
  assert.equal(prepared.reuseImages(platform,record,f.query,fixture).mysql,mysqlId)
  replace('https://other.invalid/packages/abc')
  assert.throws(()=>prepared.reuseImages(platform,record,f.query,fixture),/content/)
})

function inventory() {
  const images=new Map([[mysql,{Id:mysqlId,Config:{Env:['MYSQL_VERSION=8.4.6-1.el9'],Entrypoint:['docker-entrypoint.sh']}}]])
  for (const [i,role] of roles.entries()) {
    images.set(prefix+':'+role,{Id:record.ids[i],Config:{WorkingDir:'/app',Env:[i===2?'NODE_VERSION=22.19.0':'PYTHON_VERSION=3.11.14'],
      Cmd:[['python','main.py'],['uv','run','--no-sync','python','run.py'],['pnpm','run','dev','--host','0.0.0.0']][i],
      Entrypoint:i===2?['docker-entrypoint.sh']:null}})
  }
  const content=Object.fromEntries(roles.map(r=>[r,Object.entries(expected[r]).map(([k,v])=>v[0]+'  '+k).join('\n')]))
  const query=a=>{
    const ref=a.at(-1).replace(candidate(root,'cn',platform),prefix)
    if (a[1]==='ls') return images.get(ref)?.Id||''
    if (a[1]==='inspect') {
      assert(images.has(ref))
      return JSON.stringify([{Os:'linux',Architecture:'amd64',...images.get(ref)}])
    }
    if (a[1]==='tag') {
      assert(!images.has(ref))
      images.set(ref,[...images.values()].find(m=>m.Id===a[2]))
      return ''
    }
    assert.equal(a[0],'run')
    assert(a.includes('none') && a.includes('--read-only') && a.includes('--rm') && a.includes('--pull=never'))
    assert(!a.includes('-v') && !a.includes('--mount'))
    return content[roles[record.ids.findIndex(id=>a.includes(id))]]
  }
  return {images,query,content}
}

test('wrong IDs, architecture, command, missing tags, altered or missing files fail before registration',t=>{
  mockGit(t)
  for (const mutate of [
    f=>f.images.delete(mysql),f=>f.images.get(mysql).Config.Env=[],
    f=>f.images.get(prefix+':maintenance').Architecture='arm64',
    f=>f.images.get(prefix+':python').Id=record.ids[2],
    f=>f.images.get(prefix+':typescript').Config.Entrypoint=null,
    f=>f.images.get(prefix+':python').Config.Cmd=['sh'],
    f=>f.images.delete(prefix+':python'),
    ...roles.flatMap(role=>[f=>f.content[role]=f.content[role].split('\n').slice(1).join('\n'),
      f=>f.content[role]+='\n'+'1'.repeat(64)+'  unexpected'])
  ]) {
    const f=inventory()
    mutate(f)
    assert.throws(()=>prepared.reuseImages(platform,record,f.query,fixture))
  }
})

const source=name=>common.read(join(cwd,name)).replaceAll('import.meta.dirname',JSON.stringify(cwd))
const dev=source('dev.mjs').split('clearBootstrapShell()\n')[1].split('try { main()')[0]+'main()'
const init=source('init-db.mjs').split('clearBootstrapShell()\n')[1]
const project='aiis-ics-arch-dev',net=project+'_default',volume=project+'_mysql_data'
const uuid='12345678-1234-1234-1234-123456789abc',ca='-----BEGIN CERTIFICATE-----'
const dbName=project+'-mysql',labels={'com.docker.compose.project':project,'com.docker.compose.network':'default'}
const serialize=object=>JSON.stringify([object])

function lifecycle(t,fault,modern=false) {
  fs.mkdirSync(base,{recursive:true})
  const temp=fs.mkdtempSync(join(base,'cli-')),site=join(temp,'dev')
  const {images,query}=inventory(),volumes=new Map(),nodes=new Map(),calls=[]
  if (fault==='absent') images.delete(mysql)
  if (fault==='conflict') images.set(project+'-python:dev',{Id:mysqlId})
  const network={Id:'b'.repeat(64),Internal:true,Labels:labels,IPAM:{Config:[{Subnet:'10.0.0.0/24'}]},Containers:{}}
  let id,db,changed=false,failed
  const state=key=>common.read(join(site,key))
  const data=join(site,'mysql')
  const model=()=>{
    db=parseEnv(state('db.env'))
    id=db.MYSQL_DATABASE
    return {name:project,networks:{default:{name:net}},volumes:{tls:{name:id+'-tls'},mysql_data:{name:volume,external:true}},
      services:{mysql:{image:mysql,container_name:dbName,command:bind.mysqlCommand(true,modern),labels:modern?{'pw.mysql.policy':'bind-case-1','pw.mysql.path':data}:{'pw.mysql.volume':volume},
        volumes:modern?[{target:'/var/lib/mysql',source:data,type:'bind',bind:{create_host_path:false}}]:[{target:'/var/lib/mysql',source:'mysql_data',type:'volume'}]},
        backend:{image:project+'-python:dev',environment:{}},frontend:{image:project+'-typescript:dev'}}}
  }
  function create(service) {
    const name=service==='mysql'?dbName:project+'-'+service+'-1'
    const tag=model().services[service].image
    const node={Id:name,Image:images.get(tag).Id,Name:'/'+name,State:{Status:'created'},
      Config:{Image:tag,Labels:{...labels,'com.docker.compose.service':service}}}
    if (service!=='mysql') {
      const port=service==='frontend'?'5191':'8000'
      node.HostConfig={PortBindings:{[port+'/tcp']:[{HostIp:'0.0.0.0',HostPort:port}]}}
    }
    if (service==='mysql') {
      Object.assign(node.Config.Labels,model().services.mysql.labels)
      Object.assign(node.Config,{Entrypoint:['docker-entrypoint.sh'],Cmd:bind.mysqlCommand(true,modern),
        Env:['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+db.MYSQL_ROOT_PASSWORD,'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai']})
      node.HostConfig={NetworkMode:net}
      node.NetworkSettings={Networks:{[net]:{NetworkID:network.Id,Aliases:['mysql']}}}
      node.Mounts=[modern?{Type:'bind',Source:data,RW:true,Destination:'/var/lib/mysql'}:{Type:'volume',Name:volume,Driver:'local',RW:true,Destination:'/var/lib/mysql'},
        {Type:'volume',Name:id+'-tls',Driver:'local',RW:false,Destination:'/run/mysql-tls'}]
      network.Containers[name]={Name:name}
    }
    if (service===fault) node.Image='replaced'
    nodes.set(name,node)
  }
  function replaceDatabase(stage) {
    if (fault===stage+'-id') nodes.get(dbName).Id='replaced'
    if (fault===stage+'-image') nodes.get(dbName).Image='sha256:'+'f'.repeat(64)
  }
  function cli(args,input) {
    const a=args[0]==='--context'?args.slice(2):args
    calls.push(a)
    const [cmd,verb]=a,ref=a.at(-1)
    if (cmd==='context') return verb==='show'?'desktop-linux':'unix://'+userInfo().homedir+'/.docker/desktop/docker.sock'
    if (cmd==='info') return JSON.stringify({OSType:'linux',OperatingSystem:'Docker Desktop',Architecture:'amd64',ID:changed?'other':'original'})
    if (cmd==='image' || cmd==='run' && a.includes('--cap-drop=ALL')) return query(a)
    if (cmd==='container') return serialize(nodes.get(ref))
    if (cmd==='network') return verb==='ls'?'':serialize(network)
    if (cmd==='volume') {
      if (verb==='ls') return ''
      if (verb==='create') {
        volumes.set(ref,{Name:ref,Scope:'local',Driver:'local',
          Labels:Object.fromEntries(a.filter(s=>s.startsWith('pw.')).map(s=>s.split('=')))})
        return ref
      }
      return serialize(volumes.get(ref))
    }
    if (cmd==='ps' && (a.includes('--no-trunc') || a.some(s=>s.startsWith('label=pw.mysql.path=')))) return ''
    if (cmd==='ps') return a.includes('-aq')?'':a.some(s=>s.startsWith('volume='))?
      (nodes.has(dbName)?dbName:''):[...nodes.keys()].join('\n')
    if (cmd==='compose') {
      if (ref==='--help') return '--format --wait --no-build --no-recreate --pull'
      if (a.includes('config')) return JSON.stringify(model())
      if (a.includes('rm')) for (const name of nodes.keys()) if (name!==dbName) nodes.delete(name)
      if (a.includes('create') || a.includes('up')) for (const s of a.filter(s=>['mysql','frontend','backend'].includes(s))) create(s)
      if (a.includes('create') && ref==='frontend') replaceDatabase('apps-create')
      if (a.includes('start')) replaceDatabase(ref==='mysql'?'db-start':'apps-start')
      if (a.includes('start') || a.includes('up')) for (const n of nodes.values())
        n.State={Status:'running',Running:true,Health:{Status:'healthy'}}
      return ''
    }
    if (cmd==='stop') {nodes.get(ref).State={Status:'exited',Running:false,ExitCode:0};return ''}
    if (cmd==='run') {
      if (a.some(s=>s.includes('cat .pwCheck'))) {
        const scratch=a.find(s=>s.startsWith('type=bind,src=')).split(',')[1].slice(4)
        const insensitive=fs.existsSync(join(scratch,'.pwcheck'))
        fs.unlinkSync(join(scratch,'.pwCheck'))
        return (insensitive?'insensitive':'sensitive')+'\n'+(process.getuid?.()||999)
      }
      if (a.includes('--settings')) {
        if (fault==='engine') changed=true
        if (fault==='tag') images.delete(project+'-python:dev')
        return 'ok'
      }
      if (ref==='mysql') return '999'
      if (ref===project || a.some(s=>s.includes('cat ca.pem'))) return ca
      if (ref==='schema') replaceDatabase('schema')
      if (ref==='bootstrap-users') replaceDatabase('bootstrap')
      if (ref==='schema') return fault==='schema'?'':'{"revision":0}\n'.repeat(40)
      if (ref==='bootstrap-users') return 'target=admin_user status=created username=admin role=admin'
      return ''
    }
    assert.equal(cmd,'exec')
    if (ref.includes('@@lower_case_table_names')) return uuid+(ref.includes('@@version')?'\t8.4.6':'')+'\t1\t'+
      (JSON.parse(state('storage.json')).probe?.caseMode==='insensitive'?'1':'0')
    if (!input) return ''
    if (input==='SELECT @@server_uuid') return uuid
    if (input.startsWith('SELECT @@version')) return '8.4.6\t28800\t1'
    if (input==='SHOW DATABASES') return ['mysql','sys','performance_schema','information_schema',id].join('\n')
    if (input.startsWith('SELECT CONCAT')) return 'mysql.infoschema@localhostY\nmysql.session@localhostY\nmysql.sys@localhostY\nroot@localhostN'
    if (input.startsWith('USE ')) return '0'
    if (input.startsWith('SELECT version_num')) return 'e4122104c101'
    if (input.startsWith('SELECT account_locked')) return 'Y'
    if (input.startsWith('SHOW GRANTS')) return 'GRANT USAGE ON *.* TO migrator'
    if (input.startsWith('SELECT COUNT')) return '3'
    return ''
  }
  const saved={...process.env}
  for (const k of ['DOCKER_HOST','DOCKER_DEFAULT_PLATFORM','BUILDX_BUILDER','BUILDKIT_HOST']) delete process.env[k]
  Object.assign(process.env,env,{PW_SOURCE:'cn'})
  const mock=t.mock.method(cp,'spawnSync',(cmd,args,opts)=>{
    if (cmd==='git') return git(args)
    assert.equal(cmd,'docker')
    if (args[3]==='inspect' && args[2]!=='image' && !nodes.has(args[4]) && !volumes.has(args[4]) && !(nodes.size && args[4]===net))
      return {status:1,stderr:'no such object'}
    return {status:0,stdout:cli(args),stderr:''}
  })
  syncBuiltinESMExports()
  t.after(()=>{
    mock.mock.restore()
    syncBuiltinESMExports()
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key]
    Object.assign(process.env,saved)
    fs.rmSync(temp,{force:true,recursive:true})
  })
  function execFileSync(cmd,args,{input,env}) {
    if (cmd==='docker') return cli(args,input)
    assert.equal(args[0],'init-db.mjs')
    const child={argv:['node',...args],env}
    runInNewContext(init,{...context,process:child,console:{log(){},error:m=>failed=m},
      composePath:p=>p.endsWith('/runtime/platform-world/dev')?site:p,
      readFileSync:(path,...opts)=>path===0?input:fs.readFileSync(path,...opts)})
    if (child.exitCode) throw Error(failed)
    replaceDatabase('after-init')
  }
  const context={actions,development,select,directories,roleInputs,componentInput:()=>({}),...fs,...common,...bootstrap,...projectFns,...bind,...storage,...prepared,...engine,
    Buffer,join,resolve,parseEnv,isIPv4,randomBytes,certificates,pythonActions,pythonApplication,
    guardPrepared:(ids,p,id,tagged)=>prepared.guardPrepared(ids,p,id,tagged,'linux'),localEngine:request=>engine.localEngine(request,undefined,'linux'),execFileSync,
    reuseImages:(p,r)=>prepared.reuseImages(p,r,common.docker,fixture),root:temp,mysqlImage:mysql,prepareRoot:()=>{},freePorts:()=>{},
    existsSync:p=>p.endsWith('/.env.dev')?false:p.endsWith('/.env.docker.dev')?true:fs.existsSync(p),
    lstatSync:(p,...args)=>p.endsWith('/pw-dev')?undefined:fs.lstatSync(p,...args)}
  if (modern) {
    const code=source('lib/storage.mjs')
    const funcs=code.slice(code.indexOf('function volumeOwner'),code.indexOf('// 空卷初始')).replaceAll('export ','')
    Object.assign(context,runInNewContext(funcs+'\n;({storage,checkBind})',{...context,process}))
  }
  const run=(...args)=>runInNewContext(dev,{...context,process:{argv:['node','dev',...args],env:process.env,execPath:'node'}})
  const start=()=>run('create','python-ts','--use-prepared',...(modern?[]:['--storage','volume']))
  return {start,run,calls,state,site,volumes,nodes}
}

for (const modern of [true,false]) test('prepared migration, admin, stop and up, bind='+modern,t=>{
  const f=lifecycle(t,null,modern)
  f.start()
  assert.equal(f.state('ready'),uuid)
  assert.equal(f.state('migration.jsonl').trim().split('\n').length,40)
  assert.throws(f.start,/already exists/)
  f.run('stop')
  assert([...f.nodes.values()].every(n=>!n.State.Running))
  f.run('up','python-ts')
  assert.equal(f.nodes.size,3)
  for (const command of ['schema','bootstrap-users']) assert.equal(f.calls.filter(a=>a.at(-1)===command).length,1)
  assert.equal(f.calls.filter(a=>a.includes('--cap-drop=ALL')).length,3)
  for (const a of f.calls) {
    assert(!['build','buildx','pull'].includes(a[0]))
    if (a[0]==='run') assert(a.includes('--pull=never'))
    if (a.includes('create') && a[0]==='compose' && !a.includes('--help'))
      assert(a.includes('--no-build') && a[a.indexOf('--pull')+1]==='never')
  }
})
for (const fault of ['absent','conflict']) test('no site or business resources after '+fault,t=>{
  const f=lifecycle(t,fault)
  assert.throws(f.start,/Missing local managed MySQL|Project occupied/)
  assert(!fs.existsSync(f.site) && !f.nodes.size && !f.volumes.size)
  assert(!f.calls.some(a=>['pull','buildx','build'].includes(a[0]) || a[1]==='tag'))
})
for (const fault of ['engine','tag','mysql','backend','schema']) test('prepared stops on '+fault,t=>{
  const f=lifecycle(t,fault)
  assert.throws(f.start)
  assert.throws(f.start,/already exists/)
  if (['engine','tag'].includes(fault)) assert(!f.volumes.size)
  if (['mysql','backend'].includes(fault)) assert(![...f.nodes.values()].find(n=>n.Image==='replaced').State.Running)
  if (fault==='schema') {
    assert(!fs.existsSync(join(f.site,'ready')))
    assert(f.volumes.has(volume) && fs.existsSync(join(f.site,'identity.txt')))
  }
})

for (const role of roles) test('reject incompatible '+role+' runtime metadata before any probe',t=>{
  mockGit(t)
  const f=inventory()
  f.images.get(prefix+':'+role).Config.Env=[role==='typescript'?'NODE_VERSION=18.20.0':'PYTHON_VERSION=3.10.9']
  let probes=0
  assert.throws(()=>prepared.reuseImages(platform,record,a=>{
    if (a[0]==='run') probes++
    return f.query(a)
  },fixture),/version/)
  assert.equal(probes,0)
})

for (const stage of ['db-start','schema','bootstrap','after-init','apps-create','apps-start'])
  for (const field of ['id','image']) test('MySQL '+field+' changed at '+stage,t=>{
    const f=lifecycle(t,stage+'-'+field)
    assert.throws(f.start,/prepared MySQL|initialization failed/)
    assert.equal(fs.existsSync(join(f.site,'ready')),stage.startsWith('apps-'))
    assert(f.volumes.has(volume))
    if (stage==='db-start') assert(!f.calls.some(a=>a[0]==='exec'))
    if (stage==='schema') assert(!f.calls.some(a=>a.at(-1)==='bootstrap-users'))
    if (stage==='after-init') assert(fs.existsSync(join(f.site,'migration.jsonl')))
    if (stage!=='apps-start') assert(!f.nodes.get(project+'-backend-1')?.State.Running)
    assert(!f.calls.some(a=>a[0]==='compose' && a.at(-1)==='ps'))
  })

// 用本机 POSIX sh 执行实际版本判定分支，命令输出来自替身，不解析网络和包源。
test('Node image metadata and shell runtime independently enforce 22-alpine and engines',{skip:process.platform==='win32'},t=>{
  mockGit(t)
  const f=inventory()
  let script
  const check=version=>{
    f.images.get(prefix+':typescript').Config.Env=['NODE_VERSION='+version]
    prepared.reuseImages(platform,record,a=>{
      if (a[0]==='run' && a.includes(record.ids[2])) script=a[a.indexOf('-ec')+1].split('; test -x')[0]
      return f.query(a)
    },fixture)
  }
  const shell=version=>cp.execFileSync('sh',['-ec','node() { printf "%s\\n" "$VERSION"; }; '+script],
    {env:{PATH:process.env.PATH,VERSION:'v'+version},stdio:'pipe'})
  for (const version of ['22.19.0','22.19.1','22.20.0','22.100.42']) {
    check(version)
    shell(version)
  }
  for (const version of ['22.18.0','22.18.99','22.9.0','23.0.0','22.19','22.19.0-rc.1','22.019.0','22.19.00','22.19.x','22.19.0\nv22.18.0']) {
    assert.throws(()=>check(version),/version/)
    assert.throws(()=>shell(version))
  }
})

test('read pinned npm install without starting pnpm, and verify offline uv', {skip:process.platform==='win32'},t=>{
  mockGit(t)
  const f=inventory(),scripts=[]
  prepared.reuseImages(platform,record,a=>{
    if (a[0]==='run') scripts.push(a[a.indexOf('-ec')+1])
    return f.query(a)
  },fixture)
  for (const script of scripts) cp.execFileSync('sh',['-n','-c',script])
  const run=(script,env)=>cp.execFileSync('sh',['-ec',script],{env:{PATH:process.env.PATH,...env},stdio:'pipe'})
  for (const script of scripts.slice(0,2)) {
    const probe='uv() { test "$UV_OFFLINE" = 1 && test "$1" = --version && echo "$VERSION"; }; '+
      script.split('; .venv/bin/python')[0]
    for (const version of ['uv 0.7.8','uv 0.7.8 (abc 2025-01-01)']) run(probe,{VERSION:version})
    for (const version of ['uv 0.7.80','uv 0.7.7','uv 0.8.0','unknown']) assert.throws(()=>run(probe,{VERSION:version}))
  }
  const probe=scripts[2].split('; test -x node_modules/.bin/vite; ')[1].split('; test -z')[0]
  const dir=fs.mkdtempSync(join(base,'tool-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  const bin=join(dir,'bin'),pkg=join(dir,'lib/node_modules/pnpm'),entry=join(pkg,'bin/pnpm.cjs')
  fs.mkdirSync(bin)
  fs.mkdirSync(join(pkg,'bin'),{recursive:true})
  fs.writeFileSync(entry,'#!/bin/sh\nexit 1\n',{mode:0o755})
  fs.symlinkSync(entry,join(bin,'pnpm'))
  const verify=version=>{
    fs.writeFileSync(join(pkg,'package.json'),JSON.stringify({name:'pnpm',version,bin:{pnpm:'bin/pnpm.cjs'}}))
    run(probe,{PATH:bin+':'+process.env.PATH})
  }
  verify('11.11.0')
  assert.throws(()=>verify('11.10.0'))
  fs.unlinkSync(join(bin,'pnpm'))
  fs.writeFileSync(join(bin,'pnpm'),'#!/bin/sh\nexit 0\n',{mode:0o755})
  assert.throws(()=>verify('11.11.0'))
})
