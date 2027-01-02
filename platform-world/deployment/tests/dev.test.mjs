// 只解析 Compose 模型，使用示例和假凭据，不连接数据库、不创建 Docker 资源。
import {projectOptions,siteProjects,prepareSite,unusedProject} from '../lib/project.mjs'
import {initialAdmin} from '../lib/bootstrap.mjs'
import {isDeepStrictEqual} from 'node:util'
import {isIPv4} from 'node:net'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const cwd=resolve(import.meta.dirname,'..')
const project='pwdevmodel'
for (const [pair,port] of [['python-typescript',8000],['csharp-javascript',18108]]) {
  test(pair+' uses only the private Dev MySQL and matching API',()=>{
    const front=pair.split('-')[1]
    const env={...process.env,COMPOSE_DISABLE_ENV_FILE:'1',MYSQL_DATABASE:'pwdevmodel',
      MYSQL_ROOT_PASSWORD:'example',DEV_SUPERVISOR:'[]',DEV_OPERATOR:'[]',PW_SOURCE:'official',
      DEV_WEB_FILE:resolve(cwd,'../frontend-'+front+'/.env.docker.dev.example'),
      DEV_APP_FILE:resolve(cwd,'python-typescript/app.env.example')}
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
import {policy,image,dataMount,storageMode} from '../lib/storage.mjs'

test('managed versions and external gates remain aligned',()=>{
  const source=path=>readFileSync(resolve(cwd,path),'utf8')
  for (const path of ['docker-compose.dev.yml','docker-compose.database-only.yml'])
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
import {actions,development,select,directories} from '../lib/component-env.mjs'
import {roleInputs,pythonActions,pythonApplication} from '../windows/permissions.mjs'
import {check} from '../windows/common.mjs'
import {stoppedDev} from '../lib/engine.mjs'
import {composePath,matchesSource,mysqlCommand,checkCase,checkModel} from '../lib/bind.mjs'
const components={actions,development,select,directories,roleInputs,componentInput:()=>({})}
const exclusive=(_,work)=>work()
const mountCases=[['linux','',true],['linux','/host_mnt',false],['linux','/run/desktop/mnt/host',false],
  ['darwin','/host_mnt',true],['darwin','/run/desktop/mnt/host',true],['darwin','/wrong',false]]

// 不提供真实写入或 Docker。模拟 Settings 返回值，实际 Settings 由 Python 合同测试覆盖。
for (const legacy of [true,false]) test((legacy?'legacy':'bind')+' Dev rejects invalid inputs before start or private writes',()=>{
  const source=readFileSync(resolve(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('const cwd='),source.indexOf('try { main()')).replace('import.meta.dirname','"/test/deployment"')+'\nmain()'
  const id='pw123456abcdef',project=legacy?id+'db':'aiis-ics-arch-dev-pw022-01',mysql=project+'-mysql',net=project+'_default'
  const uuid='12345678-1234-1234-1234-123456789abc',password='a'.repeat(64),subnet='10.1.0.0/24'
  const ca='-----BEGIN CERTIFICATE-----',labels={'com.docker.compose.project':project,
    'com.docker.compose.volume':'mysql_data','com.docker.compose.service':'mysql','pw.site':project}
  const files={'db.env':['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+password,'COMPOSE_PROJECT_NAME='+project].join('\n'),
    'csharp-keys.json':JSON.stringify({signing:Buffer.alloc(32,1).toString('base64'),binding:Buffer.alloc(32,2).toString('base64')}),
    'app.env':['API_V1_PREFIX=/api/v1','APP_NAME=test','APP_VERSION=1','DEBUG=False','TESTING=False','TZ=Asia/Shanghai','JWT_ALGORITHM=HS256',
      'ACCESS_TOKEN_EXPIRE_MINUTES=120','REFRESH_TOKEN_EXPIRE_DAYS=7','PRIMARY_DATABASE=mysql','DATABASE_TYPE=mysql',
      'MYSQL_HOST=mysql','MYSQL_USER=pwapp','MYSQL_PORT=3306','MYSQL_DATABASE='+id,'MYSQL_PASSWORD='+'b'.repeat(48),
      'JWT_SECRET_KEY='+password,'MYSQL_ENABLED=True',...(legacy?['API_PERMISSION_MODE=actions']:[]),'ADMIN_BOOTSTRAP_ENABLED=False'].join('\n'),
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
    files['compose.env']=['COMPOSE_PROJECT_NAME='+project,'PW_DB_NETWORK='+net,'PW_BACKEND_IMAGE='+id+'-backend:initial',
      'PW_PRIVATE_VOLUME='+id+'-profiles'].join('\n')
    original.container.Mounts[0]={Type:'bind',Destination:'/var/lib/mysql',Source:'/new/dev/mysql',RW:true}
    labels['pw.mysql.path']='/new/dev/mysql'
  }
  for (const [name,change] of Object.entries({
    valid:x=>x.files['.env.docker.dev']='API_PERMISSION_MODE=legacy',
    reboot:x=>Object.assign(x.container.State,{ExitCode:255,Running:false,OOMKilled:false,Error:''}),
    oom:x=>Object.assign(x.container.State,{ExitCode:255,OOMKilled:true,Error:''}),
    error:x=>Object.assign(x.container.State,{ExitCode:255,OOMKilled:false,Error:'failure'}),
    incomplete:x=>x.container.State.ExitCode=255,
    unknown:x=>x.container.State.ExitCode=137,
    mode:x=>x.files['.env.dev']='API_PERMISSION_MODE=legacy',
    ambiguous:x=>x.files['.env.dev']='SUPERVISOR_API_PERMISSIONS_JSON=["scheduling.write"]',
    link:x=>x.link=true,jwt:x=>x.files['app.env']=x.files['app.env'].replace('JWT_SECRET_KEY','missing'),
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
    const context={...components,buildOptions:()=>{},siteEngine:()=>{},isIPv4,siteProjects,pythonActions,pythonApplication,composePath,check,join,resolve,parseEnv,Buffer,mysqlCommand,exclusive,stoppedDev,registration:()=>({data:'/new/dev/mysql'}),storage:()=>{},localEngine:()=> 'linux/amd64',dataMount,validateMount:(_,__,node)=>check(node.Mounts[0].Source==='/new/dev/mysql','bind'),root:'/new',mysqlImage:image,buildSource:()=> 'cn',
      process:{platform:'linux',argv:['node','dev.mjs','up','python-ts'],env:{}},
      existsSync:path=>!path.endsWith('component-env.json') && (!legacy || !path.startsWith('/new')),lstatSync:path=>path.endsWith('/recovery.json') || !legacy && path.endsWith('/pw-dev')?undefined:{isFile:()=>true,nlink:1},
      directory:()=>check(!model.link,'link'),read:path=>model.files[path.split('/').pop()]||'',
      save:stop,copyFileSync:stop,inspect:kind=>model[kind],execFileSync:(_,args)=>{
        if(args[0]==='context')return 'default'
        if(args[0]==='ps')return model.owner
        if(args[0]==='volume')return ''
        if(args[0]==='image' && args[1]==='ls')return 'cached'
        if(args.includes('--settings'))return model.verdict||'ok'
        if(args[0]==='compose' && args.includes('config'))return JSON.stringify({
          name:project,networks:{default:{name:net}},volumes:{tls:{name:id+'-tls'}},
          services:{mysql:{container_name:mysql},backend:{image:project+'-python:dev',environment:{}},frontend:{image:project+'-typescript:dev'}}})
        if(args[0]==='run' && args.includes('--network') && args.includes('none'))return model.ca
        events.push(args[0]==='compose' && args.includes('start')?'start':'unexpected')
        throw Error('stop')
      }}
    assert.throws(()=>runInNewContext(code,context),undefined,name)
    assert.deepEqual(events,['valid','reboot'].includes(name)?['start']:[],name)
    if (name!=='valid') continue
    // 只改角色时保留原有监听，旧后端文件不参与日常 Python 授权。
    const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
    const apps=['backend','frontend'].map((service,i)=>({
      Name:'/'+project+'-'+service+'-1',
      Config:{Image:project+'-'+(i?'typescript':'python')+':dev',
        Labels:{...labels,'com.docker.compose.service':service}},
      HostConfig:{PortBindings:{[i?'5191/tcp':'8000/tcp']:[{HostIp:'127.0.0.2',HostPort:i?'15201':'18001'}]}}
    }))
    for (const [action,target,address] of [['switch','python-ts',''],['up','python-ts','127.0.0.1'],['rebuild','python-ts','192.0.2.5'],['switch','csharp-js','']]) {
      if (legacy && target==='csharp-js') continue
      let composed
      const overrides={...model.files,
        '.env.dev.example':readFileSync(join(cwd,'.env.dev.example'),'utf8'),
        '.env.dev':S+'=["plan.write"]\nMYSQL_PASSWORD=ignored\nDEV_BIND_IP='+address+
          (action==='up'?'':'\nADMIN_BOOTSTRAP_USERNAME=x\nADMIN_BOOTSTRAP_PASSWORD=invalid'),
        'app.env':model.files['app.env']+'\n'+O+'=["plan.read"]'}
      const sandbox={...context,process:{...context.process,argv:['node','dev.mjs',action,target]},
        componentInput:path=>path.includes('backend-python/') && address?{DEV_BIND_IP:address}:{},
        read:path=>{
          assert(!path.includes('backend-python/.env.docker.dev'))
          return path.includes('backend-csharp/')?S+'=[]':overrides[basename(path)]||''
        },
        inspect:(kind,key)=>apps.find(node=>node.Name==='/'+key)||model[kind],
        execFileSync:(cmd,args,options)=>{
          if (args[0]==='ps' && args.some(v=>v.startsWith('label='))) return [mysql,...apps.map(n=>n.Name.slice(1))].join('\n')
          if (args[0]==='compose' && args.includes('config')) {
            assert.deepEqual(Array.from(args.slice(0,3)),['compose','-p',project])
            composed=options.env
            throw Error('intercept')
          }
          return context.execFileSync(cmd,args,options)
        }}
      assert.throws(()=>runInNewContext(code,sandbox),/docker compose failed/)
      assert(!Object.keys(composed).some(key=>key.startsWith('ADMIN_BOOTSTRAP_')))
      assert(!Object.hasOwn(composed,S) && !Object.hasOwn(composed,O) && !Object.hasOwn(composed,'MYSQL_PASSWORD'))
      if (target==='python-ts') {
        assert.equal(composed.DEV_SUPERVISOR,'["plan.write"]')
        assert.equal(composed.DEV_OPERATOR,'["plan.read"]')
        assert.equal(composed.DEV_BIND_IP,address||'127.0.0.2')
        assert.equal(composed.DEV_FRONTEND_HOST_PORT,'15201')
        assert.equal(composed.DEV_BACKEND_HOST_PORT,'18001')
      } else {
        assert.equal(composed.DEV_BIND_IP,'0.0.0.0')
        assert.equal(composed.DEV_SUPERVISOR,'[]')
      }
    }
    if (!legacy) {
      // 用正式 validateMount 区分只读诊断与需要探针的操作。
      const shared=readFileSync(resolve(cwd,'lib/storage.mjs'),'utf8')
      const verify=shared.slice(shared.indexOf('export function validateMount')).replace('export ','')
      // 方德已登记命名卷重启，255 只允许尝试启动原 MySQL。模拟健康等待失败，不得继续。
      const reboot=structuredClone(original),volume=project+'_mysql_data'
      reboot.network.Labels['com.docker.compose.network']='default'
      const n=reboot.container
      n.State={Status:'exited',ExitCode:255,Running:false,OOMKilled:false,Error:''}
      n.Mounts[0]={Type:'volume',Driver:'local',Name:volume,Destination:'/var/lib/mysql',RW:true}
      delete n.Config.Labels['pw.mysql.path']
      n.Config.Labels['pw.mysql.volume']=volume
      const starts=[]
      const sandbox={...context,basename,inspect:kind=>reboot[kind],
        siteEngine:(_,create,allow)=>assert(!create && allow),
        registration:()=>({project,id:'digest',mode:'volume',data:volume,uuid,network:'internal'}),
        volumeOwner:(state,owner)=>assert(state.data===volume && owner===mysql),
        storage:(_,key,create,actual,mode)=>assert(key===project && !create && actual===uuid && mode==='volume'),
        execFileSync:(cmd,args,opts)=>{
          if (args[0]==='compose' && args.includes('config')) {
            const cfg=JSON.parse(context.execFileSync(cmd,args,opts))
            cfg.volumes.mysql_data={external:true,name:volume}
            Object.assign(cfg.services.mysql,{labels:{'pw.mysql.volume':volume},command:mysqlCommand(true,false),
              volumes:[{target:'/var/lib/mysql',source:'mysql_data',type:'volume'}]})
            return JSON.stringify(cfg)
          }
          if (args[0]==='compose') {
            starts.push(args.slice(-3).join(' '))
            throw Error('timeout')
          }
          return context.execFileSync(cmd,args,opts)
        }}
      delete sandbox.validateMount
      assert.throws(()=>runInNewContext(verify+'\n'+code,{...sandbox}),/docker compose failed/)
      assert.deepEqual(starts,['start --wait mysql'])
      n.Mounts[0].Name='another'
      assert.throws(()=>runInNewContext(verify+'\n'+code,{...sandbox}),/Unexpected MySQL mount/)
      assert.equal(starts.length,1)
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
            registration:()=>record,inspect:kind=>x[kind],checkOwners:()=>{},
            execFileSync:(_,args)=>args[0]==='ps'?mysql:trap(args[0]),
            control:()=>trap('control'),save:()=>trap('save'),copyFileSync:()=>trap('copy')}
          delete sandbox.validateMount
          const readOnly=action==='status'||action==='logs'
          assert.throws(()=>runInNewContext(verify+'\n'+code,sandbox),
            !ok?/Unexpected MySQL mount/:readOnly?/intercepted/:/docker run failed/)
          assert.deepEqual(calls,ok?[readOnly?'control':'run']:[],[platform,prefix,modern,action].join(' '))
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
          execFileSync:(cmd,args,opts)=>{
            if (action!=='stop') assert.equal(args[0],'ps')
            return context.execFileSync(cmd,args,opts)
          },
          control:(verb,nodes)=>events.push([verb,nodes.map(n=>n.Id).join()])}
        model.container.State={Status:'running',Running:true,Health:{Status:'unhealthy'}}
        if (fault==='none'||fault==='partial') {
          runInNewContext(code,sandbox)
          assert.deepEqual(events,[[action,'original']])
          if (!legacy && action==='stop' && fault==='none') {
            // 注销后的 Linux 入口仍保留登记。实际回调必须能走到原控制函数。
            events.length=0
            runInNewContext(code,{...sandbox,
              lstatSync:path=>path.endsWith('/recovery.json')?{isFile:()=>true}:sandbox.lstatSync(path),
              recovery:(verb,pair,args,work)=>work()})
            assert.deepEqual(events,[['stop','original']])
          }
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
  const shared=readFileSync(resolve(cwd,'lib/storage.mjs'),'utf8')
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
import {exclusive as lock,checkOwners,identity,overlaps} from '../lib/bind.mjs'
import {registration} from '../lib/storage.mjs'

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
  const base=resolve(cwd,'../../.local/ARCH-PW-034')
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
  const shared=readFileSync(resolve(cwd,'lib/storage.mjs'),'utf8')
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
  const code=readFileSync(resolve(cwd,'lib/bind.mjs'),'utf8')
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
        ...path,linuxDesktop:false,process:{platform},data,insensitive,run,check,realpathSync:{native:p=>p},statSync:p=>({dev:1n,ino:p})})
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
  const shared=readFileSync(resolve(cwd,'lib/storage.mjs'),'utf8')
  const script=readFileSync(resolve(cwd,'database-only.mjs'),'utf8')
  const code=(shared.slice(shared.indexOf('export function registration'),shared.indexOf('// 按已验证'))+
    shared.slice(shared.indexOf('const space='),shared.indexOf('export function checkBind'))+shared.slice(shared.indexOf('export function storage('))+'\n'+script.slice(script.indexOf('function loopback')))
    .replaceAll('export ','').replace('import.meta.dirname','"/test"')
  const root='/test',site=root+'/database-only',path=site+'/mysql'
  const id='sha256:'+'c'.repeat(64),network='b'.repeat(64),uuid='1'.repeat(36)
  const standard='aiis_ics_architecture',custom='plant_demo'
  function fixture(mode='bind') {
    const project='aiis-ics-arch-database-only-'+mode,name=project+'-mysql',net=project+'_default',volume=project+'_mysql_data'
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
        assert.equal(args[2],project)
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
      unusedProject:value=>assert.equal(value,project),prepareRoot:()=>{},directory:()=>{},checkOwners:()=>{},vacant:()=>{},
      freePorts:()=>check(!x.busy,'occupied'),checkDirectory:()=> 'identity',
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
  const busy=fixture()
  busy.busy=true
  assert(busy.run('create'))
  assert(!busy.file)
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
    assert.equal(parseEnv(x.file).COMPOSE_PROJECT_NAME,'aiis-ics-arch-database-only-'+mode)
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
  for(const mode of ['bind','volume']){
    const x=fixture(mode)
    assert.equal(x.run('create','--storage',mode),0)
    const wrong=mode==='bind'?'volume':'bind'
    x.file=x.file.replace('-only-'+mode,'-only-'+wrong)
    x.record=x.record.replaceAll('-only-'+mode,'-only-'+wrong)
    x.events=[]
    assert(x.run('up'))
    assert(!x.events.includes('start'))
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

test('Unified Dev rejects python-js before accessing the Docker engine',()=>{
  const source=readFileSync(resolve(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('const cwd='),source.indexOf('try { main()')).replace('import.meta.dirname','"/test/deployment"')
  for (const action of ['create','up','switch','rebuild']) {
    const process={argv:['node','dev.mjs',action,'python-js']}
    const messages=[]
    runInNewContext(code+'\nmain()',{resolve,join,root:'/test',process,console:{log:text=>messages.push(text)}})
    assert.equal(process.exitCode,2)
    assert.match(messages[0],/python-ts\|csharp-js/)
    assert.doesNotMatch(messages[0],/python-js/)
  }
})

for (const variant of ['ts','js']) test('Python templates and prepare separate database secrets from runtime settings: '+variant,()=>{
  const source=file=>readFileSync(resolve(cwd,file),'utf8')
  const root=resolve(cwd,'../../.local/ARCH-PW-034')
  mkdirSync(root,{recursive:true})
  const dir=mkdtempSync(join(root,'prepare-')),site=join(dir,'site')
  try {
    execFileSync(process.execPath,['init-db.mjs','prepare',variant,site],{cwd})
    const compose=parseEnv(source(join(site,'compose.env')))
    const front=variant==='ts'?'typescript':'javascript'
    assert.equal(compose.COMPOSE_FILE,'python-'+front+'/docker-compose.prod.yml|docker-compose.app-private.yml')
    assert.equal(compose.PW_ENV_FILE,composePath(join(site,'app.env')))
    const app=parseEnv(source(join(site,'app.env'))),db=parseEnv(source(join(site,'db.env')))
    assert.equal(Object.keys(parseEnv(source('../backend-python/.env.example'))).length,18)
    assert.equal(db.MYSQL_DATABASE,app.MYSQL_DATABASE)
    assert.match(db.MYSQL_ROOT_PASSWORD,/^[0-9a-f]{64}$/)
    assert.match(app.MYSQL_PASSWORD,/^[0-9a-f]{48}$/)
    assert.match(app.JWT_SECRET_KEY,/^[0-9a-f]{64}$/)
    assert(!('MYSQL_ROOT_PASSWORD' in app || 'JWT_SECRET_KEY' in db))
    assert.equal(Object.keys(app).length,22)
    assert.equal(app.BACKEND_WORKERS,'4')
    for (const key of ['SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON']) {
      assert.equal(app[key],'[]')
      assert(!Object.hasOwn(parseEnv(source('.env.dev.example')),key))
    }
    assert.equal(compose.PW_DB_NETWORK,db.COMPOSE_PROJECT_NAME+'_default')
    for (const text of [source(join(site,'app.env')),source('python-typescript/docker-compose.dev.yml'),
      source('python-typescript/app.env.example')])
      assert.doesNotMatch(text,/^\s*(API_PERMISSION_MODE|SCHEDULING_ADOPTED|OBSERVATION_ENABLED|PLC_FACTS_V2_ENABLED|PW_TARGET_JSON|OBSERVATION_SCOPES_JSON|\w+_PROFILE_FILE)[:=]/m)
    assert.match(source('docker-compose.database-only.yml'),/PW_DB_ENV_FILE:-\.\.\/backend-python\/\.env/)
    for (const kind of ['bind','private','prod']) {
      const overlay=source('docker-compose.database-only.'+kind+'.yml')
      assert.match(overlay,/env_file: !reset \[\]/)
      assert.doesNotMatch(overlay,/JWT_SECRET_KEY|backend-python/)
    }
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('Python Dev keeps the last applied role on partial updates across rebuilds and switches',()=>{
  const src=readFileSync(resolve(cwd,'dev.mjs'),'utf8')
  const persist=runInNewContext(src.slice(src.indexOf('function saveDevGrants('),src.indexOf('function validateSettings('))+'\nsaveDevGrants',{parseEnv,pythonApplication})
  const S='SUPERVISOR_API_PERMISSIONS_JSON',O='OPERATOR_API_PERMISSIONS_JSON'
  const raw="API_PERMISSION_MODE=actions\nOBSERVATION_ENABLED=false\nJWT_SECRET_KEY='unchanged'\nMYSQL_PASSWORD=unchanged\n"+S+"='[]'\n"+O+"='[]'\n"
  const applied=pythonActions({[S]:'["performance.write"]',[O]:'["performance.read"]'},parseEnv(raw))
  const active=persist(raw,applied)
  assert.equal(persist(active,pythonActions({},parseEnv(active))),active)
  const revoked=parseEnv(persist(active,pythonActions({[O]:'[]'},parseEnv(active))))
  assert.deepEqual({...revoked},{JWT_SECRET_KEY:'unchanged',MYSQL_PASSWORD:'unchanged',[S]:applied[S],[O]:'[]'})
})

test('Mac manual Prod keeps deployment parameters separate from private connection overrides',()=>{
  const example=name=>readFileSync(resolve(cwd,'python-typescript',name),'utf8')
  const mac=text=>parseEnv(text.split('# Mac Docker Desktop,')[1].replace(/^# (?=[A-Z_]+=)/gm,''))
  const deploy=example('.env.prod.example'),app=example('app.env.example')
  assert.deepEqual(mac(deploy),{
    COMPOSE_PROJECT_NAME:'aiis-ics-arch-prod',PW_BACKEND_IMAGE:'pw-mac-check-backend:build-001',
    PW_ENV_FILE:'/Users/example/pw-private/app.env',PW_LOG_DIR:'/Users/example/pw-private/logs',
    PW_DIST_DIR:'/Users/example/pw-source/platform-world/frontend-typescript/dist',
    PW_DB_NETWORK:'existing-db-network',PW_PRIVATE_VOLUME:'pw-mac-check-profiles',
    FRONTEND_BIND_IP:'127.0.0.1',FRONTEND_HOST_PORT:'18081'
  })
  assert(!Object.keys(parseEnv(deploy)).some(key=>/^(MYSQL_|JWT_)/.test(key)))
  assert.deepEqual(mac(app),{MYSQL_HOST:'host.docker.internal',MYSQL_PORT:'3307'})
  assert.equal(parseEnv(app).MYSQL_HOST,'mysql')
  assert.equal(parseEnv(app).MYSQL_PORT,'3306')
  assert.equal(parseEnv(deploy).COMPOSE_PROJECT_NAME,'aiis-ics-arch-prod')
  assert(!Object.hasOwn(parseEnv(deploy),'PW_DB_NETWORK'))
})

test('ARCH-PW-027 new Dev and single-site Prod names, invalid inputs and legacy pairs',()=>{
  const root=resolve(cwd,'../../.local/ARCH-PW-034')
  mkdirSync(root,{recursive:true})
  const base=mkdtempSync(join(root,'names-'))
  try {
    for (const [kind,args,expected] of [
      ['dev',[],'aiis-ics-arch-dev'],
      ['dev',['--round','01','--storage','volume','--task','ARCH-PW-022'],'aiis-ics-arch-dev-pw022-01'],
      ['prod',[],'aiis-ics-arch-prod'],
      ['prod',['--task','ARCH-PW-026'],'aiis-ics-arch-prod-pw026'],
      ['prod',['--task','ARCH-PW-999','--round','99'],'aiis-ics-arch-prod-pw999-99']
    ]) {
      const dev=kind==='dev',site=join(base,expected)
      const {project,storage}=projectOptions(kind,args)
      assert.equal(project,expected)
      if(dev) {
        assert.equal(storageMode(storage),args.length?'volume':'bind')
        prepareSite(site,'dev',project)
      } else execFileSync(process.execPath,['init-db.mjs','prepare',args.length?'js':'ts',site,...args],{cwd})
      const env=file=>parseEnv(readFileSync(join(site,file+'.env'),'utf8'))
      const db=env('db'),app=env('compose'),id=db.MYSQL_DATABASE
      assert.equal(app.COMPOSE_PROJECT_NAME,expected)
      assert.equal(db.COMPOSE_PROJECT_NAME,dev?expected:expected+'-db')
      assert.equal(app.PW_DB_NETWORK,db.COMPOSE_PROJECT_NAME+'_default')
      assert.equal(env('app').MYSQL_DATABASE,id)
      assert.equal(app.PW_BACKEND_IMAGE,id+'-backend:initial')
      siteProjects(id,db.COMPOSE_PROJECT_NAME,app.COMPOSE_PROJECT_NAME,dev)
      siteProjects(id,id+'db',id+'app',dev)
      assert.throws(()=>siteProjects(id,id+'db',expected,dev))
      assert.throws(()=>siteProjects(id,db.COMPOSE_PROJECT_NAME,expected,!dev))
    }
    const task=['--task','ARCH-PW-001']
    for(const args of [['--task'],['--task','ARCH-PW-000'],['--task','pw022'],['--task','ARCH-PW-1000'],['--round','01'],
      [...task,...task],[...task,'--round','0'],[...task,'--round','00'],[...task,'--round','01','--round','02'],['--bad','x']])
      assert.throws(()=>projectOptions('dev',args))
    const site=join(base,'invalid')
    assert.throws(()=>execFileSync(process.execPath,['init-db.mjs','prepare','ts',site,'--storage','volume'],{cwd,stdio:'pipe'}))
    assert.throws(()=>readFileSync(site),{code:'ENOENT'})
  } finally {rmSync(base,{recursive:true,force:true})}
})

test('ARCH-PW-027 reject stopped projects, orphan names, inaccessible inventory and image conflicts',()=>{
  const project='aiis-ics-arch-dev',id='pw123456abcdef'
  for(const conflict of ['ps','network','volume','unavailable',project+'_default',project+'_mysql_data',
    project+'-mysql',project+'_cs_logs',project+'_backend_logs',project+'-csharp:dev',project+'-typescript:dev',id+'-backend:initial']) {
    assert.throws(()=>unusedProject(project,id,args=>{
      if(conflict==='unavailable') throw Error('unavailable')
      if(args[0]==='ps') assert(args.includes('-aq'))
      return args.includes(conflict)?'occupied':''
    },(_,key)=>check(key!==conflict,'occupied')),/occupied|unavailable/)
  }
})

test('ARCH-PW-027 Dev create passes the chosen name to both pairs before any build or site write',()=>{
  const source=readFileSync(join(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('const cwd='),source.indexOf('try { main()')).replace('import.meta.dirname','"/test/deployment"')+'\nmain()'
  for(const pair of ['python-ts','csharp-js']) {
    const events=[]
    const context={...components,buildOptions:()=>{},buildSource:()=>"cn",isIPv4,check,parseEnv,resolve,join,projectOptions,storageMode,exclusive,pythonActions,composePath,root:'/test',
      process:{argv:['node','dev.mjs','create',pair,'--storage','volume','--task','ARCH-PW-078','--round','02']},
      localEngine:()=>{},prepareRoot:()=>{},lstatSync:()=>undefined,existsSync:()=>false,read:()=>'',
      freePorts:()=>{},randomBytes:()=>Buffer.alloc(6),unusedProject:(project,id)=>events.push(['check',project,id]),
      prepare:target=>events.push(['build',target]),prepareSite:(site,kind,project,id)=>{
        events.push(['write',site,kind,project,id])
        throw Error('intercept')
      }}
    assert.throws(()=>runInNewContext(code,{...context}),/intercept/)
    const project='aiis-ics-arch-dev-pw078-02',id='pw000000000000'
    assert.deepEqual(events,[['check',project,id],['build',pair],['write','/test/dev','dev',project,id]])
    events.length=0
    context.unusedProject=()=>{throw Error('occupied')}
    assert.throws(()=>runInNewContext(code,{...context}),/occupied/)
    assert.deepEqual(events,[])
    context.process.argv.push('--task','ARCH-PW-001')
    context.localEngine=()=>events.push('engine')
    assert.throws(()=>runInNewContext(code,{...context}),/duplicate/)
    assert.deepEqual(events,[])
  }
})

test('ARCH-PW-028 create probes the published IPv4 and ports for both pairs',()=>{
  const source=readFileSync(join(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('const cwd='),source.indexOf('try { main()')).replace('import.meta.dirname','"/test/deployment"')+'\nmain()'
  const example=readFileSync(join(cwd,'.env.dev.example'),'utf8')
  assert.equal(parseEnv(example).DEV_BIND_IP,'0.0.0.0')
  const id='pw000000000000',project='aiis-ics-arch-dev'
  for (const [pair,dir,keys,ports] of [
    ['python-ts','python-typescript',['DEV_BACKEND_HOST_PORT','DEV_FRONTEND_HOST_PORT'],['8000','5191']],
    ['csharp-js','csharp-javascript',['DEV_CSHARP_HOST_PORT','DEV_JS_HOST_PORT'],['18108','5190']]
  ]) {
    const yaml=readFileSync(join(cwd,dir,'docker-compose.dev.yml'),'utf8')
    keys.forEach((key,i)=>assert(yaml.includes('${DEV_BIND_IP:-0.0.0.0}:${'+key+':-'+ports[i]+'}:'+ports[i])))
    for (const ip of [undefined,null,'','127.0.0.1','192.0.2.5','999.1.1.1']) {
      const custom=ip==='192.0.2.5'
      const files={
        'app.env':'','.env.dev.example':example,'.env.dev':ip==null?'# omitted':'DEV_BIND_IP='+ip+
          (custom?'\n'+keys[0]+'=18002\n'+keys[1]+'=15200':''),
        'db.env':'MYSQL_DATABASE='+id+'\nCOMPOSE_PROJECT_NAME='+project,
        'compose.env':'COMPOSE_PROJECT_NAME='+project+'\nPW_DB_NETWORK='+project+'_default\nPW_BACKEND_IMAGE='+id+'-backend:initial\nPW_PRIVATE_VOLUME='+id+'-profiles',
        'csharp-keys.json':JSON.stringify({signing:Buffer.alloc(32).toString('base64'),binding:Buffer.alloc(32,1).toString('base64')})
      }
      let probe,env
      const context={...components,buildOptions:()=>{},Buffer,isIPv4,check,parseEnv,resolve,join,initialAdmin,projectOptions,siteProjects,storageMode,exclusive,pythonActions,composePath,root:'/test',
        process:{argv:['node','dev.mjs','create',pair,'--storage','volume'],env:{DEV_BIND_IP:'203.0.113.1'}},
        localEngine:()=>{},prepareRoot:()=>{},lstatSync:path=>basename(path) in files?{isFile:()=>true,nlink:1}:undefined,
        existsSync:path=>basename(path)==='.env.dev' && ip!==undefined,read:path=>files[basename(path)]||'',
        freePorts:(host,list)=>probe=[host,...list],randomBytes:n=>Buffer.alloc(n),unusedProject:()=>{},
        prepare:()=>{},prepareSite:()=>{},siteEngine:()=>{},save:()=>{},buildSource:()=>'cn',
        execFileSync:(_,args,opts)=>{if(args.includes('config')) env=opts.env; throw Error('intercept')}}
      if (ip && !isIPv4(ip)) {
        assert.throws(()=>runInNewContext(code,context),/Invalid DEV_BIND_IP/)
        assert.equal(probe,undefined)
        continue
      }
      assert.throws(()=>runInNewContext(code,context),/docker compose failed/)
      assert.deepEqual(probe,[ip||'0.0.0.0',...custom?['18002','15200']:ports])
      assert.deepEqual([env.DEV_BIND_IP,...keys.map((key,i)=>env[key]||ports[i])],probe)
    }
  }
})

test('Dev up reconciles only the active pair without removing it first',()=>{
  const source=readFileSync(resolve(cwd,'dev.mjs'),'utf8')
  const code=source.slice(source.indexOf('  const apps=applications('),source.indexOf('  if (!cs) {',source.indexOf('  const apps=applications(')))
  const run=(options={},fail=false)=>{
    const calls=[]
    const context={action:'up',active:'python-ts',target:'python-ts',cs:false,
      applications:()=>[{},{}],project:'dev',query:null,isDeepStrictEqual,
      dc:(...args)=>{calls.push(args);if(fail || args[0]==='rm') throw Error('stop')},...options}
    try { runInNewContext(code,context) } catch (e) { if (e.message!=='stop') throw e }
    return calls
  }
  const up=[['up','-d','--wait','--no-build','--no-deps','backend','frontend']]
  assert.deepEqual(run(),up)
  assert.deepEqual(run({},true),up)
  const cs={cs:true,active:'csharp-js',target:'csharp-js',priorDoc:{Auth:{}},doc:{Auth:{}}}
  assert.deepEqual(run(cs),up)
  for (const change of [{action:'rebuild'},{action:'switch'},{active:'csharp-js'},
      {applications:()=>[{}]},{...cs,doc:{Auth:{changed:true}}}]) {
    assert.deepEqual(run(change),[['rm','-sf','frontend','backend']])
  }
})

test('ARCH-PW-037 Dev uses one bootstrap file and separates pair snapshots at Compose dispatch',()=>{
  const source=readFileSync(join(cwd,'dev.mjs'),'utf8')
  const admin=source.slice(source.indexOf('  let admin\n'),source.indexOf('  if (options?.reuse)'))
  const load=source.slice(source.indexOf('  const target=resume?'),source.indexOf('  if (create) {',source.indexOf('  const target=resume?')))
  const dispatch=source.slice(source.indexOf("  check(pairs.includes(target)"),source.indexOf('  const model=JSON.parse'))
  const helpers=source.slice(source.indexOf('function bindings('),source.indexOf('function saveDevGrants('))
  const records={},db='pw123456789abc',api=actions[0],page='VITE_SUPERVISOR_PAGE_ACCESS_JSON'
  const files={}
  for (const [pair,cs,create] of [['python-ts',false,true],['csharp-js',true,false],['python-ts',false,false]]) {
    const {front,back}=directories('/pw/deployment',cs)
    const backend=join(back,'.env.dev')
    const frontend=join(front,'.env.dev')
    files[backend]=cs?{DEV_CSHARP_HOST_PORT:'19108',ACQUISITION_ADOPTED:'true'}:create?
      {DEV_BACKEND_HOST_PORT:'18000',DEV_BIND_IP:'127.0.0.1',[api]:'[]'}:{}
    files[frontend]=cs?{DEV_JS_HOST_PORT:'5290'}:create?
      {DEV_FRONTEND_HOST_PORT:'5291',VITE_SYSTEM_SUBTITLE_EN_US:'',[page]:'[]',VITE_SECRET:'marker'}:{}
    files[join(front,'.env.docker.dev')]={[page]:'["plan.list"]',VITE_SYSTEM_SUBTITLE_EN_US:'legacy'}
    const devSource='ADMIN_BOOTSTRAP_PASSWORD=legacy-secret\nDEV_BACKEND_HOST_PORT=18888\n'+api+'=["plan.read"]'
    const ctx={...components,records,check,isIPv4,join,resolve,initialAdmin,parseEnv,devSource,pair,create,
      cwd:'/pw/deployment',options:{},existsSync:()=>true,lstatSync:()=>({}),read:p=>p===backend?'ADMIN_BOOTSTRAP_USERNAME=localAdmin':'',
      start:true,resume:null,componentInput:p=>files[p]??{},pairs:[pair],state:()=>'',current:{},priorDoc:null,
      env:{MYSQL_DATABASE:db},compose:[],console:{warn(){}}}
    const selected=runInNewContext(admin+'\nadmin',ctx)
    assert.equal(selected.username,'localAdmin')
    assert.equal(selected.password,'')
    runInNewContext(helpers+load+'\nlet opts; Object.assign(snapshot,records[target]);\n'+dispatch+'\nresult=opts',ctx)
    assert.equal(ctx.env.MYSQL_DATABASE,db)
    assert.equal(ctx.env.DEV_SUPERVISOR,'[]')
    assert.equal(ctx.env[cs?'DEV_JS_HOST_PORT':'DEV_FRONTEND_HOST_PORT'],cs?'5290':'5291')
    assert.equal(ctx.env[cs?'DEV_CSHARP_HOST_PORT':'DEV_BACKEND_HOST_PORT'],cs?'19108':'18000')
    assert.equal(ctx.env.DEV_BIND_IP,cs?'0.0.0.0':'127.0.0.1')
    assert.equal(ctx.env['DEV_'+page],cs?'["plan.list"]':'[]')
    assert.equal(ctx.env.DEV_VITE_SYSTEM_SUBTITLE_EN_US,cs?'legacy':'')
    if (cs) assert.equal(ctx.result.ACQUISITION_ADOPTED,'true')
    assert(!/marker|ADMIN_BOOTSTRAP|legacy-secret/.test(JSON.stringify([records,ctx.env])))
    const yaml=readFileSync(join(cwd,ctx.compose.at(-1)),'utf8')
    for (const key of development) assert(yaml.includes(key+': "${DEV_'+key+'-}"'))
  }
})
