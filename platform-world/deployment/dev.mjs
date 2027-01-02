// 两套 Dev 共用一个私有 Compose 项目。源码与生产配置不参与选库。
import {clearBootstrapShell,initialAdmin} from './lib/bootstrap.mjs'
import {prepareSite,projectOptions,siteProjects,unusedProject} from './lib/project.mjs'
import {isIPv4} from 'node:net'
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {isDeepStrictEqual,parseEnv} from 'node:util'
import {composePath,exclusive,mysqlCommand,checkOwners,checkCase,checkModel} from './lib/bind.mjs'
import {recovery} from './lib/recovery.mjs'
import {siteEngine,stoppedDev} from './lib/engine.mjs'
import {guardPrepared,receipt,reuseImages} from './lib/prepared.mjs'
import {localEngine,prepare,buildOptions} from './lib/prepare.mjs'
import {root,prepareRoot,directory,storage,storageMode,checkBind,freePorts,dataMount,registration,control,validateMount,image as mysqlImage,policy} from './lib/storage.mjs'
import {buildSource,check,read,save,inspect} from './windows/common.mjs'
import {actions,development,select,directories,input as componentInput} from './lib/component-env.mjs'
import {roleInputs,pythonActions,pythonApplication} from './windows/permissions.mjs'
import {certificates,runtime} from './windows/csharp.mjs'

clearBootstrapShell()
const cwd=import.meta.dirname
const old=resolve(cwd,'../../.local/pw-dev')
let site=join(root,'dev')
const file=name=>join(site,name)
const [action,pair,...args]=process.argv.slice(2)
const pairs=['python-ts','csharp-js']
const usage='node dev.mjs create python-ts|csharp-js [--use-prepared (python-ts only)] [--storage volume|bind] [--task ARCH-PW-NNN [--round NN]]  |  up|switch|rebuild python-ts|csharp-js  |  stop  |  status  |  logs  |  recovery enable [--auto-start] | recovery status | recovery disable | recover python-ts'
function run(cmd,args,env=process.env,io='inherit') {
  try {
    return execFileSync(cmd,args,{cwd,env,stdio:io,encoding:'utf8'})?.trim()
  } catch {
    throw Error(cmd+' '+args[0]+' failed')
  }
}

// 原卷入口只允许启动已存在的同一容器，不能由 Compose 补建或猜测原挂载。
function verifyTarget({id,project,source,uuid,db,ca,query,legacy,record,diagnostic=false}) {
  const mysql=project+'-mysql',data=project+'_mysql_data',tls=id+'-tls',net=project+'_default'
  const node=inspect('container',mysql)
  const network=inspect('network',net)
  const owned=item=>item.Labels?.['com.docker.compose.project']===project
  check(node.Name==='/'+mysql && owned(node.Config) && node.Config.Labels['com.docker.compose.service']==='mysql' &&
    node.Config.Image===mysqlImage,'Unexpected Dev MySQL container')
  const mounts=node.Mounts
  check(mounts.length===2 && mounts.some(m=>m.Type==='volume' && m.Driver==='local' && m.Name===tls &&
    m.Destination==='/run/mysql-tls' && !m.RW),'Unexpected Dev TLS mount')
  if (legacy) {
    const volume=inspect('volume',data)
    check(owned(volume) && volume.Labels['com.docker.compose.volume']==='mysql_data' &&
      mounts.some(m=>m.Type==='volume' && m.Driver==='local' && m.Name===data &&
        m.Destination==='/var/lib/mysql' && m.RW),'Unexpected legacy mount')
  } else {
    validateMount(site,project,node)
  }
  const endpoint=node.NetworkSettings.Networks[net]
  check(owned(network) && network.Internal && network.IPAM.Config.length===1 && (!source || network.IPAM.Config[0].Subnet===source) &&
    node.HostConfig.NetworkMode===net && Object.keys(node.NetworkSettings.Networks).length===1 &&
    endpoint?.NetworkID===network.Id && endpoint.Aliases.includes('mysql') &&
    Object.values(network.Containers||{}).every(c=>[mysql,project+'-backend-1'].includes(c.Name)),
    'Restore the original private Dev network')
  for (const name of legacy?[data,tls]:[tls]) {
    const v=inspect('volume',name)
    check(v.Driver==='local' && !Object.keys(v.Options||{}).length &&
      query('ps','-a','--filter','volume='+name,'--format','{{.Names}}')===mysql,'Unexpected Dev volume owner')
  }
  // 诊断不启动辅助容器。停机按核验过的 ID 操作，有登记时再核对卷内 UUID。
  if (diagnostic && (action!=='stop' || !uuid)) return node
  const mount=legacy?'type=volume,source='+data+',target=/data,readonly':null
  if (diagnostic) {
    if (legacy) check(node.Image===inspect('image',mysqlImage).Id,'Unexpected legacy MySQL image')
    query('run','--rm','--pull=never','--network','none','--entrypoint','sh','--mount',mount||dataMount(record),
      node.Image,'-ec','test ! -L /data/auto.cnf; grep -Fxq "server-uuid=$1" /data/auto.cnf','sh',uuid)
    return node
  }
  const image=inspect('image',mysqlImage)
  const expected=mysqlCommand(true,record?.mode==='bind')
  check(node.Image===image.Id && JSON.stringify(node.Config.Entrypoint)===JSON.stringify(image.Config.Entrypoint) &&
    JSON.stringify(node.Config.Cmd)===JSON.stringify(expected) && !Object.keys(node.HostConfig.PortBindings||{}).length &&
    !node.HostConfig.PublishAllPorts && !Object.values(node.NetworkSettings.Ports||{}).some(v=>v?.length) &&
    ['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+db.MYSQL_ROOT_PASSWORD,'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai']
      .every(value=>node.Config.Env.includes(value)) &&
    (node.State.Status==='running' && node.State.Running && node.State.Health?.Status==='healthy' ||
      stoppedDev(node.State)),'Restore the original Dev MySQL container')
  // 非旧站由 storage 核对卷内 UUID，启动后统一读取在线 UUID、版本和大小写。
  const anchor=query('run','--rm','--pull=never','--network','none','--entrypoint','sh',
    ...(legacy?['--mount',mount]:[]),
    '--mount','type=volume,source='+tls+',target=/tls,readonly',image.Id,'-ec',
    (legacy?'test -s /data/mysql.ibd; grep -Fxq "server-uuid=$1" /data/auto.cnf; ':'')+'cd /tls; '+
    'for f in ca.pem server.pem server.key; do test -s "$f" && test ! -L "$f" || exit 1; done; '+
    'openssl verify -CAfile ca.pem -verify_hostname mysql server.pem >/dev/null; '+
    'pub=$(openssl x509 -in server.pem -pubkey -noout); key=$(openssl pkey -in server.key -pubout); '+
    'test "$pub" = "$key"; cat ca.pem','sh',uuid)
  check(anchor===ca.trim(),'Restore original Dev CA')
  return node.Id
}

// 未完成首装可能没有应用。只接受同一项目的已知服务，并在第一条控制命令前核对全部对象。
function applications(project,active,query) {
  const names=query('ps','-a','--filter','label=com.docker.compose.project='+project,'--format','{{.Names}}').split('\n')
  check(names.includes(project+'-mysql') && names.every(n=>[project+'-mysql',project+'-backend-1',project+'-frontend-1'].includes(n)),
    'Unexpected Dev project members')
  const apps=[]
  for (const service of ['frontend','backend']) {
    const name=project+'-'+service+'-1'
    if (!names.includes(name)) continue
    const node=inspect('container',name),labels=node.Config.Labels
    const kind=service==='frontend'?(active==='csharp-js'?'javascript':'typescript'):(active==='csharp-js'?'csharp':'python')
    check(pairs.includes(active) && node.Name==='/'+name && labels['com.docker.compose.project']===project &&
      labels['com.docker.compose.service']===service && node.Config.Image===project+'-'+kind+':dev','Unexpected Dev application')
    apps.push(node)
  }
  return apps
}

// 从已核验的容器恢复非秘密值，切换组合时也留下旧组合的发布和页面配置。
function installed(nodes,cs) {
  const values={}
  for (const node of nodes) {
    const api=node.Config.Labels['com.docker.compose.service']==='backend'
    const host=api?(cs?'DEV_CSHARP_HOST_PORT':'DEV_BACKEND_HOST_PORT'):(cs?'DEV_JS_HOST_PORT':'DEV_FRONTEND_HOST_PORT')
    const port=api?(cs?18108:8000):(cs?5190:5191)
    const binding=node.HostConfig.PortBindings[port+'/tcp']?.[0]
    check(binding?.HostIp && binding.HostPort,'Restore Dev bindings before updating')
    check(!values.DEV_BIND_IP || values.DEV_BIND_IP===binding.HostIp,'Conflicting Dev bindings')
    values.DEV_BIND_IP=binding.HostIp
    values[host]=binding.HostPort
    for (const line of node.Config.Env??[]) {
      const key=line.split('=',1)[0]
      if ((api?actions:development).includes(key)) values[key]=line.slice(key.length+1)
    }
  }
  return values
}

function bindings(cs,back,front,legacy,current,snapshot) {
  const api=cs?'DEV_CSHARP_HOST_PORT':'DEV_BACKEND_HOST_PORT',web=cs?'DEV_JS_HOST_PORT':'DEV_FRONTEND_HOST_PORT'
  const defaults={DEV_BIND_IP:'0.0.0.0',[api]:cs?'18108':'8000',[web]:cs?'5190':'5191'}
  const previous=Object.fromEntries(Object.entries(legacy).filter(([,v])=>v))
  const values={...select(['DEV_BIND_IP',api],back,previous,current,snapshot,defaults),
    ...select([web],front,previous,current,snapshot,defaults)}
  check(isIPv4(values.DEV_BIND_IP),'Invalid DEV_BIND_IP. Specify a host IPv4 address')
  check(values[api]!==values[web] && [api,web].every(k=>/^[1-9]\d{3,4}$/.test(values[k]) &&
    +values[k]>=1024 && +values[k]<=65535),'Choose distinct unprivileged host ports')
  return values
}

// 切换或重建后，下一次只覆盖一个角色也应沿用另一个角色的有效授权。
function saveDevGrants(text,grants) {
  const before=parseEnv(text)
  const after=pythonApplication(before,grants)
  for (const key of Object.keys(before)) {
    if (!Object.hasOwn(after,key)) text=text.replace(new RegExp('^'+key+'=.*\\n?','gm'),'')
  }
  for (const [key,value] of Object.entries(grants)) {
    const line=key+"='"+value+"'"
    const pattern=new RegExp('^'+key+'=.*$','gm')
    text=pattern.test(text)?text.replace(pattern,line):text+'\n'+line+'\n'
  }
  return text
}

// 使用已登记维护镜像的依赖、当前 Dev 的 settings.py 与真实 app.env，只执行 Settings。
function validateSettings(image,db,app,overrides) {
  const probe=read(join(cwd,'python-typescript/validate_settings.py'))
  const script=resolve(cwd,'../backend-python/settings.py')
  let verdict
  try {
    verdict=execFileSync('docker',['run','--rm','-i','--pull=never','--read-only','--network','none',
      '--mount','type=bind,src='+file('app.env')+',dst=/app/.env,readonly',
      '--mount','type=bind,src='+script+',dst=/app/settings.py,readonly',
      '--entrypoint','python',image,'-B','-c',probe,'--settings'],{encoding:'utf8',stdio:'pipe',
      input:JSON.stringify({database:db.MYSQL_DATABASE,password:app.MYSQL_PASSWORD,overrides})}).trim()
  } catch { throw Error('Restore the registered Python maintenance image and settings') }
  check(verdict==='ok',/^[A-Z0-9_]+ [a-z_]+$/.test(verdict)?verdict:'Invalid Python settings')
}

function main() {
  if (action==='recover' || action==='recovery') {
    return recovery(action,pair,args,mode=>{
      const platform=localEngine('recover')
      check(process.env.DOCKER_CONTEXT==='desktop-linux','Select the original Linux Docker Desktop context')
      return operate(true,false,false,null,platform,null,'',null,mode)
    })
  }
  const start=['create','up','switch','rebuild'].includes(action)
  if (!(start && pairs.includes(pair) && (action==='create'||!args.length) ||
      ['stop','status','logs'].includes(action) && process.argv.length===3)) {
    console.log(usage)
    if (action) process.exitCode=2
    return
  }
  const options=action==='create'?projectOptions('dev',args,pair):null
  const requested=options?storageMode(options.storage):null
  const path=join(cwd,'.env.dev')
  const devSource=start && existsSync(path)?read(path):''
  let admin
  if (options) {
    const file=resolve(cwd,pair==='csharp-js'?'../backend-csharp':'../backend-python','.env.dev')
    const source=existsSync(file)?read(file):''
    const useNew=/^\s*(?:export\s+)?ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)\b/im.test(source)
    if (useNew || devSource) admin=initialAdmin(useNew?source:devSource,true,lstatSync(useNew?file:path))
  }
  if (options?.reuse) options.record=receipt()
  else if (pair==='python-ts' && (action==='create' || action==='rebuild')) buildOptions(buildSource())
  // stop 先保存用户意图，再连接引擎。Docker 离线时下次登录也不拉起。
  if (process.platform==='linux' && action==='stop' && lstatSync(file('recovery.json'),{throwIfNoEntry:false}))
    return recovery(action,pair,args,()=>operate(false,false,false,null,localEngine({action}),null,'',null))
  const platform=localEngine({action,pair,reuse:options?.reuse})
  const legacy=!!lstatSync(old,{throwIfNoEntry:false}),create=action==='create'
  check(!legacy || !existsSync(site),'Conflicting legacy and current Dev state')
  if (legacy) site=old
  if (create) {
    check(!legacy && !lstatSync(site,{throwIfNoEntry:false}),'Dev already exists. Use up or recover the original Dev.')
    prepareRoot()
  } else if (!legacy) {
    directory(root,false,start)
    directory(site,false,start)
  }
  const work=()=>operate(start,create,legacy,requested,platform,options,devSource,admin)
  if (process.platform==='linux' && !legacy && start && !create && lstatSync(file('recovery.json'),{throwIfNoEntry:false}))
    return recovery(action,pair,args,work)
  if (legacy) return work()
  return exclusive(site,()=>{
    if (process.platform==='linux' && !create && (start || action==='stop'))
      check(!lstatSync(file('recovery.json'),{throwIfNoEntry:false}),'Recovery enrollment changed. Retry the command.')
    return work()
  })
}

function operate(start,create,legacy,requested,platform,options,devSource,admin,resume) {
  let prepared,probe
  const reuse=options?.reuse
  const target=resume?'python-ts':pair
  const cs=target==='csharp-js'
  const dirs=directories(cwd,cs)
  const fresh=start && !resume
  const back=fresh?componentInput(join(dirs.back,'.env.dev')):{}
  const front=fresh?componentInput(join(dirs.front,'.env.dev')):{}
  const config=parseEnv(devSource)
  const oldBack=cs && fresh?componentInput(join(dirs.back,'.env.docker.dev')):config
  const snapshot={}
  let publish
  if (create) {
    check(!legacy && !lstatSync(site,{throwIfNoEntry:false}),'Dev already exists. Use up or recover the original Dev.')
    roleInputs(back,oldBack,{},snapshot,cs)
    publish=bindings(cs,back,front,config,{},snapshot)
    freePorts(publish.DEV_BIND_IP,cs?[publish.DEV_CSHARP_HOST_PORT,publish.DEV_JS_HOST_PORT]:
      [publish.DEV_BACKEND_HOST_PORT,publish.DEV_FRONTEND_HOST_PORT])
    if (requested==='bind') checkOwners(file('mysql'),null,true)
    const id='pw'+randomBytes(6).toString('hex')
    unusedProject(options.project,id)
    prepared=reuse?reuseImages(platform,options.record):prepare(pair,platform)
    if (requested==='bind') probe=checkBind(prepared.mysql)
    if (reuse) guardPrepared(prepared,options.project,id,false)
    prepareSite(composePath(site),'dev',options.project,id)
    save(file('engine.json'),siteEngine(site,true))
    save(file('csharp-keys.json'),{signing:randomBytes(32).toString('base64'),binding:randomBytes(32).toString('base64')})
  } else {
    check(existsSync(site),'Missing Dev state. Restore it. Only a new site may use create.')
    if (!legacy) directory(root,false,start)
    directory(site,false,start)
    siteEngine(site,false,!legacy && existsSync(file('ready')))
  }
  const state=name=>{
    const st=lstatSync(file(name))
    check(st.isFile() && st.nlink===1,'Missing or linked private state')
    return read(file(name))
  }
  const db=parseEnv(state('db.env'))
  const id=db.MYSQL_DATABASE,project=db.COMPOSE_PROJECT_NAME
  if (legacy || project===id+'db') {
    check(!create && /^pw[a-f0-9]{12}$/.test(id) && project===id+'db','Invalid Dev project')
  } else {
    const app=parseEnv(state('compose.env'))
    siteProjects(id,project,app.COMPOSE_PROJECT_NAME,true)
    check((!create || project===options.project) && app.PW_DB_NETWORK===project+'_default' &&
      app.PW_BACKEND_IMAGE===id+'-backend:initial' && app.PW_PRIVATE_VOLUME===id+'-profiles','Invalid Dev parameters')
  }
  const guard=()=>{ if (reuse) guardPrepared(prepared,project,id) }
  const present=name=>!!lstatSync(file(name),{throwIfNoEntry:false})
  const active=present('pair')?state('pair').trim():null
  if (!start) {
    const record=legacy?null:registration(site,project)
    const ready=present('ready')?state('ready'):null
    const identity=present('identity.txt')?state('identity.txt').trim().split(' '):null
    check((!present('pair') || pairs.includes(active)) && (!present('ready') || /^[a-f0-9-]{36}$/.test(ready)) &&
      (!active || (pairs.includes(active) && ready)) && (!ready || identity) &&
      (!legacy || identity) && (!identity || (identity.length===4 && identity[0]===id &&
        /^[a-f0-9-]{36}$/.test(identity[1]) && /^\d+(\.\d+){3}\/\d+$/.test(identity[2]) &&
        (!ready || identity[1]===ready) && (legacy || record.uuid===identity[1]))),
      'Restore the matching Dev identity before control')
    const query=(...args)=>run('docker',args,process.env,'pipe')
    const mysql=verifyTarget({id,project,legacy,record,query,source:identity?.[2],uuid:identity?.[1]||record?.uuid,diagnostic:true})
    return control(action,[...applications(project,active,query),mysql])
  }
  const shell=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^(COMPOSE_|DEV_|VITE_|PW_(PREPARED_|UV_|PNPM_|BUILD_NETWORK$|PYTHON_SOURCE$|NPM_SOURCE$))/i.test(key)))
  const env={...shell,COMPOSE_DISABLE_ENV_FILE:'1',PW_SOURCE:buildSource(),
    MYSQL_DATABASE:id,MYSQL_ROOT_PASSWORD:db.MYSQL_ROOT_PASSWORD,DEV_APP_FILE:composePath(file('app.env'))}
  const record=legacy||create?null:registration(site,project)
  const mode=legacy?null:requested||record.mode||'bind'
  const modern=create?requested==='bind':record?.mode==='bind'
  const compose=['compose','-p',project,'-f','docker-compose.dev.yml']
  if (!legacy) {
    env.PW_MYSQL_DIR=composePath(file('mysql'))
    compose.push('-f','docker-compose.'+mode+'.yml')
    if (modern) {
      env.PW_MYSQL_COMMAND=mysqlCommand(true,true).join(' ')
      compose.push('-f','docker-compose.bind-case.yml')
    }
  }
  const dc=(...args)=>run('docker',[...compose,...args],env)
  const query=(...args)=>run('docker',args,env,'pipe')
  if (resume) check(active===target && mode==='volume','Expected an initialized Python + TS volume site')
  let opts,keys,original,maintenance,priorDoc
  let records={}
  if (!resume && !create && existsSync(file('component-env.json'))) {
    try { records=JSON.parse(state('component-env.json')) }
    catch { throw Error('Restore Dev component settings') }
  }
  Object.assign(snapshot,records[target])
  let current={}
  if (start && !create) {
    const [database,uuid,source,runner,...extra]=state('identity.txt').trim().split(' ')
    const app=parseEnv(state('app.env'))
    check(!extra.length && /^sha256:[a-f0-9]{64}$/.test(runner) &&
      /^[a-f0-9]{64}$/.test(db.MYSQL_ROOT_PASSWORD) && /^[a-f0-9]{64}$/.test(app.JWT_SECRET_KEY) &&
      app.API_V1_PREFIX==='/api/v1' &&
      app.MYSQL_HOST==='mysql' && app.MYSQL_PORT==='3306' && app.MYSQL_USER==='pwapp' &&
      app.MYSQL_ENABLED==='True' && app.ADMIN_BOOTSTRAP_ENABLED==='False' &&
      pairs.includes(active) && uuid===state('ready') && database===id && app.MYSQL_DATABASE===id &&
      /^[0-9a-f]{48}$/.test(app.MYSQL_PASSWORD) && /^[0-9a-f-]{36}$/.test(uuid) &&
      /^\d+(\.\d+){3}\/\d+$/.test(source) && state('ca.pem').includes('BEGIN CERTIFICATE') &&
      inspect('volume',id+'-tls').Labels['pw.site']===project,'Restore Dev identity, credentials and TLS')
    maintenance=runner
    original=verifyTarget({id,project,source,uuid,db,ca:state('ca.pem'),query,legacy,record})
    if (!legacy) storage(site,project,false,uuid,mode)
    const nodes=applications(project,active,query)
    if (resume) {
      check(nodes.length===2,'Restore missing applications with up python-ts')
      if (resume==='enable') check(nodes.every(n=>n.State.Running && n.State.Health?.Status==='healthy'),
        'Start the applications with up python-ts before enrollment')
    }
    if (!resume) {
      const actual=installed(nodes,active==='csharp-js')
      if (active===target) current=actual
      else {
        const previous=records[active]??={}
        for (const [key,value] of Object.entries(actual)) previous[key]??={owned:false,value}
      }
    }
    const hasPrivate=active==='csharp-js' || cs && (legacy ||
      query('volume','ls','--filter','name=^'+project+'_cs_private$','--format','{{.Name}}'))
    if (hasPrivate) {
      const volume=project+'_cs_private'
      const v=inspect('volume',volume)
      const owners=query('ps','-a','--filter','volume='+volume,'--format','{{.Names}}')
      check(v.Driver==='local' && !Object.keys(v.Options||{}).length && (!owners || owners===project+'-backend-1') &&
        v.Labels['com.docker.compose.project']===project && v.Labels['com.docker.compose.volume']==='cs_private','Restore original C# volume')
      // 只读提取已登记私有卷。拒绝丢失或异库状态，不能用临时生成的密钥覆盖旧配置。
      const previous=query('run','--rm','--pull=never','--network','none','--entrypoint','sh',
        '--mount','type=volume,source='+volume+',target=/private,readonly',mysqlImage,'-ec',
        'cd /private; test ! -L runtime.json; test ! -L ca.pem; cat runtime.json; echo; cat ca.pem')
      const split=previous.indexOf('-----BEGIN CERTIFICATE-----')
      check(split>0 && previous.slice(split)===state('ca.pem').trim(),'C# CA mismatch')
      try { priorDoc=JSON.parse(previous.slice(0,split)) } catch { throw Error('Invalid private C# state') }
      const prior=priorDoc?.Runtime
      check(prior?.Database===id && prior.ServerUuid===uuid && prior.Account==='pwapp@'+source &&
        prior.AccessMode==='Daily' && prior.ConnectionString==='Server=mysql;Port=3306;Database='+id+
        ';User ID=pwapp;Password='+app.MYSQL_PASSWORD,'C# identity mismatch')
      keys={signing:prior.SigningKeyBase64,binding:prior.BindingKeyBase64}
    }
  }
  if (start && !legacy && (cs || active==='csharp-js')) {
    let saved
    try { saved=JSON.parse(state('csharp-keys.json')) } catch { throw Error('Invalid C# keys') }
    check(!keys || (keys.signing===saved.signing && keys.binding===saved.binding),'Restore matching C# keys')
    keys=saved
  }
  if (start && (cs || active==='csharp-js')) {
    check([keys?.signing,keys?.binding].every(v=>typeof v==='string' && /^[A-Za-z0-9+/]{43}=$/.test(v) && Buffer.from(v,'base64').toString('base64')===v) &&
      keys.signing!==keys.binding,'Restore C# keys')
  }
  check(pairs.includes(target),'Invalid Dev pair')
  const app=parseEnv(state('app.env'))
  if (!resume) {
    Object.assign(env,publish??bindings(cs,back,front,config,current,snapshot))
    const existing=cs && priorDoc?{
      [actions[0]]:priorDoc.Auth.SupervisorPermissionsJson,[actions[1]]:priorDoc.Auth.OperatorPermissionsJson,
      SCHEDULING_ADOPTED:String(priorDoc.Modules.Scheduling.Adopted),
      ACQUISITION_ADOPTED:String(priorDoc.Modules.Acquisition.Adopted)
    }:cs?{}:{...app,...current}
    opts=roleInputs(back,oldBack,existing,snapshot,cs,false,!create)
    if (cs) {
      const flags=select(['SCHEDULING_ADOPTED','ACQUISITION_ADOPTED'],back,oldBack,existing,snapshot)
      for (const [key,value] of Object.entries(flags)) check(['true','false'].includes(value),'Invalid '+key)
      Object.assign(opts,flags)
    }
    const path=join(dirs.front,'.env.docker.dev')
    const defaults=parseEnv(read(path+'.example'))
    const web=select(development,front,componentInput(path),current,snapshot,defaults)
    Object.assign(web,roleInputs(web,{},current,{},false,true))
    for (const [key,value] of Object.entries(web)) env['DEV_'+key]=value
    records[target]=snapshot
  } else opts=pythonActions({},app)
  env.DEV_SUPERVISOR=opts[actions[0]]||'[]'
  env.DEV_OPERATOR=opts[actions[1]]||'[]'
  compose.push('-f',(cs?'csharp-javascript':'python-typescript')+'/docker-compose.dev.yml')
  const model=JSON.parse(query(...compose,'config','--format','json'))
  check(model.name===project && model.networks.default.name===project+'_default' &&
    model.services.mysql.container_name===project+'-mysql' && model.volumes.tls.name===id+'-tls' &&
    model.services.backend.image===project+(cs?'-csharp':'-python')+':dev' &&
    model.services.frontend.image===project+(cs?'-javascript':'-typescript')+':dev','Unexpected Dev Compose project')
  if (mode==='volume') {
    const service=model.services.mysql
    const mounts=service.volumes.filter(m=>m.target==='/var/lib/mysql')
    check(model.volumes.mysql_data.external===true && model.volumes.mysql_data.name===project+'_mysql_data' &&
      service.labels['pw.mysql.volume']===project+'_mysql_data' && !service.labels['pw.mysql.path'] && !service.labels['pw.mysql.policy'] &&
      JSON.stringify(service.command)===JSON.stringify(mysqlCommand(true,false)) &&
      mounts.length===1 && mounts[0].type==='volume' && mounts[0].source==='mysql_data' && !mounts[0].read_only,
      'Unexpected Dev Compose volume')
  }
  if (modern) checkModel(model,project,env.PW_MYSQL_DIR,true)
  const overrides=cs?{}:model.services.backend.environment
  const ready=existsSync(file('ready'))
  const mysql=project+'-mysql'
  check(ready!==create,'Incomplete Dev. Preserve data, restore state and review migration evidence.')
  if (!ready) {
    check(!existsSync(file('identity.txt')),'Incomplete initialization. Keep Dev data and inspect migration.jsonl.')
    const image=id+'-backend:initial'
    maintenance=prepared.maintenance
    if (reuse) {
      check(model.services.mysql.image===mysqlImage,'Unexpected MySQL tag')
      guardPrepared(prepared,project,id,false)
    }
    for (const [role,ref] of Object.entries(prepared)) {
      if (role==='mysql') continue
      const tag=role==='maintenance'?image:project+'-'+role+':dev'
      check(!query('image','ls','-q',tag),'Unexpected Dev image collision')
      query('image','tag',ref,tag)
      check(inspect('image',tag).Id===ref,'Prepared image changed')
    }
    guard()
    validateSettings(maintenance,db,parseEnv(state('app.env')),overrides)
    guard()
    storage(site,project,true,null,mode,prepared.mysql,probe)
    guard()
    if (!existsSync(file('ca.pem'))) certificates({site,project,tls:id+'-tls',
      mysql:reuse?prepared.mysql:mysqlImage,maintenance:reuse?maintenance:image})
  } else validateSettings(maintenance,db,parseEnv(state('app.env')),overrides)
  if (!resume && !create && (action==='rebuild'||!query('image','ls','-q',project+(cs?'-csharp':'-python')+':dev') ||
      !query('image','ls','-q',project+(cs?'-javascript':'-typescript')+':dev'))) prepare(pair,platform,undefined,project)
  if (modern) {
    const current=registration(site,project)
    checkOwners(current.data,original,current.probe.caseMode==='insensitive')
  }
  // 先只创建，按实际 Image 检查后才启动，避免标签在 Compose 解析时被替换。
  function startPrepared(services) {
    guard()
    dc('create','--no-build','--pull','never','--no-recreate',...services)
    const verify=running=>{
      guard()
      for (const service of services) {
        const role={mysql:'mysql',backend:'python',frontend:'typescript'}[service]
        const node=inspect('container',service==='mysql'?mysql:project+'-'+service+'-1')
        if (service==='mysql' && !running) prepared.mysqlContainer=node.Id
        check(node.Id && (service!=='mysql' || node.Id===prepared.mysqlContainer) && node.Image===prepared[role] && node.Config.Labels['com.docker.compose.project']===project &&
          node.Config.Labels['com.docker.compose.service']===service &&
          (!running || node.State.Running && node.State.Health?.Status==='healthy'),'Unexpected prepared container '+service)
      }
    }
    verify(false)
    dc('start','--wait',...services)
    verify(true)
  }
  if (reuse) startPrepared(['mysql'])
  else if (ready) {
    check(inspect('container',mysql).Id===original,'Dev container changed')
    if (resume!=='enable') dc('start','--wait','mysql')
  } else dc('up','-d','--wait','--pull','never','--no-recreate','mysql')
  const node=inspect('container',mysql)
  if (reuse) check(node.Id===prepared.mysqlContainer && node.Image===prepared.mysql,'Unexpected prepared MySQL target')
  if (!legacy) validateMount(site,project,node)
  check(node.State.Running && node.State.Health?.Status==='healthy' && (!ready || original===node.Id),
    'Unexpected Dev MySQL start')
  const [uuid,version,value,filesystem]=query('exec',node.Id,'sh','-ec',
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NBe "SELECT @@server_uuid,@@version,@@lower_case_table_names,@@lower_case_file_system"').split('\t')
  check(version===policy.managed,'MySQL version changed')
  if (modern) checkCase(registration(site,project),uuid,value,filesystem)
  if (create) validateMount(site,project,node,uuid)
  guard()
  if (!ready) {
    const input=admin?`ADMIN_BOOTSTRAP_USERNAME=${admin.username}\nADMIN_BOOTSTRAP_PASSWORD='${admin.password}'\n`:''
    try {
      execFileSync(process.execPath,['init-db.mjs','init-dev','ts',site,uuid],
        {cwd,input,env:{...process.env,PW_INIT_IMAGES:reuse?JSON.stringify(prepared):''},stdio:['pipe','inherit','inherit']})
    } catch { throw Error('Dev initialization failed. Preserve the site for recovery.') }
    guard()
    save(file('ready'),uuid)
    guard()
  }
  check(read(file('ready'))===uuid,'Dev database UUID changed')
  const [database,expected,source]=read(file('identity.txt')).split(' ')
  check(database===id && expected===uuid,'Wrong Dev identity')
  const doc=cs?runtime({id,uuid,source,mode:'Daily'},parseEnv(read(file('app.env'))).MYSQL_PASSWORD,opts):null
  if (cs) {
    doc.Runtime.SigningKeyBase64=keys.signing
    doc.Runtime.BindingKeyBase64=keys.binding
  }
  // 登录只恢复既有服务，复用 up 的原库、凭据、TLS 和在线 UUID 检查。
  if (resume) {
    if (resume==='enable') return
    for (const service of ['backend','frontend']) dc('start','--wait',service)
    return dc('ps')
  }
  const apps=applications(project,active,query)
  // 同组合交给 Compose 按配置和镜像收敛。MySQL 已单独核验，C# 私有卷内容不计入 Compose 配置。
  if (action==='up' && active===target && apps.length===2 &&
      (!cs || isDeepStrictEqual(priorDoc,doc))) {
    dc('up','-d','--wait','--no-build','--no-deps','backend','frontend')
  } else {
    dc('rm','-sf','frontend','backend')
    save(file('pair'),target)
    if (cs) {
      dc('create','--no-build','--no-recreate','backend')
      const input=JSON.stringify(doc)+'\n'+read(file('ca.pem'))
      try {
        execFileSync('docker',['run','--rm','-i','--network','none','--user','0','--entrypoint','sh',
          '-v',project+'_cs_private:/private','-v',project+'_cs_logs:/logs',project+'-csharp:dev','-ec',
          'umask 077; IFS= read -r config; printf %s "$config" > /private/runtime.json; cat > /private/ca.pem; chmod 400 /private/*; chmod 700 /private /logs; chown -R app:app /private /logs'],
          {input,stdio:'pipe'})
      } catch { throw Error('Could not prepare C# Dev credentials') }
    }
    if (reuse) startPrepared(['backend','frontend'])
    else dc('up','-d','--wait','--no-build','--no-recreate','backend','frontend')
  }
  if (!cs) {
    const previous=state('app.env')
    const updated=saveDevGrants(previous,opts)
    if (updated!==previous) save(file('app.env'),updated)
  }
  save(file('component-env.json'),records)
  dc('ps')
}
try { main() } catch (e) { console.error(e.message); process.exitCode=1 }
