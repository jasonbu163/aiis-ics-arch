// 在私有临时树运行恢复模块，所有子进程由内存 CLI 接管，禁止真实 Docker、网络和 XDG。
import {pathToFileURL} from 'node:url'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import {parseEnv} from 'node:util'
import {pythonApplication} from '../windows/permissions.mjs'
import assert from 'node:assert/strict'
import cp from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import {syncBuiltinESMExports} from 'node:module'
import {dirname,join,resolve} from 'node:path'
import {mysqlCommand} from '../lib/bind.mjs'
import {save,json,read} from '../windows/common.mjs'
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
  const source=resolve(import.meta.dirname,'..'),base=resolve(source,'../../.local/ARCH-PW-035')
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
  touch(socket)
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
  let nodes=['mysql','backend','frontend'].map(make),engine='old',fault='',afterProbe,waiting
  for (const n of nodes) n.NetworkSettings.Ports=structuredClone(n.HostConfig.PortBindings)
  const originals=structuredClone(nodes)
  const st=fs.lstatSync
  t.mock.method(fs,'lstatSync',(path,...rest)=>path===socket?{uid:process.getuid(),isSocket:()=>true}:st(path,...rest))
  t.mock.method(os,'userInfo',()=>({homedir:home}))
  t.mock.method(cp,'execFileSync',cmd=>{assert.equal(cmd,process.execPath);if(fault==='port') throw Error('in use')})
  const command=args=>{
    if (args[0]==='context') return args[1]==='show'?context:endpoint
    assert.deepEqual(args.slice(0,2),['--context',context])
    const [op,sub,name,...rest]=args.slice(2)
    const row=obj=>JSON.stringify([obj])
    if (op==='info') {
      if (waiting) {const cb=waiting;waiting=null;cb();throw Error('booting')}
      if (fault==='offline') throw Error(password)
      return JSON.stringify({OSType:'linux',Architecture:'amd64',OperatingSystem:'Docker Desktop',ID:engine})
    }
    if (op==='container') return row(nodes.find(n=>n.Id===name||n.Name==='/'+name))
    if (op==='network') {
      const members=nodes.filter(n=>n.State.Running && n.NetworkSettings.Networks[name])
      const Containers=Object.fromEntries(members.map(n=>[n.Id,{Name:n.Name.slice(1),
        EndpointID:n.NetworkSettings.Networks[name].EndpointID}]))
      if (fault==='omit-web' && name===web) delete Containers[nodes[1].Id]
      if (fault==='omit-db' && name===net) delete Containers[nodes[0].Id]
      if (fault==='omit-private-backend' && name===net) delete Containers[nodes[1].Id]
      if (fault==='omit-frontend' && name===web) delete Containers[nodes[2].Id]
      if (fault==='premature' && name===web) Containers[nodes[2].Id]={Name:nodes[2].Name.slice(1)}
      if (fault==='extra member') Containers[hash(9)]={Name:'other'}
      if (fault==='endpoint missing' && name===web && Containers[nodes[1].Id])
        delete Containers[nodes[1].Id].EndpointID
      if (fault==='member swap' && name===web) Containers[nodes[2].Id]={Name:nodes[1].Name.slice(1)}
      if (fault==='endpoint swap' && name===net) Containers[nodes[0].Id]={Name:nodes[0].Name.slice(1),EndpointID:hash(4)}
      return row({Name:fault==='wrong network name'?'different':name,Id:networks[name],Internal:name===net,
        Driver:'bridge',IPAM:{Config:[{Subnet:subnet}]},Containers:fault==='empty members'?{}:Containers,
        Labels:{[label+'network']:name===net?'default':'web',[label+'project']:project}})
    }
    if (op==='image') {
      const Id=name===sha(4)?name:nodes.find(n=>n.Image===name||n.Config.Image===name)?.Image
      return row({Id:fault==='image'?null:Id,Config:{}})
    }
    if (op==='volume') return row({Name:name,Scope:'local',Driver:'local',Labels:volumes[name]})
    if (op==='ps') return rest[0].startsWith('volume=')?nodes[rest[0]==='volume='+logs?1:0].Name.slice(1):
      nodes.map(n=>n.Name.slice(1)).join('\n')
    if (op==='run') {
      assert(args.includes('--pull=never') && args.includes('--rm') && args.includes('none') && args.includes('--read-only'))
      if (afterProbe) {afterProbe();afterProbe=null}
      if (args.includes('--settings')) return fault==='settings'?'invalid':'ok'
      assert(args.includes(nodes[0].Id+':ro'))
      return fault==='tls'?'bad':ca
    }
    if (op==='compose' && sub==='create' && name==='--help') return '--no-build --no-recreate --pull'
    if (op==='exec') return (fault==='uuid'?'wrong':uuid)+'\t'+policy.managed
    if (op==='start'||op==='stop') {
      const n=nodes.find(n=>n.Id===args.at(-1))
      calls.push(op+n.Id[0])
      if (op===fault) throw Error(password)
      if (n.State.Status==='created' && fault!=='empty after start') {
        for (const [k,l] of Object.entries(n.NetworkSettings.Networks)) l.NetworkID=networks[k]
      }
      for (const [k,l] of Object.entries(n.NetworkSettings.Networks)) {
        const number=nodes.indexOf(n)+(k===web?2:0)
        l.EndpointID=op==='stop'?'':hash((fault==='full endpoints'?4:0)+number)
      }
      n.State=op==='stop'?stopped(0):healthy()
      n.NetworkSettings.Ports=op==='stop'?{}:structuredClone(n.HostConfig.PortBindings)
      if (op==='start' && n===nodes[1]) {
        if (fault==='live alias') n.NetworkSettings.Networks[net].Aliases.push('mysql')
        if (fault==='missing backend port') n.NetworkSettings.Ports={'8000/tcp':[]}
        if (fault==='wrong backend port') n.NetworkSettings.Ports={'8000/tcp':[{HostIp:'127.0.0.1',HostPort:'8000'}]}
        if (fault==='extra binding') n.NetworkSettings.Ports['8000/tcp'].push({HostIp:'127.0.0.1',HostPort:'9000'})
        if (fault==='early drift') fs.appendFileSync(file('app.env'),'\nEXTRA=1')
      }
      if (op==='start' && n===nodes[2] && fault==='missing frontend port') n.NetworkSettings.Ports=null
      if (fault==='starting') n.State.Health.Status='starting'
      if (op==='start' && fault==='exit '+nodes.indexOf(n)) {
        assert.equal(json(file('recovery.json')).data.autoBlocked,true)
        n.State=stopped(255)
        for (const link of Object.values(n.NetworkSettings.Networks)) link.EndpointID=''
        n.NetworkSettings.Ports={}
      }
      return n.Id
    }
    throw Error('forbidden '+op)
  }
  const forbidden=[]
  t.mock.method(cp,'spawnSync',(cmd,args,options)=>{
    try {
      assert.equal(cmd,join(home,'docker'))
      assert(options.timeout>0 && !options.env.MYSQL_ROOT_PASSWORD)
      return {status:0,stdout:command(args)}
    } catch (error) {
      if (error.message.startsWith('forbidden')||error.code==='ERR_ASSERTION') forbidden.push(error.message)
      return {status:1,stderr:password}
    }
  })
  syncBuiltinESMExports()
  const {recovery}=await import(pathToFileURL(join(cwd,'lib/recovery.mjs')))
  const enable=(auto=true)=>recovery('recovery','enable',auto?['--auto-start']:[])
  const recover=()=>recovery('recover','python-ts',[])
  const reg=()=>json(file('recovery.json')).data
  const status=()=>recovery('recovery','status',[])
  const login=()=>recovery('recovery','login',[reg().paths.key])
  const disable=()=>recovery('recovery','disable',[])
  const stop=()=>recovery('stop',undefined,[],()=>assert.fail('unexpected fallback'))
  const reset=()=>{nodes=structuredClone(originals);calls.length=0;fault=''}
  const exit=(code=255)=>nodes.forEach(n=>{
    n.State=stopped(code)
    for (const link of Object.values(n.NetworkSettings.Networks)) link.EndpointID=''
    n.NetworkSettings.Ports={}
  })
  const current=()=>json(file('engine.json')).id
  const last=()=>json(file('recovery-result.json')).summary
  let round=0
  const commandLine=async(...args)=>{
    const argv=process.argv,code=process.exitCode
    try {
      process.argv=[process.execPath,join(cwd,'dev.mjs'),...args]
      process.exitCode=0
      await import(pathToFileURL(join(cwd,'dev.mjs'))+'?r='+ ++round)
      return process.exitCode
    } finally {process.argv=argv;process.exitCode=code}
  }
  const diagnostics=[]
  t.mock.method(console,'error',(...args)=>diagnostics.push(args.join(' ')))
  for (const [key,value] of [
    ['config_files',undefined],['config_files','/other/compose.yml'],['working_dir','/other'],
    ['config_files',chain.slice().reverse().join(',')],['config_files',chain.join(',')+',extra.yml']
  ]) for (const n of nodes) {
    const tags=n.Config.Labels,field=label+'project.'+key,prior=tags[field]
    tags[field]=value
    assert.equal(await commandLine('recovery','enable','--auto-start'),1)
    assert(!fs.existsSync(file('recovery.json')) && !fs.existsSync(process.env.XDG_CONFIG_HOME))
    tags[field]=prior
  }
  const automaticNames=()=>{
    for (const n of nodes) for (const link of Object.values(n.NetworkSettings.Networks)) {
      link.Aliases=[n.Name.slice(1),n.Config.Labels[label+'service'],n.Id.slice(0,12)]
      link.DNSNames=[...link.Aliases].reverse()
    }
  }
  const absent=['omit-db','omit-private-backend','omit-web','omit-frontend','empty members']
  const invalidMembership=[
    ...absent.map(name=>()=>fault=name),
    ()=>fault='wrong network name',()=>fault='extra member',
    ()=>{nodes[1].NetworkSettings.Networks[web].EndpointID=hash(8);fault='endpoint missing'},
    ()=>{nodes[1].NetworkSettings.Networks[net].EndpointID=nodes[0].NetworkSettings.Networks[net].EndpointID=hash(8)},
    ()=>nodes[1].NetworkSettings.Networks[web].EndpointID=''
  ]
  const conflicts=[
    ()=>nodes[2].NetworkSettings.Networks[web].Aliases.push('backend'),
    ()=>nodes[1].NetworkSettings.Networks[net].Aliases.push('mysql'),
    ()=>nodes[1].NetworkSettings.Networks[web].Aliases.push('frontend'),
    ()=>nodes[0].NetworkSettings.Networks[net].Aliases.push('backend'),
    ()=>nodes[2].NetworkSettings.Networks[web].DNSNames.push('backend'),
    ()=>nodes[1].NetworkSettings.Networks[net].Aliases.push(nodes[0].Id.slice(0,12)),
    ()=>nodes[1].NetworkSettings.Networks[web].Aliases.push(nodes[2].Name.slice(1)),
    ()=>nodes[0].NetworkSettings.Networks[net].Aliases=['not-mysql'],
    ()=>nodes[2].NetworkSettings.Networks[web].Aliases=['frontend','BACKEND.'],
    ()=>nodes[2].Config.Hostname='backend',
    ()=>fault='member swap',()=>fault='endpoint swap'
  ]
  for (const change of [...conflicts,...invalidMembership]) {
    automaticNames()
    change()
    assert.equal(await commandLine('recovery','enable','--auto-start'),1)
    assert(!fs.existsSync(file('recovery.json')) && !fs.existsSync(process.env.XDG_CONFIG_HOME))
    reset()
  }
  assert(!diagnostics.join('').includes(password))
  engine='other'
  fault='image'
  assert.throws(enable)
  assert(!fs.existsSync(file('recovery.json')))
  assert.equal(current(),'old')
  reset()
  enable(false)
  assert.equal(current(),'other')
  assert.equal(reg().engine.id,'other')
  assert.equal(json(file('engine.previous.json')).id,'old')
  fs.unlinkSync(file('recovery.json'))
  save(file('engine.json'),original)
  engine='old'
  nodes[1].Config.Cmd=['unexpected']
  assert.throws(enable)
  reset()
  for (const n of nodes) n.Config.Labels[label+'project.config_files']=chain.join(',')
  nodes[0].Config.Labels[label+'project.config_files']=chain.join(',').replace('python-typescript','csharp-javascript')
  assert.equal(await commandLine('recovery','enable'),0)
  // 以下隔离用例从未登记基线分别覆盖绝对路径与相对路径。
  fs.unlinkSync(file('recovery.json'))
  reset()
  automaticNames()
  assert.equal(await commandLine('recovery','enable','--auto-start'),0)
  enable()
  const entry=reg().paths.entry
  const auto=()=>commandLine('recovery','login',reg().paths.key)
  for (const change of conflicts) for (const late of [false,true]) {
    reset()
    automaticNames()
    engine='changed'
    exit()
    if (late) afterProbe=change
    else change()
    assert.equal(await auto(),1)
    assert.equal(current(),'old')
    assert.equal(reg().engine.id,'old')
    assert(!last().ok)
    assert.deepEqual(calls,[])
  }
  reset()
  engine='old'
  for (const change of invalidMembership) for (const late of [false,true]) {
    reset()
    engine='changed'
    if (late) afterProbe=change
    else change()
    assert.equal(await auto(),1)
    assert.deepEqual(calls,[])
    assert.equal(current(),'old')
    assert.equal(reg().engine.id,'old')
    assert(!last().ok)
  }
  for (const name of [...absent,'premature','stale endpoint']) {
    reset()
    engine='changed'
    exit()
    fault=name
    if (name==='stale endpoint') nodes[2].NetworkSettings.Networks[web].EndpointID=hash(9)
    assert.equal(await auto(),1)
    const count=({'omit-db':1,'empty members':1,'omit-private-backend':2,'omit-web':2,'omit-frontend':3})[name]||0
    assert.deepEqual(calls,['start1','start2','start3'].slice(0,count))
    assert(!last().ok)
    assert.equal(current(),count<=1?'old':'changed')
    engine='old'
    reset()
    recover()
  }
  // 模拟真实端点随 stop 释放，新一轮 start 获得新端点。两侧必须同时更新。
  stop()
  fault='full endpoints'
  recover()
  assert.deepEqual(calls,['stop3','stop2','stop1','start1','start2','start3'])
  stop()
  fault=''
  recover()
  reset()
  const renameBeforeCommit=fs.renameSync
  for (const decline of ['unhealthy','starting','stopped','oom','state error']) {
    exit()
    engine='candidate'
    const degrade=t.mock.method(fs,'renameSync',(from,to)=>{
      renameBeforeCommit(from,to)
      if (to!==file('engine.previous.json')) return
      if (decline==='stopped') nodes[0].State=stopped(255)
      else if (decline==='oom') nodes[0].State.OOMKilled=true
      else if (decline==='state error') nodes[0].State.Error=password
      else nodes[0].State.Health.Status=decline
    })
    syncBuiltinESMExports()
    assert.equal(await auto(),1)
    degrade.mock.restore()
    syncBuiltinESMExports()
    assert.equal(last().stage,'engine backup and commit')
    assert.equal(current(),'old')
    assert.equal(reg().engine.id,'old')
    assert(reg().autoBlocked)
    assert.equal(await auto(),0)
    assert.deepEqual(calls,['start1'])
    engine='old'
    reset()
    recover()
    assert(!reg().autoBlocked)
  }
  for (const name of ['exit 0','exit 1','exit 2','start']) {
    exit()
    fault=name
    assert.equal(await auto(),1)
    const previous=last()
    assert(reg().run && reg().autoBlocked)
    status()
    assert(output.at(-1).includes('"autoBlocked":true'))
    enable(false)
    enable()
    assert.equal(await auto(),0)
    assert.deepEqual(last(),previous)
    assert.deepEqual(calls,['start1','start2','start3'].slice(0,name==='start'?1:Number(name.at(-1))+1))
    if (name==='exit 0') {
      fault=''
      stop()
      assert(!reg().run && reg().autoBlocked)
      disable()
      enable()
      assert(!reg().run && reg().autoBlocked)
      login()
      assert.deepEqual(calls,['start1'])
    }
    fault=''
    recover()
    assert(!reg().autoBlocked && reg().run)
    reset()
  }
  // 中断发生在保护标志已原子落盘、首个 start 尚未发出时。重复触发必须保持静默。
  exit()
  const interrupted=t.mock.method(fs,'renameSync',(from,to)=>{
    renameBeforeCommit(from,to)
    if (to===file('recovery.json')) throw Error('interrupted after save')
  })
  syncBuiltinESMExports()
  assert.equal(await auto(),1)
  interrupted.mock.restore()
  syncBuiltinESMExports()
  assert(reg().autoBlocked)
  assert.equal(await auto(),0)
  assert.deepEqual(calls,[])
  recover()
  assert.deepEqual(calls,['start1','start2','start3'])
  reset()
  exit()
  assert.equal(await auto(),0)
  assert.deepEqual(calls,['start1','start2','start3'])
  reset()
  for (const name of ['missing backend port','wrong backend port','extra binding','missing frontend port']) {
    exit()
    fault=name
    assert.equal(await commandLine('recovery','login',reg().paths.key),1)
    assert.deepEqual(calls,name==='missing frontend port'?['start1','start2','start3']:['start1','start2'])
    assert(!last().ok)
    assert(reg().autoBlocked)
    reset()
    recover()
  }
  for (const ports of [undefined,{}, {'8000/tcp':null},{'8000/tcp':[]}]) {
    nodes[1].NetworkSettings.Ports=ports
    assert.throws(recover)
    assert.deepEqual(calls,[])
    reset()
  }
  const front=join(cwd,'../frontend-typescript')
  for (const [path,replace] of [
    [join(front,'index.html'),p=>fs.symlinkSync('vite.config.ts',p)],
    [join(front,'src'),()=>{}],
    [join(front,'public'),touch],
    [join(front,'index.html'),p=>fs.mkdirSync(p)],
    [join(cwd,'docker-compose.volume.yml'),p=>fs.symlinkSync('docker-compose.dev.yml',p)],
    [join(front,'vite.config.ts'),touch],
    [join(front,'.env.docker.dev'),p=>fs.symlinkSync('index.html',p)],
    [join(cwd,'../backend-python/settings.py'),p=>fs.symlinkSync('main.py',p)],
    [entry,p=>save(p,'changed')]
  ]) {
    exit()
    engine='changed'
    afterProbe=()=>{fs.renameSync(path,path+'.prior');replace(path)}
    assert.equal(await commandLine('recovery','login',reg().paths.key),1)
    assert.deepEqual(calls,[])
    assert.equal(current(),'old')
    assert(!last().ok)
    fs.rmSync(path,{recursive:true,force:true})
    fs.renameSync(path+'.prior',path)
    reset()
    engine='old'
  }
  // IDE 在两次命令之间原子保存源码，不应影响后续恢复。
  save(join(front,'index.html'),'new saved source')
  assert.equal(await commandLine('recover','python-ts'),0)
  assert.deepEqual(calls,[])
  const before=reg().ids
  fault='stop'
  assert.throws(stop)
  assert(!reg().run)
  disable()
  fault=''
  const fallback=[]
  for (const op of ['stop','up']) recovery(op,op==='up'?'python-ts':undefined,[],hooks=>fallback.push([op,hooks]))
  assert.deepEqual(fallback,[['stop',undefined],['up',undefined]])
  enable()
  assert(!reg().run)
  disable()
  nodes[1].Id=hash(7)
  assert.throws(enable)
  assert.equal(reg().mode,'off')
  assert.deepEqual(reg().ids,before)
  assert(!reg().run && !fs.existsSync(entry))
  reset()
  exit(0)
  enable()
  assert(!reg().run)
  login()
  assert.deepEqual(calls,[])
  reset()
  recover()
  assert(fs.existsSync(entry))
  assert.deepEqual(calls,[])
  enable(false)
  assert(!fs.existsSync(entry))
  enable()
  delete process.env.PATH
  for (const [code,next,expected] of [[255,'old',['start1','start2','start3']],[0,'new',['start1','start2','start3']],
    [255,'again',['start1','start2','start3']],[null,'changed',[]]]) {
    reset()
    if (code!==null) exit(code)
    if (next==='again') automaticNames()
    const old=current()
    engine=next
    login()
    assert.deepEqual(calls,expected)
    assert.equal(current(),engine)
    if (old!==engine) assert.equal(json(file('engine.previous.json')).id,old)
    login()
    assert.deepEqual(calls,expected)
  }
  process.env.PATH=home
  reset()
  nodes[2].State=stopped()
  recover()
  assert.deepEqual(calls,['start3'])
  for (const change of [
    ()=>nodes[1].Id=hash(7),()=>nodes[0].Image=sha(8),()=>nodes[1].Config.Env.push('BAD=1'),
    ()=>nodes[2].HostConfig.PortBindings={},()=>nodes[1].Mounts.pop(),()=>nodes[0].State.OOMKilled=true,
    ()=>nodes[0].State.Error=password,()=>nodes[1].State.ExitCode=137,()=>nodes[2].State.Status='dead',
    ()=>nodes[0].HostConfig.PortBindings={'3306/tcp':[]},()=>nodes[0].Config.Cmd=[],
    ()=>afterProbe=()=>nodes[2].Id=hash(7),()=>afterProbe=()=>engine='other',
    ...['tls','settings','image','port'].map(name=>()=>fault=name)
  ]) {
    reset()
    exit()
    engine='candidate'
    change()
    assert.throws(recover)
    assert.deepEqual(calls,[])
    assert.equal(current(),'changed')
    assert(!last().ok)
  }
  reset()
  const originalLabel=volumes[data]
  delete volumes[data]
  assert.throws(recover)
  volumes[data]=originalLabel
  exit()
  fault='uuid'
  assert.throws(recover)
  assert.deepEqual(calls,['start1'])
  assert.equal(current(),'changed')
  reset()
  engine=current()
  fault='offline'
  assert.throws(stop)
  status()
  assert(!reg().run)
  login()
  fault=''
  enable()
  assert(!reg().run)
  recover()
  fault='stop'
  assert.throws(stop)
  assert(!reg().run)
  reset()
  recover()
  stop()
  assert.deepEqual(calls,['stop3','stop2','stop1'])
  login()
  recover()
  assert.deepEqual(calls.slice(3),['start1','start2','start3'])
  reset()
  waiting=()=>stop()
  login()
  assert(!reg().run)
  assert.deepEqual(calls,['stop3','stop2','stop1'])
  recover()
  waiting=disable
  login()
  assert.equal(reg().mode,'off')
  assert(!fs.existsSync(entry))
  enable()
  const lock=join(dirname(site),'.dev.lock')
  fs.mkdirSync(lock)
  assert.throws(recover)
  assert(fs.existsSync(lock))
  fs.rmdirSync(lock)
  fs.chmodSync(file('db.env'),0o644)
  assert.throws(recover)
  fs.chmodSync(file('db.env'),0o600)
  reset()
  const now=Date.now
  let clock=0
  Date.now=()=>clock+=200000
  try {
    fault='offline'
    assert.throws(login)
    assert.equal(last().stage,'Desktop readiness timeout')
    exit()
    fault='starting'
    assert.throws(recover)
    assert.deepEqual(calls,['start1'])
  } finally {Date.now=now}
  reset()
  let once=true
  const rename=fs.renameSync
  const interrupt=t.mock.method(fs,'renameSync',(from,to)=>{
    if (once && to===file('recovery.json')) {once=false;throw Error('private interrupted')}
    return rename(from,to)
  })
  syncBuiltinESMExports()
  engine='interrupted'
  assert.throws(recover)
  assert.equal(current(),'interrupted')
  assert.equal(last().stage,'engine backup and commit')
  assert.throws(recover)
  interrupt.mock.restore()
  syncBuiltinESMExports()
  save(file('engine.json'),json(file('engine.previous.json')))
  engine=current()
  const devSource=read(join(cwd,'dev.mjs'))
  const render=runInNewContext(devSource.slice(devSource.indexOf('function saveDevGrants('),
    devSource.indexOf('function validateSettings('))+'\nsaveDevGrants',{parseEnv,pythonApplication})
  const update=(pair,fail='')=>recovery('switch',pair,[],hooks=>{
    hooks.beforeDatabase()
    hooks.beforeRemove()
    const apps=nodes.splice(1)
    const override=hooks.afterRemove(),model=json(override)
    assert.equal(fs.statSync(override).mode&0o777,0o600)
    const stack=pair==='python-ts'?'python-typescript':'csharp-javascript'
    const files=[join(cwd,'docker-compose.dev.yml'),join(cwd,'docker-compose.volume.yml'),
      join(cwd,stack,'docker-compose.dev.yml'),override].join(',')
    save(file('pair'),pair)
    if (fail==='interrupted') throw Error('interrupted')
    for (const [i,n] of apps.entries()) {
      n.Id=hash(pair==='python-ts'?i+6:i+4)
      n.Config.Image=project+'-'+(pair==='python-ts'?['python','typescript']:['csharp','javascript'])[i]+':dev'
      n.State={Status:'created'}
      const port=(pair==='python-ts'?['8000','5191']:['18108','5190'])[i]
      n.HostConfig.PortBindings={[port+'/tcp']:[{HostIp:'0.0.0.0',HostPort:port}]}
      n.NetworkSettings.Ports={}
      if (!i && fail==='grant') n.Config.Env=n.Config.Env.map(line=>line.startsWith('SUPERVISOR_API_')?
        'SUPERVISOR_API_PERMISSIONS_JSON=["plan.read"]':line)
      for (const l of Object.values(n.NetworkSettings.Networks)) {
        l.NetworkID=fail==='wrong network'?hash(7):''
        l.EndpointID=''
      }
      const tags=n.Config.Labels
      if (fail!=='foreign') Object.assign(tags,model.services[i?'frontend':'backend'].labels)
      tags[label+'project.config_files']=fail==='wrong source'?'/other/compose.yml':files
      nodes.push(n)
      if (!i && pair==='csharp-js') hooks.checkBackend()
    }
    automaticNames()
    if (fail==='created alias') nodes[2].NetworkSettings.Networks[web].Aliases.push('backend')
    fault=fail
    hooks.created({render,grants:fail==='grant'?{SUPERVISOR_API_PERMISSIONS_JSON:'["plan.read"]'}:{}})
    if (fail==='jwt drift') save(file('app.env'),read(file('app.env')).replace(/^JWT_SECRET_KEY=.*$/m,'JWT_SECRET_KEY='+'a'.repeat(64)))
    if (fail==='password drift') save(file('app.env'),read(file('app.env')).replace(/^MYSQL_PASSWORD=.*$/m,'MYSQL_PASSWORD='+'b'.repeat(48)))
    if (fail==='grant drift') save(file('app.env'),read(file('app.env')).replace(/^SUPERVISOR_API_PERMISSIONS_JSON=.*$/m,
      "SUPERVISOR_API_PERMISSIONS_JSON=[\"plan.read\"]"))
    if (fail==='late member') fault='omit-web'
    if (fail==='late alias') nodes[1].NetworkSettings.Networks[net].Aliases.push('mysql')
    if (fail==='late port') nodes[2].NetworkSettings.Ports={}
    if (fail==='late replacement') apps[0].Id=hash(8)
  })
  const priorEnv=read(file('app.env'))
  for (const fail of ['foreign','wrong source','wrong network','created alias','live alias','late alias','empty after start','late replacement',
    'premature','omit-db','omit-private-backend','omit-web','omit-frontend','late member',
    'missing backend port','early drift','jwt drift','password drift','grant drift','late port']) {
    const saved=json(file('recovery.json'))
    calls.length=0
    assert.throws(()=>update('python-ts',fail))
    assert.deepEqual(calls,['foreign','wrong source','wrong network','created alias','premature','omit-db'].includes(fail)?[]:
      ['empty after start','missing backend port','early drift','live alias','omit-private-backend','omit-web'].includes(fail)?['start6']:['start6','start7'])
    assert.equal(reg().settings,saved.data.settings)
    save(file('app.env'),priorEnv)
    assert(reg().updating)
    assert.deepEqual(reg().ids,saved.data.ids)
    assert(!fs.readdirSync(site).some(name=>name.startsWith('update-')))
    login()
    assert.throws(recover)
    reset()
    save(file('recovery.json'),saved)
  }
  exit()
  fault='exit 0'
  assert.throws(login)
  assert(reg().autoBlocked)
  reset()
  update('csharp-js')
  assert(reg().autoBlocked)
  login()
  assert.equal(reg().pair,'csharp-js')
  assert.throws(recover)
  const priorEngine=current()
  engine='after-restart'
  update('python-ts','grant')
  assert.equal(current(),priorEngine)
  assert.equal(reg().engine.id,priorEngine)
  assert(!reg().autoBlocked)
  assert.equal(parseEnv(read(file('app.env'))).SUPERVISOR_API_PERMISSIONS_JSON,'["plan.read"]')
  assert.equal(parseEnv(read(file('app.env'))).JWT_SECRET_KEY,parseEnv(priorEnv).JWT_SECRET_KEY)
  assert.equal(parseEnv(read(file('app.env'))).MYSQL_PASSWORD,parseEnv(priorEnv).MYSQL_PASSWORD)
  assert.equal(reg().ids[2].id,hash(7))
  calls.length=0
  exit()
  assert.equal(await commandLine('recovery','login',reg().paths.key),0)
  assert.deepEqual(calls,['start1','start6','start7'])
  assert(!fs.readdirSync(site).some(name=>name.startsWith('update-')))
  assert.throws(()=>update('python-ts','interrupted'))
  assert(!fs.readdirSync(site).some(name=>name.startsWith('update-')))
  login()
  assert(reg().updating)
  assert.throws(recover)
  fault='offline'
  disable()
  assert(!fs.existsSync(entry))
  assert(!output.join('').includes(password))
  assert.deepEqual(forbidden,[])
})
