// 在私有临时树运行恢复模块，所有子进程由内存 CLI 接管，禁止真实 Docker、网络和 XDG。
import {pathToFileURL} from 'node:url'
import {test} from 'node:test'
import {pythonApplication} from '../windows/permissions.mjs'
import assert from 'node:assert/strict'
import cp from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import {syncBuiltinESMExports} from 'node:module'
import {dirname,join,resolve} from 'node:path'
import {mysqlCommand} from '../lib/bind.mjs'
import {save,json,read,digest} from '../windows/common.mjs'
import {prepareSite} from '../lib/project.mjs'
import {image,policy} from '../lib/storage.mjs'

const project='aiis-ics-arch-dev',id='pw123456789abc',uuid='12345678-1234-1234-1234-123456789012'
const net=project+'_default',web=project+'_web',data=project+'_mysql_data',tls=id+'-tls',logs=project+'_backend_logs'
const hash=n=>String(n).repeat(64),sha=n=>'sha256:'+hash(n)
const subnet='172.18.0.0/16',platform='linux/amd64',ca='-----BEGIN CERTIFICATE-----'
const label='com.docker.compose.',context='desktop-linux'
const healthy=()=>({Status:'running',Running:true,Health:{Status:'healthy'}})
const stopped=(ExitCode=255)=>({Status:'exited',Running:false,ExitCode,OOMKilled:false,Error:''})
const asVolume=(Name,Destination,RW)=>({Name,Type:'volume',Driver:'local',Destination,RW})
const checks=[
  ['CMD-SHELL','MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysqladmin ping -h127.0.0.1 -uroot --silent >/dev/null'],
  ['CMD','python','-c',"import httpx; httpx.get('http://127.0.0.1:8000/health', timeout=3).raise_for_status()"],
  ['CMD-SHELL','wget --quiet --tries=1 --spider http://127.0.0.1:5191/ || exit 1']
]

test('Linux Desktop recovery and offline commands in isolated working tree',async t=>{
  const source=resolve(import.meta.dirname,'..'),base=resolve(source,'../../.local/ARCH-PW-037')
  fs.mkdirSync(base,{recursive:true})
  const home=fs.mkdtempSync(join(base,'site with space %q-')),cwd=join(home,'platform-world/deployment')
  const site=join(home,'runtime/platform-world/dev'),file=name=>join(site,name),socket=join(home,'.docker/desktop/docker.sock')
  const env=process.env,host=process.platform,output=[],calls=[]
  t.after(()=>{
    process.env=env
    Object.defineProperty(process,'platform',{value:host})
    t.mock.restoreAll()
    syncBuiltinESMExports()
    fs.rmSync(home,{recursive:true,force:true})
  })
  process.env={HOME:home,XDG_CONFIG_HOME:join(home,'xdg'),PATH:home}
  Object.defineProperty(process,'platform',{value:'linux'})
  t.mock.method(console,'log',(...args)=>output.push(args.join(' ')))
  const touch=path=>{fs.mkdirSync(dirname(path),{recursive:true,mode:0o700});save(path,'')}
  for (const path of ['lib','mysql-policy.json','windows/common.mjs','windows/permissions.mjs','dev.mjs',
    'docker-compose.dev.yml','docker-compose.volume.yml','python-typescript/docker-compose.dev.yml',
    'csharp-javascript/docker-compose.dev.yml','windows/endpoints.mjs','windows/csharp.mjs','python-typescript/validate_settings.py']) fs.cpSync(join(source,path),join(cwd,path),{recursive:true})
  touch(join(cwd,'.env.dev.example'))
  touch(join(cwd,'../frontend-typescript/.env.docker.dev.example'))
  touch(join(home,'docker'))
  fs.chmodSync(join(home,'docker'),0o700)
  fs.mkdirSync(dirname(site),{recursive:true,mode:0o700})
  prepareSite(site,'dev',project,id)
  const endpoint='unix://'+socket,original={context,endpoint,platform,id:'old'}
  const storage={project,mode:'volume',version:policy.managed,platform,data,id:sha(1),network:hash(8),uuid,token:'a'.repeat(32)}
  for (const [key,value] of Object.entries({'engine.json':original,'storage.json':storage,'ca.pem':ca,ready:uuid,pair:'python-ts',
    'identity.txt':[id,uuid,subnet,sha(4)].join(' '),'csharp-keys.json':{signing:Buffer.alloc(32,1).toString('base64'),
      binding:Buffer.alloc(32,2).toString('base64')}})) save(file(key),value)
  const password=read(file('db.env')).match(/MYSQL_ROOT_PASSWORD=(\w+)/)[1]
  const bind=(dir,paths)=>paths.split(' ').map(path=>{
    const Source=path==='.env'?file('app.env'):join(cwd,'..',dir,path)
    if (!path.includes('.')) fs.mkdirSync(Source,{recursive:true})
    else if (path!=='.env') touch(Source)
    return {Type:'bind',Source,Destination:'/app/'+path,RW:false}
  })
  touch(join(cwd,'../frontend-typescript/.env.docker.dev'))
  const volumes={
    [data]:{'pw.site':project,'pw.token':storage.token},[tls]:{'pw.site':project},
    [logs]:{[label+'project']:project,[label+'volume']:'backend_logs'}
  }
  const networks={[net]:hash(8),[web]:hash(9)}
  const chain=['docker-compose.dev.yml','docker-compose.volume.yml','python-typescript/docker-compose.dev.yml']
  function make(service,i) {
    const Name='/'+project+'-'+service+(i?'-1':''),port=i===1?'8000':'5191'
    const Env=[
      ['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+password,'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai'],
      ['DEBUG=True','BACKEND_HOST=0.0.0.0','BACKEND_PORT=8000','MYSQL_HOST=mysql','MYSQL_PORT=3306',
        'SUPERVISOR_API_PERMISSIONS_JSON=[]','OPERATOR_API_PERMISSIONS_JSON=[]'],
      ['VITE_PROXY_TARGET=http://backend:8000','VITE_API_BASE_URL=/api/v1','VITE_APP_PORT=5191']
    ][i]
    const Cmd=[mysqlCommand(true,false),['uv','run','--no-sync','python','run.py'],
      ['pnpm','run','dev','--host','0.0.0.0','--port','5191','--strictPort']][i]
    const links=[net,web].filter((_,j)=>i===1||i===2*j)
    return {Id:hash(i+1),Image:sha(i+1),Name,Config:{Env,Cmd,Healthcheck:{Test:checks[i]},
      Image:[image,project+'-python:dev',project+'-typescript:dev'][i],
      Labels:{[label+'project']:project,[label+'project.working_dir']:cwd,
        [label+'project.config_files']:chain.map(k=>join(cwd,k)).join(','),[label+'service']:service,...(!i?{'pw.mysql.volume':data}:{})}},
      State:healthy(),HostConfig:{RestartPolicy:{Name:'no'},NetworkMode:links[0],
        PortBindings:i?{[port+'/tcp']:[{HostIp:'0.0.0.0',HostPort:port}]}:{}},
      NetworkSettings:{Networks:Object.fromEntries(links.map(k=>[k,{NetworkID:networks[k],Aliases:[service]}]))},
      Mounts:!i?[asVolume(data,'/var/lib/mysql',true),asVolume(tls,'/run/mysql-tls',false)]:
        i===1?[...bind('backend-python','app common config core database projection scripts main.py run.py settings.py .env'),
          asVolume(logs,'/app/logs',true)]:bind('frontend-typescript','src public scripts index.html tsconfig.json vite.config.ts')}
  }
  let nodes=['mysql','backend','frontend'].map(make),engine='old',fault='',desktop=true,boot=0
  for (const n of nodes) n.NetworkSettings.Ports=structuredClone(n.HostConfig.PortBindings)
  const diagnostics=[],unexpected=[]
  t.mock.method(os,'userInfo',()=>({homedir:home}))
  t.mock.method(console,'error',(...args)=>diagnostics.push(args.join(' ')))
  const mock=args=>{
    if (args[0]==='context') return args[1]==='show'?context:endpoint
    if (args[0]==='--context') {
      assert.equal(args[1],context)
      args=args.slice(2)
    }
    const [op,sub,name]=args
    const row=obj=>JSON.stringify([obj])
    if (op==='info' && desktop) return JSON.stringify({OSType:'linux',Architecture:'amd64',OperatingSystem:'Docker Desktop',ID:engine})
    if (op==='container') return row(nodes.find(n=>n.Name==='/'+name))
    if (op==='network') return row({Id:networks[name],Internal:true,IPAM:{Config:[{Subnet:subnet}]},Containers:{},
      Labels:{[label+'network']:'default',[label+'project']:project}})
    if (op==='image' && sub==='ls') return 'cached'
    if (op==='image') return row({Id:sha(1),Os:'linux',Architecture:'amd64',Config:{}})
    if (op==='volume' && sub==='ls') return ''
    if (op==='volume') return row({Name:name,Scope:'local',Driver:'local',Labels:volumes[name]})
    if (op==='ps') return args.some(x=>x.startsWith('volume='))?nodes[0].Name.slice(1):nodes.map(n=>n.Name.slice(1)).join('\n')
    if (op==='run') {
      assert(args.includes('--pull=never') && args.includes('--rm') && args.includes('none'))
      if (args.includes('--settings')) return fault==='settings'?'invalid':'ok'
      if (args.some(x=>x.includes('target=/tls'))) return fault==='tls'?'bad':ca
      if (fault==='volume') throw Error('bad volume')
      assert(args.includes(uuid))
      return ''
    }
    if (op==='exec') return (fault==='uuid'?'wrong':uuid)+'\t'+policy.managed+'\t0\tOFF'
    if (op==='stop') {
      nodes.find(n=>n.Id===args.at(-1)).State=stopped(0)
      return ''
    }
    if (op==='compose') {
      if (name==='--help') return '--wait --no-recreate --no-build --format --pull'
      if (args.includes('config')) return JSON.stringify({name:project,networks:{default:{name:net}},
        volumes:{tls:{name:tls},mysql_data:{external:true,name:data}},services:{
          mysql:{container_name:project+'-mysql',command:mysqlCommand(true,false),labels:{'pw.mysql.volume':data},
            volumes:[{target:'/var/lib/mysql',type:'volume',source:'mysql_data'}]},
          backend:{image:project+'-python:dev',environment:{}},frontend:{image:project+'-typescript:dev'}}})
      if (args.includes('ps')) return ''
      if (args.includes('start')) {
        const role=args.at(-1)
        assert(args.includes('--wait'))
        calls.push(role)
        if (fault===role) throw Error('timeout')
        nodes.find(n=>n.Config.Labels[label+'service']===role).State=healthy()
        return ''
      }
      if (args.includes('up') && args.includes('--no-build') && args.includes('--no-deps')) {
        calls.push('up')
        if (fault==='update') throw Error('interrupted')
        nodes[2].Id=hash(6)
        nodes.slice(1).forEach(n=>n.State=healthy())
        return ''
      }
    }
    unexpected.push(args.slice(0,2))
    throw Error('unexpected command')
  }
  t.mock.method(cp,'spawnSync',(cmd,args)=>{
    if (cmd==='/usr/bin/systemctl') {
      assert.deepEqual(args,['--user','start','--no-block','docker-desktop.service'])
      boot++
      desktop=fault!=='timeout'
      return {status:0}
    }
    assert(['docker',join(home,'docker')].includes(cmd))
    if (!desktop && args[0]!=='context') return {status:1,stderr:'offline',stdout:''}
    return {status:0,stdout:mock(args)}
  })
  t.mock.method(cp,'execFileSync',(cmd,args)=>{
    assert.equal(cmd,'docker')
    return mock(args)
  })
  syncBuiltinESMExports()
  let round=0
  const cli=async(expected,...args)=>{
    const argv=process.argv,code=process.exitCode
    try {
      process.argv=[process.execPath,join(cwd,'dev.mjs'),...args]
      process.exitCode=0
      await import(pathToFileURL(join(cwd,'dev.mjs'))+'?r='+ ++round)
      assert.equal(process.exitCode,expected,args.join(' ')+' '+diagnostics.at(-1))
      assert.deepEqual(unexpected,[])
    } finally {process.argv=argv;process.exitCode=code}
  }
  const reg=()=>json(file('recovery.json')).data
  const login=(exit=0)=>cli(exit,'recovery','login',reg().paths.key)
  const up=(exit=0)=>cli(exit,'up','python-ts')
  const enable=()=>cli(0,'recovery','enable','--auto-start')
  fs.unlinkSync(file('csharp-keys.json'))
  await enable()
  const entry=reg().paths.entry
  assert(fs.existsSync(entry))
  assert.deepEqual(calls,[])
  // 方德实机形态：退出 255 后容器仍报告旧端点和地址，网络的活动成员为空。
  for (const n of nodes) {
    n.State=stopped()
    for (const link of Object.values(n.NetworkSettings.Networks))
      Object.assign(link,{EndpointID:hash(7),IPAddress:'172.18.0.2'})
  }
  engine='changed'
  desktop=false
  process.env.PATH=''
  await login()
  assert.equal(boot,1)
  assert.deepEqual(calls.splice(0),['mysql','backend','frontend'])
  assert.equal(reg().autoBlocked,false)
  await cli(0,'stop')
  await login()
  assert.equal(reg().run,false)
  assert.deepEqual(calls,[])
  fs.rmSync(join(cwd,'../frontend-typescript/.env.docker.dev'),{force:true})
  await cli(0,'recover','python-ts')
  assert.deepEqual(calls.splice(0),['mysql','backend','frontend'])
  // 旧版中断登记不需要手改。失败可直接重试，不按应用指纹或容器 ID 锁死。
  const old={...reg(),version:1,updating:true,ids:[{id:'old'}]}
  save(file('recovery.json'),{data:old,checksum:digest(old)})
  await login()
  assert.deepEqual(calls,[])
  fault='update'
  await up(1)
  await login()
  assert.deepEqual(calls.splice(0),['mysql','up'])
  fault=''
  await up()
  assert.deepEqual(calls.splice(0),['mysql','up'])
  assert.equal(reg().updating,false)
  assert.equal(reg().mode,'auto')
  assert.equal(nodes[2].Id,hash(6))
  await login()
  assert.deepEqual(calls.splice(0),['mysql','backend','frontend'])
  for (fault of ['uuid','tls','volume','settings','backend']) {
    await cli(1,'recover','python-ts')
    assert(!calls.includes('frontend'),fault)
    assert.equal(reg().autoBlocked,true)
    calls.length=0
    await login()
    assert.deepEqual(calls,[])
  }
  fault=''
  await up()
  assert(!reg().autoBlocked)
  desktop=false
  fault='timeout'
  let clock=0
  const timer=t.mock.method(Date,'now',()=>clock+=130000)
  await login(1)
  timer.mock.restore()
  assert.equal(json(file('recovery-result.json')).summary.stage,'Desktop readiness timeout')
  assert.equal(boot,2)
  await cli(1,'stop')
  assert(!reg().run)
  await login()
  assert.equal(boot,2)
  await cli(0,'recovery','disable')
  assert(!fs.existsSync(entry))
  assert.equal(reg().mode,'off')
  assert(![...diagnostics,...output].join('').includes(password))
})
