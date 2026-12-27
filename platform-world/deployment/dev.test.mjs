// 只解析 Compose 模型，使用示例和假凭据，不连接数据库、不创建 Docker 资源。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const cwd=import.meta.dirname
const project='pwdevmodel'
for (const [pair,port] of [['python-typescript',8000],['csharp-javascript',18108]]) {
  test(pair+' uses only the private Dev MySQL and matching API',()=>{
    const front=pair.split('-')[1]
    const env={...process.env,COMPOSE_DISABLE_ENV_FILE:'1',MYSQL_DATABASE:'pwdevmodel',
      MYSQL_ROOT_PASSWORD:'example',DEV_SUPERVISOR:'[]',DEV_OPERATOR:'[]',PW_SOURCE:'official',
      DEV_WEB_FILE:resolve(cwd,'../frontend-'+front+'/.env.docker.dev.example'),
      DEV_APP_FILE:resolve(cwd,'../backend-python/.env.docker.dev.example')}
    const model=JSON.parse(execFileSync('docker',['compose','-p',project,'-f','docker-compose.dev.yml',
      '-f',pair+'/docker-compose.dev.yml','config','--format','json'],{cwd,env,encoding:'utf8'}))
    const {mysql,backend,frontend}=model.services
    assert.equal(model.volumes.mysql_data.name,project+'_mysql_data')
    assert.equal(mysql.volumes.find(v=>v.target==='/var/lib/mysql').source,'mysql_data')
    assert.equal(mysql.ports?.length??0,0)
    assert.equal(model.networks.default.internal,true)
    assert.deepEqual(Object.keys(mysql.networks),['default'])
    assert.deepEqual(Object.keys(frontend.networks),['web'])
    assert.equal(backend.depends_on.mysql.condition,'service_healthy')
    assert.equal(frontend.environment.VITE_PROXY_TARGET,'http://backend:'+port)
    for (const app of [backend,frontend]) {
      assert.equal(app.build.args.PW_SOURCE,'official')
      assert(!app.environment.MYSQL_ROOT_PASSWORD)
    }
    if (port===8000) assert.equal(backend.environment.MYSQL_HOST,'mysql')
    else assert.equal(backend.environment.AIIS_RUNTIME_CONFIG,'/run/pw/runtime.json')
  })
}

import {readFileSync} from 'node:fs'
import {policy,image,dataMount,storageMode} from './storage.mjs'

test('managed versions and external gates remain aligned',()=>{
  const source=path=>readFileSync(resolve(cwd,path),'utf8')
  for (const path of ['docker-compose.dev.yml','docker-compose.database-only.yml','python-javascript/docker-compose.dev.yml'])
    assert(source(path).includes('image: '+image),path)
  const [major,minor,patch]=policy.runtimeMinimum.split('.')
  assert(source('../backend-csharp/app/Acquisition/FactStore.cs').includes(`new Version(${major}, ${minor}, ${patch})`))
  assert(source('windows/external.mjs').includes(policy.runtimeMinimum))
  for (const version of [policy.runtimeMinimum,policy.fullChainMinimum]) {
    const [major,minor,patch]=version.split('.')
    assert.equal(+major,policy.major)
    assert(source('../backend-python/common/mysql_compat.py').includes(`>= (${minor}, ${patch})`))
  }
  assert(source('windows/pw.ps1').includes('mysql-policy.json'))
})

for(const dev of [true,false]) test((dev?'Dev':'database-only')+' cannot auto-create missing host storage',()=>{
  const project='pw009model'
  const files=dev?['dev']:['database-only','database-only.bind']
  const env={...process.env,COMPOSE_DISABLE_ENV_FILE:'1',MYSQL_DATABASE:project,MYSQL_ROOT_PASSWORD:'example',
    MYSQL_HOST_PORT:'29531',MYSQL_USER:'synthetic',MYSQL_PASSWORD:'example',PW_MYSQL_DIR:resolve(cwd,'../../.local/ARCH-PW-009/model')}
  const cmd=['compose','-p',project,...[...files,'bind'].flatMap(file=>['-f','docker-compose.'+file+'.yml']),
    'config','--format','json']
  const model=JSON.parse(execFileSync('docker',cmd,{cwd,env,encoding:'utf8'}))
  const mysql=model.services.mysql
  const mounts=mysql.volumes.filter(v=>v.target==='/var/lib/mysql')
  assert.equal(mounts.length,1)
  assert.equal(mounts[0].type,'bind')
  assert.equal(mounts[0].source,env.PW_MYSQL_DIR)
  assert(!mounts[0].bind.create_host_path)
  assert.equal(mysql.image,image)
  assert.equal(mysql.labels['pw.mysql.path'],env.PW_MYSQL_DIR)
  if(dev) assert(!mysql.ports?.length)
  else assert.equal(mysql.ports[0].host_ip,'127.0.0.1')
  assert.throws(()=>execFileSync('docker',cmd,{cwd,env:{...env,PW_MYSQL_DIR:''},stdio:'pipe'}))
})

import {runInNewContext} from 'node:vm'
import {parseEnv} from 'node:util'
import {basename,join,posix,win32} from 'node:path'
import {check} from './windows/common.mjs'
import {composePath,matchesSource,mysqlCommand,checkCase,checkModel,verifyRunning} from './bind.mjs'
const exclusive=(_,work)=>work()
const mountCases=[['linux','',true],['linux','/host_mnt',false],['linux','/run/desktop/mnt/host',false],
  ['darwin','/host_mnt',true],['darwin','/run/desktop/mnt/host',true],['darwin','/wrong',false]]

// 不提供真实写入或 Docker。模拟 Settings 返回值，实际 Settings 由 Python 合同测试覆盖。
for (const legacy of [true,false]) test((legacy?'legacy':'bind')+' Dev rejects invalid inputs before start or private writes',()=>{
  const source=readFileSync(resolve(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('const cwd='),source.indexOf('try { main()')).replace('import.meta.dirname','"/test/deployment"')+'\nmain()'
  const id='pw123456abcdef',project=id+'db',mysql=project+'-mysql',net=project+'_default'
  const uuid='12345678-1234-1234-1234-123456789abc',password='a'.repeat(64),subnet='10.1.0.0/24'
  const ca='-----BEGIN CERTIFICATE-----',labels={'com.docker.compose.project':project,
    'com.docker.compose.volume':'mysql_data','com.docker.compose.service':'mysql','pw.site':project}
  const files={'db.env':['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+password,'COMPOSE_PROJECT_NAME='+project].join('\n'),
    'csharp-keys.json':JSON.stringify({signing:Buffer.alloc(32,1).toString('base64'),binding:Buffer.alloc(32,2).toString('base64')}),
    'app.env':['API_V1_PREFIX=/api/v1','APP_NAME=test','APP_VERSION=1','DEBUG=False','TESTING=False','TZ=Asia/Shanghai','JWT_ALGORITHM=HS256',
      'ACCESS_TOKEN_EXPIRE_MINUTES=120','REFRESH_TOKEN_EXPIRE_DAYS=7','PRIMARY_DATABASE=mysql','DATABASE_TYPE=mysql',
      'MYSQL_ROOT_USER=','MYSQL_ROOT_PASSWORD=','MYSQL_HOST=mysql','MYSQL_USER=pwapp','MYSQL_PORT=3306','MYSQL_DATABASE='+id,'MYSQL_PASSWORD='+'b'.repeat(48),
      'JWT_SECRET_KEY='+password,'MYSQL_ENABLED=True','API_PERMISSION_MODE=actions','ADMIN_BOOTSTRAP_ENABLED=False'].join('\n'),
    'identity.txt':[id,uuid,subnet,'sha256:'+password].join(' '),pair:'python-ts',ready:uuid,'ca.pem':ca}
  const original={container:{Id:'original',Name:'/'+mysql,Image:'digest',State:{Status:'exited',ExitCode:0},
    Config:{Labels:labels,Image:image,Entrypoint:['docker-entrypoint.sh'],Env:['MYSQL_DATABASE='+id,
      'MYSQL_ROOT_PASSWORD='+password,'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai'],
      Cmd:['--skip-log-bin','--ssl-ca=/run/mysql-tls/ca.pem','--ssl-cert=/run/mysql-tls/server.pem','--ssl-key=/run/mysql-tls/server.key']},
    Mounts:[{Type:'volume',Name:project+'_mysql_data',Driver:'local',Destination:'/var/lib/mysql',RW:true},
      {Type:'volume',Name:id+'-tls',Driver:'local',Destination:'/run/mysql-tls',RW:false}],
    HostConfig:{NetworkMode:net},NetworkSettings:{Networks:{[net]:{NetworkID:'internal',Aliases:['mysql']}}}},
    image:{Id:'digest',Config:{Entrypoint:['docker-entrypoint.sh']}},volume:{Driver:'local',Labels:labels},
    network:{Id:'internal',Labels:labels,Internal:true,IPAM:{Config:[{Subnet:subnet}]}},owner:mysql,ca,files}
  if (!legacy) {
    original.container.Mounts[0]={Type:'bind',Destination:'/var/lib/mysql',Source:'/new/dev/mysql',RW:true}
    labels['pw.mysql.path']='/new/dev/mysql'
  }
  for (const [name,change] of Object.entries({
    valid:()=>{},link:x=>x.link=true,jwt:x=>x.files['app.env']=x.files['app.env'].replace('JWT_SECRET_KEY','missing'),
    missing:x=>x.files['app.env']=x.files['app.env'].replace('API_V1_PREFIX','missing'),
    prefix:x=>x.files['app.env']=x.files['app.env'].replace('/api/v1','/other'),
    invalid:x=>x.verdict='BACKEND_WORKERS int_parsing',tls:x=>x.container.Mounts.pop(),
    wrongCA:x=>x.files['ca.pem']+='bad',wrongCIDR:x=>x.files['identity.txt']=x.files['identity.txt'].replace(subnet,'10.2.0.0/24'),
    image:x=>x.container.Image='other',volume:x=>x.container.Mounts[0][legacy?'Name':'Source']='other',owner:x=>x.owner+='\nother',
    command:x=>x.container.Config.Cmd=['unknown'],network:x=>x.network.Id='other',source:x=>x.network.IPAM.Config[0].Subnet='10.2.0.0/24',
    ca:x=>x.ca='other',published:x=>x.container.HostConfig.PortBindings={3306:[]},server:x=>x.container.Config.Env=[]
  })) {
    const model=structuredClone(original),events=[]
    change(model)
    const stop=()=>{events.push('write'); throw Error('unexpected write')}
    const context={composePath,check,join,resolve,parseEnv,Buffer,mysqlCommand,exclusive,verifyRunning,registration:()=>({data:'/new/dev/mysql'}),storage:()=>{},localEngine:()=> 'linux/amd64',dataMount,validateMount:(_,__,node)=>check(node.Mounts[0].Source==='/new/dev/mysql','bind'),root:'/new',mysqlImage:image,buildSource:()=> 'cn',
      process:{platform:'linux',argv:['node','dev.mjs','up','python-ts'],env:{}},
      existsSync:path=>!legacy || !path.startsWith('/new'),lstatSync:path=>!legacy && path.endsWith('/pw-dev')?undefined:{isFile:()=>true,nlink:1},
      directory:()=>check(!model.link,'link'),read:path=>model.files[path.split('/').pop()]||'',
      save:stop,copyFileSync:stop,inspect:kind=>model[kind],execFileSync:(_,args)=>{
        if(args[0]==='context')return 'default'
        if(args[0]==='ps')return model.owner
        if(args[0]==='volume')return ''
        if(args.includes('--settings'))return model.verdict||'ok'
        if(args[0]==='compose' && args.includes('config'))return '{"services":{"backend":{"environment":{}}}}'
        if(args[0]==='run' && args.includes('--network') && args.includes('none'))return model.ca
        events.push(args[0]==='compose' && args.includes('start')?'start':'unexpected')
        throw Error('stop')
      }}
    assert.throws(()=>runInNewContext(code,context),undefined,name)
    assert.deepEqual(events,name==='valid'?['start']:[],name)
    if (name!=='valid') continue
    if (!legacy) {
      // 调用正式 validateMount。把第一次 UUID 探针作为已通过身份校验的界线。
      const shared=readFileSync(resolve(cwd,'storage.mjs'),'utf8')
      const verify=shared.slice(shared.indexOf('export function validateMount')).replace('export ','')
      for (const modern of [false,true]) for (const action of ['stop','status','logs','up','rebuild','switch']) {
        const args=['node','dev.mjs',action]
        if (['up','rebuild','switch'].includes(action)) args.push(action==='switch'?'csharp-js':'python-ts')
        for (const [platform,prefix,ok] of mountCases) {
          const x=structuredClone(original),data='/new/dev/mysql'
          x.network.Labels['com.docker.compose.network']='default'
          x.container.Mounts[0].Source=prefix+data
          x.container.Config.Cmd=mysqlCommand(true,modern)
          if (modern) x.container.Config.Labels['pw.mysql.policy']='bind-case-1'
          const record={project,id:'digest',data,uuid,network:'internal',...(modern?{mode:'bind',probe:{caseMode:'sensitive'}}:{})}
          const calls=[]
          const trap=action=>{calls.push(action);throw Error('intercepted')}
          const sandbox={...context,basename,matchesSource,process:{...context.process,platform,argv:args},
            registration:()=>record,inspect:kind=>x[kind],checkOwners:()=>{},verifyRunning:()=>{},
            execFileSync:(_,args)=>args[0]==='ps'?mysql:trap(args[0]),
            control:()=>trap('control'),save:()=>trap('save'),copyFileSync:()=>trap('copy')}
          delete sandbox.validateMount
          assert.throws(()=>runInNewContext(verify+'\n'+code,sandbox),ok?/docker run failed/:/Unexpected MySQL mount/)
          assert.deepEqual(calls,ok?['run']:[],[platform,prefix,modern,action].join(' '))
        }
      }
    }
    for (const action of ['stop','status','logs']) {
      for (const fault of ['none','wrong project','missing identity','linked ready','partial']) {
        events.length=0
        const files={...original.files}
        if (fault==='wrong project') files['db.env']=files['db.env'].replaceAll(id,'pw000000000001')
        if (fault==='missing identity') delete files['identity.txt']
        if (fault==='partial') {
          delete files.pair
          delete files.ready
          if (!legacy) delete files['identity.txt']
        }
        const sandbox={...context,process:{...context.process,argv:['node','dev.mjs',action]},
          read:path=>files[path.split('/').pop()]||'',
          registration:(_,projectName)=>{check(projectName===project,'project');return fault==='partial'?{pending:true}:{uuid}},
          lstatSync:path=>{
            const key=path.split('/').pop()
            if (['pair','ready','identity.txt'].includes(key) && !files[key])return undefined
            if (key==='ready' && fault==='linked ready')return {isFile:()=>false}
            return context.lstatSync(path)
          },
          control:(verb,nodes)=>events.push([verb,nodes.map(n=>n.Id).join()])}
        model.container.State={Status:'running',Running:true,Health:{Status:'unhealthy'}}
        if (fault==='none'||fault==='partial') {
          runInNewContext(code,sandbox)
          assert.deepEqual(events,[[action,'original']])
        } else {
          assert.throws(()=>runInNewContext(code,sandbox))
          assert.deepEqual(events,[])
        }
      }
    }
  }
})

test('database-only checks the actual object before start, rebuild or control',()=>{
  const source=readFileSync(resolve(cwd,'database-only.mjs'),'utf8')
  const shared=readFileSync(resolve(cwd,'storage.mjs'),'utf8')
  const code=shared.slice(shared.indexOf('export function validateMount')).replace('export ','')+
    '\n'+source.slice(source.indexOf('function loopback'),source.indexOf('try {main(')).replace('import.meta.dirname','"/test"')+
    '\nmain([action])'
  const project='pw123456abcdefdb',name=project+'-mysql',net=project+'_default',path='/test/database-only/mysql'
  const id='digest',password='a'.repeat(64),port='29615',network='private'
  const spec={'3306/tcp':[{HostIp:'127.0.0.1',HostPort:port}]}
  const fixture={
    vars:{COMPOSE_PROJECT_NAME:project,MYSQL_ROOT_PASSWORD:password,MYSQL_DATABASE:'aiis_ics_architecture',MYSQL_HOST_PORT:port},
    record:{data:path,project,id,network,uuid:'a'.repeat(36)},
    image:{Id:id,Config:{Cmd:['mysqld'],Entrypoint:['docker-entrypoint.sh']}},
    network:{Id:network,Labels:{'com.docker.compose.project':project,'com.docker.compose.network':'default'}},
    container:{Id:'mysql-id',Name:'/'+name,Image:id,State:{Running:true,Status:'running',Health:{Status:'healthy'}},
      Config:{Image:image,Cmd:['mysqld'],Entrypoint:['docker-entrypoint.sh'],
        Labels:{'pw.mysql.path':path,'com.docker.compose.project':project,'com.docker.compose.service':'mysql'},
        Env:['MYSQL_ROOT_PASSWORD='+password,'MYSQL_DATABASE=aiis_ics_architecture','TZ=Asia/Shanghai','MYSQL_ROOT_HOST=localhost']},
      Mounts:[{Destination:'/var/lib/mysql',Source:path,Type:'bind',RW:true}],
      HostConfig:{PortBindings:spec,NetworkMode:net},NetworkSettings:{Networks:{[net]:{NetworkID:network}},Ports:structuredClone(spec)}}}
  for (const modern of [false,true]) for (const action of ['stop','status','up','rebuild']) {
    for (const [reason,mutate] of Object.entries({
      ...Object.fromEntries(mountCases.map(([platform,prefix,allowed])=>[platform+prefix,x=>{
        x.container.Mounts[0].Source=prefix+path
        x.platform=platform
        x.allowed=allowed
      }])),...(modern?{
        missingPolicy:x=>delete x.container.Config.Labels['pw.mysql.policy'],
        missingArg:x=>x.container.Config.Cmd=['mysqld'],
        wrongArg:x=>x.container.Config.Cmd=['--lower-case-table-names=0'],
        overlap:x=>x.occupied=true,
        ...(['up','rebuild'].includes(action)?{wrongCase:x=>x.actual='0',wrongUuid:x=>x.uuid='f'.repeat(36)}:{})
      }:{}),port:x=>x.vars.MYSQL_HOST_PORT='29699',password:x=>x.vars.MYSQL_ROOT_PASSWORD='f'.repeat(64),
      network:x=>x.container.NetworkSettings.Networks[net].NetworkID='other',
      host:x=>x.container.HostConfig.PortBindings['3306/tcp'][0].HostIp='0.0.0.0',
      actual:x=>x.container.NetworkSettings.Ports['3306/tcp'][0].HostPort='29699',
      command:x=>x.container.Config.Cmd=['unknown'],entrypoint:x=>x.container.Config.Entrypoint=['unknown'],
      mount:x=>x.container.Mounts[0].Source='/other',nested:x=>x.container.Mounts.push({Destination:'/var/lib/mysql/mysql'}),
      label:x=>x.container.Config.Labels['com.docker.compose.project']='other',duplicate:x=>x.names=name+'\nother'
    })) {
      const x=structuredClone(fixture),events=[],reads=[]
      if (modern) {
        Object.assign(x.record,{mode:'bind',lowerCaseTableNames:1,probe:{caseMode:'insensitive'}})
        x.container.Config.Labels['pw.mysql.policy']='bind-case-1'
        x.container.Config.Cmd=mysqlCommand(false,true)
      }
      mutate(x)
      const intercept=step=>{events.push(step);throw Error('intercepted')}
      const context={composePath,matchesSource,action,exclusive,mysqlCommand,basename,
        checkOwners:(data,owner,insensitive)=>checkOwners(data,owner,insensitive,args=>
          args[0]==='ps'?'f'.repeat(64)+' "mirror"':x.occupied?JSON.stringify(data):'local'),
        checkCase,policy,root:'/test',join,image,check,dataMount,localEngine:()=> 'linux/arm64',process:{platform:x.platform||'linux',argv:['node','file',action],env:{}},
        directory:()=>{},privateText:()=>Object.entries(x.vars).map(kv=>kv.join('=')).join('\n'),parseEnv,registration:()=>x.record,inspect:kind=>x[kind],
        console:{log:()=>{},error:()=>{}},save:()=>intercept('save'),docker:args=>{
          if(args[0]==='exec'){
            reads.push('exec')
            if(action==='status'){events.push('control');throw Error('intercepted')}
            return [x.uuid||x.record.uuid,x.vars.MYSQL_DATABASE,policy.managed,28800,x.actual||'1','1'].join('\t')
          }
          if(args[0]==='stop')intercept('control')
          if(args[0]==='container')return JSON.stringify([x.container])
          if(args[0]==='context')return 'unix://local'
          if(args[0]==='ps')return x.names||name
          if(args[0]==='run' && args.includes('none')){reads.push('probe');return ''}
          intercept(args.includes('config')?'config':'unexpected')
        }}
      assert.throws(()=>runInNewContext(code,context))
      if (x.allowed===false) assert.deepEqual(reads,[])
      assert.deepEqual(events,x.allowed?[['status','stop'].includes(action)?'control':'config']:[],action+' '+reason)
    }
  }
})

import {chmodSync,mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {exclusive as lock,checkOwners,identity,overlaps} from './bind.mjs'
import {registration} from './storage.mjs'

test('only new sites accept explicit storage, all local hosts default to bind',()=>{
  for(const host of ['linux','darwin','win32']) {
    assert.equal(storageMode([],host),'bind')
    for (const mode of ['bind','volume']) assert.equal(storageMode(['--storage',mode],host),mode)
  }
  for (const args of [['--storage'],['--storage','other'],['--storage','bind','extra']])
    assert.throws(()=>storageMode(args))
  assert.throws(()=>storageMode([],'other'))
  for (const [script,command] of [['dev','up'],['database-only','rebuild']]) {
    assert.throws(()=>execFileSync(process.execPath,[script+'.mjs',command,...(script==='dev'?['python-ts']:[]),
      '--storage','volume'],{cwd,stdio:'pipe'}),e=>e.status===2)
  }
})

for(const dev of [false,true]) for(const mode of ['bind','volume']) test((dev?'Dev':'database-only')+' '+mode+' model',()=>{
  const files=dev?['dev']:['database-only','database-only.bind']
  files.push(mode)
  if (mode==='bind') files.push('bind-case')
  const env={...process.env,COMPOSE_DISABLE_ENV_FILE:'1',MYSQL_DATABASE:project,MYSQL_ROOT_PASSWORD:'example',
    MYSQL_HOST_PORT:'29815',PW_MYSQL_DIR:resolve(cwd,'../../.local/ARCH-PW-010/r2/model').replaceAll('\\','/'),
    PW_MYSQL_COMMAND:mysqlCommand(dev,true).join(' ')}
  const model=JSON.parse(execFileSync('docker',['compose','-p',project,
    ...files.flatMap(f=>['-f','docker-compose.'+f+'.yml']),'config','--format','json'],{cwd,env,encoding:'utf8'}))
  const mysql=model.services.mysql
  if(dev) assert(!mysql.ports?.length && model.networks.default.internal)
  else assert.equal(mysql.ports[0].host_ip,'127.0.0.1')
  if(mode==='bind') {
    checkModel(model,project,env.PW_MYSQL_DIR,dev)
    mysql.command.pop()
    assert.throws(()=>checkModel(model,project,env.PW_MYSQL_DIR,dev))
  } else {
    assert.equal(model.volumes.mysql_data.external,true)
    assert.equal(model.volumes.mysql_data.name,project+'_mysql_data')
    assert(!mysql.command?.some(v=>v.includes('lower-case')))
  }
})

test('bind identity, case probe, link aliases, stale or concurrent locks and legacy state',()=>{
  const base=resolve(cwd,'../../.local/ARCH-PW-010/r2-qa2-fix')
  mkdirSync(base,{recursive:true})
  const parent=mkdtempSync(join(base,'test-')),site=join(parent,'dev'),data=join(site,'mysql'),alias=join(parent,'alias')
  const project='pw000000000001db',uuid='a'.repeat(36),id='b'.repeat(64)
  try {
    mkdirSync(data,{recursive:true,mode:0o700})
    symlinkSync(site,alias,'dir')
    const record={data,project,version:policy.managed,id:'sha256:'+id,platform:'linux/arm64',uuid,network:id}
    const save=o=>writeFileSync(join(site,'storage.json'),JSON.stringify(o),{mode:0o600})
    save(record)
    assert.equal(registration(site,project).mode,undefined)
    assert.throws(()=>registration(site,project+'x'))
    assert.throws(()=>lock(site,()=>lock(site,()=>assert.fail('second controller entered'))),/busy/)
    assert.equal(lock(site,()=>42),42)
    const fake=(source,owner=id)=>args=>{
      if(args[0]==='volume' && args.at(-1)==='volume-name') return 'local'
      assert.deepEqual(args,['ps','-a','--no-trunc','--format','{{.ID}} {{json .Mounts}}'])
      return owner+' '+JSON.stringify(source)
    }
    for (const source of [data,site,join(data,'nested'),join(alias,'mysql'),data.toUpperCase(),'truncated…','???']) {
      assert.throws(()=>checkOwners(data,null,true,fake(source)))
    }
    assert.throws(()=>checkOwners(data,null,true,args=>args[0]==='ps'?fake('mirror')(args):JSON.stringify(join(alias,'mysql'))),/overlapping/)
    checkOwners(data,id,true,fake(data))
    checkOwners(data,null,true,fake('volume-name,'+join(parent,'unrelated')))
    assert.equal(overlaps(data+'2',data,true),false)
    for (const caseMode of ['sensitive','insensitive']) {
      const probe={host:process.platform,caseMode,mysqlUid:process.getuid?.()||999}
      const current={...record,mode:'bind',probe,directoryId:identity(data),lowerCaseTableNames:1}
      save(current)
      if(process.platform!=='win32' && process.getuid()!==0) {
        assert.equal(registration(site,project).directoryId,current.directoryId)
        chmodSync(data,0o755)
        assert.throws(()=>registration(site,project))
        chmodSync(data,0o700)
      }
      for(const change of [{mode:undefined},{lowerCaseTableNames:0},{directoryId:'other'},{probe:undefined},
        {probe:{...probe,caseMode:'unknown'}},{data:join(alias,'mysql')}]) {
        save({...current,...change})
        assert.throws(()=>registration(site,project))
      }
      const fs=caseMode==='sensitive'?'0':'1'
      checkCase(current,uuid,'1',fs)
      for (const values of [[uuid,'0',fs],[uuid,'1',fs==='1'?'0':'1'],['f'.repeat(36),'1',fs]])
        assert.throws(()=>checkCase(current,...values))
    }
  } finally { rmSync(parent,{recursive:true,force:true}) }
})

test('new volumes reject missing, occupied, mislabeled or redirected targets before write, seal only on first registration',()=>{
  const shared=readFileSync(resolve(cwd,'storage.mjs'),'utf8')
  const code=shared.slice(shared.indexOf('function volumeOwner'),shared.indexOf('// 按已验证'))+
    shared.slice(shared.indexOf('function sealVolume')).replace('export ','')+'\nvalidateMount(site,project,node,uuid)'
  const project='pw010db',volume=project+'_mysql_data',net=project+'_default',token='a'.repeat(32),uuid='a'.repeat(36)
  const model={record:{project,mode:'volume',data:volume,token,id:'image',pending:true},
    volume:{Name:volume,Scope:'local',Driver:'local',Labels:{'pw.site':project,'pw.token':token}},
    owner:project+'-mysql',network:{Id:'original',Labels:{'com.docker.compose.project':project,'com.docker.compose.network':'default'}},
    node:{Id:'target',Name:'/'+project+'-mysql',Image:'image',State:{Running:true,Health:{Status:'healthy'}},
      Config:{Labels:{'com.docker.compose.project':project,'com.docker.compose.service':'mysql','pw.mysql.volume':volume}},
      Mounts:[{Destination:'/var/lib/mysql',RW:true,Type:'volume',Driver:'local',Name:volume}],
      HostConfig:{NetworkMode:net},NetworkSettings:{Networks:{[net]:{NetworkID:'original'}}}}}
  for(const [fault,change] of Object.entries({valid:()=>{},existing:x=>{x.record.uuid=uuid;delete x.record.pending},
    missing:x=>delete x.volume,other:x=>x.owner+='\nforeign',options:x=>x.volume.Options={device:'/other'},
    moved:x=>x.node.Mounts[0].Name='other',project:x=>x.volume.Labels['pw.site']='other',
    token:x=>x.volume.Labels['pw.token']='other',health:x=>x.node.State.Running=false})) {
    const x=structuredClone(model),events=[]
    change(x)
    const run=()=>runInNewContext(code,{check,join,project,site:'/test',node:x.node,uuid,
      registration:()=>x.record,inspect:kind=>x[kind],save:()=>events.push('save'),
      docker:args=>args[0]==='ps'?x.owner:events.push(args[0])})
    if (['valid','existing'].includes(fault)) run()
    else assert.throws(run)
    assert.deepEqual(events,fault==='valid'?['exec','save']:[],fault)
  }
})

// 内存中替换系统路径和引擎返回值，覆盖 Linux 原样路径和 Desktop 到宿主机的映射。
test('mounted local volume sources and platform-specific paths must exclude other writers',()=>{
  const code=readFileSync(resolve(cwd,'bind.mjs'),'utf8')
  const functions=code.slice(code.indexOf('function composePath'),code.indexOf('export function checkDirectory')).replaceAll('export ','')
  for (const [platform,path,data,prefixes] of [
    ['linux',posix,'/host_mnt/pw/mysql',['/host_mnt/pw/mysql']],
    ['linux',posix,'/run/desktop/mnt/host/pw/mysql',['/run/desktop/mnt/host/pw/mysql']],
    ['linux',posix,'/srv/a\\b/mysql',['/srv/a\\b/mysql']],
    ['darwin',posix,'/Users/pw/mysql',['/Users/pw/mysql','/host_mnt/Users/pw/mysql','/run/desktop/mnt/host/Users/pw/mysql']],
    ['win32',win32,'C:\\pw\\mysql',['C:\\pw\\mysql','C:/pw/mysql','/host_mnt/c/pw/mysql','/run/desktop/mnt/host/c/pw/mysql']]
  ]) {
    const verify=(mount,device,insensitive=false)=>{
      const calls=[]
      const run=args=>{
        calls.push(args[0])
        if (args[0]==='ps') return 'f'.repeat(64)+' '+JSON.stringify(mount)
        assert.deepEqual([...args.slice(0,3)],['volume','inspect','--format'])
        assert.equal(args[4],'syntheticqa_mirror')
        assert.match(args[3],/\.Driver "local".*\.Scope "local".*"type"\) "none".*"o"\) "bind" "rbind".*json \(index .Options "device"\)/)
        assert.doesNotMatch(args[3],/json .Options|Labels|Mountpoint/)
        if (device===undefined) throw Error('unrelated private path /SECRET')
        return device
      }
      runInNewContext(functions+'\ncheckOwners(data,null,insensitive,run)',{
        ...path,process:{platform},data,insensitive,run,check,realpathSync:{native:p=>p},statSync:p=>({dev:1n,ino:p})})
      return calls
    }
    const volume='syntheticqa_mirror'
    const denied=e=>e.message.startsWith('Unknown or overlapping') && !e.message.includes('SECRET')
    assert.deepEqual(verify(volume+','+volume,'local'),['ps','volume'])
    for (const device of [undefined,'','null','{}','"relative"','"SECRET"','bad:SECRET'])
      assert.throws(()=>verify(volume,device),denied)
    if (platform!=='linux') for (const root of ['/host_mnt','/run/desktop/mnt/host'])
      assert.throws(()=>verify(volume,JSON.stringify(root)),denied)
    for (const prefix of prefixes) {
      for(const source of [prefix,path.dirname(prefix),path.join(prefix,'nested')]) {
        assert.throws(()=>verify(source),denied)
        assert.throws(()=>verify(volume,JSON.stringify(source)),denied)
      }
      assert.throws(()=>verify(volume,JSON.stringify(prefix.toUpperCase()),true),denied)
      assert.deepEqual(verify(volume,JSON.stringify(prefix+'2')),['ps','volume'])
    }
  }
})

test('registered paths preserve POSIX characters and only map Desktop drives on the matching host',()=>{
  const path='/srv/pw\\test #一/runtime/platform-world/dev/mysql'
  for(const host of ['linux','darwin']) {
    assert.equal(composePath(path,host),path)
    assert(matchesSource(path,path,host))
    assert(!matchesSource(path.replace('\\','/'),path,host))
    assert(!matchesSource(path.toUpperCase(),path,host))
    for(const prefix of ['/host_mnt','/run/desktop/mnt/host']) {
      assert.equal(matchesSource(prefix+path,path,host),host==='darwin')
      assert(matchesSource(prefix+path,prefix+path,'linux'))
    }
  }
  const drive='C:\\pw\\mysql'
  assert.equal(composePath(drive,'win32'),'C:/pw/mysql')
  for(const source of [drive,'C:/pw/mysql','c:/pw/mysql','/c/pw/mysql','/host_mnt/c/pw/mysql','/run/desktop/mnt/host/C/pw/mysql'])
    assert(matchesSource(source,drive,'win32'))
  for(const source of ['D:/pw/mysql','/host_mnt/d/pw/mysql','/not-desktop/c/pw/mysql','/c/PW/mysql','/c/pw/mysql2'])
    assert(!matchesSource(source,drive,'win32'))
})

// 仅在 VM 内运行管理器与登记代码，文件、容器、Compose 和 SQL 全部合成。
test('ARCH-PW-012 offline database selection and guarded lifecycle',()=>{
  const shared=readFileSync(resolve(cwd,'storage.mjs'),'utf8')
  const script=readFileSync(resolve(cwd,'database-only.mjs'),'utf8')
  const code=(shared.slice(shared.indexOf('export function registration'),shared.indexOf('// 按已验证'))+
    shared.slice(shared.indexOf('const space='),shared.indexOf('export function checkBind'))+shared.slice(shared.indexOf('export function storage('))+'\n'+script.slice(script.indexOf('function loopback')))
    .replaceAll('export ','').replace('import.meta.dirname','"/test"')
  const root='/test',site=root+'/database-only',path=site+'/mysql'
  const project='pw'+'a'.repeat(12)+'db',name=project+'-mysql',net=project+'_default',volume=project+'_mysql_data'
  const id='sha256:'+'c'.repeat(64),network='b'.repeat(64),uuid='1'.repeat(36)
  const standard='aiis_ics_architecture',custom='plant_demo'
  function fixture(mode='bind') {
    const x={mode,log:[],events:[],sql:[],stops:[],writes:[],port:'3307'}
    const bind=mode==='bind',labels={'com.docker.compose.project':project,'com.docker.compose.service':'mysql',
      ...(bind?{'pw.mysql.path':path,'pw.mysql.policy':'bind-case-1'}:{'pw.mysql.volume':volume})}
    const ports={'3306/tcp':[{HostIp:'127.0.0.1',HostPort:x.port}]}
    const running={Running:true,Status:'running',Health:{Status:'healthy'}}
    const exited={Running:false,Status:'exited',ExitCode:0}
    const node=x.node={Name:'/'+name,Id:'first',Image:id,State:running,
      Config:{Image:image,Labels:labels,Cmd:bind?mysqlCommand(false,true):['mysqld'],Entrypoint:['entry']},
      NetworkSettings:{Networks:{[net]:{NetworkID:network}},Ports:ports},HostConfig:{NetworkMode:net,PortBindings:ports},
      Mounts:[{Destination:'/var/lib/mysql',Type:mode,RW:true,Source:path,Name:volume,Driver:'local'}]}
    const objects={container:node,image:{Id:id,Os:'linux',Architecture:'arm64',Config:{Cmd:['mysqld'],Entrypoint:['entry']}},
      network:{Id:network,Labels:{...labels,'com.docker.compose.network':'default'}},
      volume:{Name:volume,Scope:'local',Driver:'local',Labels:{'pw.site':project,'pw.token':'a'.repeat(32)}}}
    const docker=(args,options)=>{
      if(args[0]==='container'){
        x.exitCheck=[...args,options.timeout]
        return JSON.stringify([node])
      }
      if(args[0]==='ps')return x.created?name:''
      if(args[0]==='run'||args[0]==='volume')return ''
      if(args[0]==='compose'){
        if(args.includes('config')){
          x.events.push('model')
          const environment={MYSQL_DATABASE:x.model??options.env.MYSQL_DATABASE,MYSQL_ROOT_PASSWORD:options.env.MYSQL_ROOT_PASSWORD,
            TZ:'Asia/Shanghai',MYSQL_ROOT_HOST:'localhost'}
          x.env=Object.entries(environment).map(kv=>kv.join('='))
          return JSON.stringify({name:project,networks:{default:{name:net}},volumes:{mysql_data:{external:true,name:volume}},
            services:{mysql:{environment,container_name:name,image,networks:{default:{}},labels,
              command:bind?mysqlCommand(false,true):undefined,ports:[{target:3306,protocol:'tcp',host_ip:'127.0.0.1',published:x.port}],
              volumes:[{target:'/var/lib/mysql',type:mode,source:bind?path:'mysql_data',bind:{create_host_path:false}}]}}})
        }
        x.events.push('start')
        if(args.includes('--force-recreate')||x.drift)node.Id='second'
        if(!x.created||args.includes('--force-recreate'))node.Config.Env=x.env
        x.created=true
        node.State=running
        return ''
      }
      if(args[0]==='exec'){
        if(args[4].startsWith('cd '))return ''
        x.sql.push({args,timeout:options.timeout})
        if(x.afterQuery)node.Id='unexpected'
        if(x.stoppedDuringCheck)node.State=exited
        if(x.failure==='timeout')throw Error('SECRET')
        if(x.failure==='empty')return ''
        return [x.failure==='uuid'||(x.newConflict&&node.Id==='second')?'2'.repeat(36):uuid,
          x.failure==='name'?'SECRET':x.database,policy.managed,28800,1,1].join('\t')
      }
      if(args[0]==='stop'){
        x.stops.push({args:[...args],timeout:options.timeout})
        if(x.timeout)throw Error('SECRET')
        node.State=exited
        if(x.changedExit)node.Id='unexpected'
        return ''
      }
      throw Error('Unexpected command')
    }
    const out=(...values)=>x.log.push(values.join(' '))
    const save=(_,record)=>{x.record=JSON.stringify(record);x.writes.push(record)}
    const ctx={root,join,basename,check,parseEnv,policy,image,storageMode,mysqlCommand,checkModel,checkCase,composePath,matchesSource,
      exclusive,console:{log:out,error:out},docker,inspect:kind=>structuredClone(objects[kind]),hex:n=>'a'.repeat(n*2),
      prepareRoot:()=>{},directory:()=>{},checkOwners:()=>{},vacant:()=>{},freePorts:()=>{},checkDirectory:()=> 'identity',
      checkBind:()=>({caseMode:'insensitive'}),localEngine:()=>x.events.push('engine'),prepare:()=>({mysql:id}),
      realpathSync:{native:p=>p},lstatSync:p=>p===site?!x.file?undefined:{}:p.endsWith('/mysql')&&!bind?undefined:{dev:1,isDirectory:()=>true},
      privateText:p=>p.endsWith('json')?x.record:x.file,save,writeFileSync:(p,value)=>{
        if(p.endsWith('json'))save(p,JSON.parse(value))
        else {x.file=value;x.database=parseEnv(value).MYSQL_DATABASE}
      }}
    x.run=(...args)=>{
      const process={platform:'linux',argv:['node','file',...args],env:{MYSQL_DATABASE:'SECRET'}}
      runInNewContext(code,{...ctx,process})
      assert.doesNotMatch(x.log.filter(line=>!line.startsWith('Create only:')).join(' '),/SECRET|plant_demo|aiis_ics_architecture|a{64}/)
      return process.exitCode||0
    }
    x.dev=()=>runInNewContext(code.slice(0,code.indexOf('function loopback'))+
      "storage('/test/dev',project,true,null,'volume',id)",{...ctx,project,id})
    return x
  }
  const dev=fixture('volume')
  dev.dev()
  assert(!Object.hasOwn(dev.writes[0],'database'))
  const invalid=fixture()
  assert.equal(invalid.run(),0)
  assert.match(invalid.log[0],/--database NAME/)
  for(const args of [[],[''],['Bad'],['a\n'],['1a'],['a'.repeat(65)],['a-b'],[' a'],['ä'],['mysql'],['sys'],
    ['performance_schema'],['information_schema'],['a','--database','b'],['a','--other'],['a','--storage','bind','--storage','volume']])
    assert(invalid.run('create','--database',...args))
  for(const action of ['up','rebuild','status','stop'])assert(invalid.run(action,'--database',standard))
  assert.deepEqual(invalid.events,[])
  assert(!invalid.file)
  for(const mode of ['bind','volume']){
    const x=fixture(mode),database=mode==='bind'?standard:custom
    assert.equal(x.run('create',...(mode==='bind'?[]:['3307','--storage','volume','--database',custom])),0,x.log.join())
    assert.equal(x.database,database)
    assert.deepEqual(x.writes.map(r=>[r.database,r.pending,r.uuid]),[[database,true,undefined],[database,undefined,uuid]])
    assert(x.run('create'))
    assert.equal(x.writes.length,2)
    assert.equal(x.run('stop'),0)
    assert.equal(x.run('status'),0)
    assert.match(x.log.at(-2),/SQL not checked/)
    assert.equal(x.sql.length,2)
    assert.equal(x.run('up'),0)
    assert.equal(x.run('rebuild'),0)
    assert.deepEqual(x.sql.map(q=>q.args[1]),['first','first','first','first','second'])
    for(const {args,timeout} of x.sql){
      assert.equal(timeout,15000)
      assert.equal(args.at(-1),database)
      assert.match(args[4],/--protocol=socket.*--database "\$1".*@@server_uuid,DATABASE\(\)/)
      assert(!args[4].includes(database))
    }
    const state=JSON.parse(x.record)
    delete state.database
    x.record=JSON.stringify(state)
    assert.equal(x.run('status'),mode==='bind'?0:1)
    assert.equal(x.writes.length,2)
  }
  function created(){
    const x=fixture()
    assert.equal(x.run('create','--database',custom,'--storage','bind'),0)
    x.events=[];x.sql=[]
    return x
  }
  for(const change of [x=>x.record=x.record.replace(custom,'other'),x=>x.record=x.record.replace('{','{"database":"other",'),
    x=>x.file+='MYSQL_DATABASE='+custom+'\n',x=>x.node.Config.Env.push('MYSQL_DATABASE='+custom),
    x=>x.node.Config.Env[0]='MYSQL_DATABASE=other',x=>x.model='other',x=>x.failure='empty',x=>x.failure='name',x=>x.failure='timeout']){
    const x=created()
    change(x)
    assert(x.run('rebuild'))
    assert(!x.events.includes('start'))
    assert.equal(x.stops.length,0)
  }
  const interrupted=created()
  interrupted.stoppedDuringCheck=true
  assert(interrupted.run('status'))
  assert.doesNotMatch(interrupted.log.join(' '),/healthy/)
  const pending=fixture()
  pending.failure='name'
  assert(pending.run('create'))
  assert.equal(pending.writes.length,1)
  assert.equal(pending.stops.length,1)
  assert(pending.run('up')&&pending.run('rebuild'))
  assert.equal(pending.events.filter(e=>e==='start').length,1)
  for(const failure of ['name','timeout','uuid']){
    const x=created()
    x.failure=failure
    assert(x.run('stop'))
    assert.deepEqual(x.stops,failure==='uuid'?[]:[{args:['stop','--timeout','-1','first'],timeout:120000}])
  }
  for(const fault of ['timeout','changedExit','drift','afterQuery','normal']){
    const x=created()
    assert.equal(x.run('stop'),0)
    x.stops=[];x.exitCheck=null
    x[fault]=true
    x.failure='timeout'
    assert(x.run('up'))
    assert.equal(x.stops.length,['drift','afterQuery'].includes(fault)?0:1)
    if(x.stops.length)assert.deepEqual(x.exitCheck,['container','inspect','first',10000])
    if(x.stops.length)assert.match(x.log.at(-2),fault==='normal'?/confirmed$/:/unconfirmed/)
  }
  const x=created()
  x.newConflict=true
  assert(x.run('rebuild'))
  assert.equal(x.stops.length,0)
  assert.equal(x.sql.at(-1).args[1],'second')
})
