// 两套 Dev 共用一个私有 Compose 项目。源码与生产配置不参与选库。
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {copyFileSync,existsSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {parseEnv} from 'node:util'
import {composePath,exclusive,mysqlCommand,checkOwners,checkCase,checkModel,verifyRunning} from './bind.mjs'
import {localEngine,prepare} from './prepare.mjs'
import {root,prepareRoot,directory,storage,storageMode,checkBind,freePorts,dataMount,registration,control,validateMount,image as mysqlImage,policy} from './storage.mjs'
import {buildSource,check,read,save,inspect} from './windows/common.mjs'
import {certificates,runtime} from './windows/csharp.mjs'

const cwd=import.meta.dirname
const old=resolve(cwd,'../../.local/pw-dev')
let site=join(root,'dev')
const file=name=>join(site,name)
const [action,pair,...args]=process.argv.slice(2)
const pairs=['python-ts','csharp-js']
const usage='node dev.mjs create python-ts|csharp-js [--storage volume|bind]  |  up|switch|rebuild python-ts|csharp-js  |  stop  |  status  |  logs'
const envFile=path=>parseEnv(read(existsSync(path)?path:path+'.example'))
function run(cmd,args,env=process.env,io='inherit') {
  try {
    return execFileSync(cmd,args,{cwd,env,stdio:io,encoding:'utf8'})?.trim()
  } catch {
    throw Error(cmd+' '+args[0]+' failed')
  }
}

// 原卷入口只允许启动已存在的同一容器，不能由 Compose 补建或猜测原挂载。
function verifyTarget({id,project,source,uuid,db,ca,query,legacy,diagnostic=false}) {
  const mysql=project+'-mysql',data=project+'_mysql_data',tls=id+'-tls',net=project+'_default'
  const node=inspect('container',mysql),image=inspect('image',mysqlImage)
  const network=inspect('network',net)
  const owned=item=>item.Labels?.['com.docker.compose.project']===project
  const record=legacy?null:registration(site,project)
  const expected=mysqlCommand(true,record?.mode==='bind')
  check(node.Name==='/'+mysql && owned(node.Config) && node.Config.Labels['com.docker.compose.service']==='mysql' &&
    node.Image===image.Id && node.Config.Image===mysqlImage &&
    JSON.stringify(node.Config.Entrypoint)===JSON.stringify(image.Config.Entrypoint) &&
    JSON.stringify(node.Config.Cmd)===JSON.stringify(expected) && !Object.keys(node.HostConfig.PortBindings||{}).length &&
    !node.HostConfig.PublishAllPorts && !Object.values(node.NetworkSettings.Ports||{}).some(v=>v?.length) &&
    ['MYSQL_DATABASE='+id,'MYSQL_ROOT_PASSWORD='+db.MYSQL_ROOT_PASSWORD,'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai']
      .every(value=>node.Config.Env.includes(value)) &&
    (diagnostic || node.State.Status==='running' && node.State.Health?.Status==='healthy' ||
     node.State.Status==='exited' && node.State.ExitCode===0 && !node.State.OOMKilled),'Restore the original Dev MySQL container')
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
  const mount=legacy?'type=volume,source='+data+',target=/data,readonly':dataMount(record)
  if (diagnostic) {
    if (uuid) query('run','--rm','--pull=never','--network','none','--entrypoint','sh','--mount',mount,
      image.Id,'-ec','test ! -L /data/auto.cnf; grep -Fxq "server-uuid=$1" /data/auto.cnf','sh',uuid)
    return node
  }
  verifyRunning(record,node)
  const anchor=query('run','--rm','--pull=never','--network','none','--entrypoint','sh',
    '--mount',mount,
    '--mount','type=volume,source='+tls+',target=/tls,readonly',image.Id,'-ec',
    'test -s /data/mysql.ibd; grep -Fxq "server-uuid=$1" /data/auto.cnf; cd /tls; '+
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
  const start=['create','up','switch','rebuild'].includes(action)
  if (!(start && pairs.includes(pair) && (action==='create'||!args.length) ||
      ['stop','status','logs'].includes(action) && process.argv.length===3)) {
    console.log(usage)
    if (action) process.exitCode=2
    return
  }
  const requested=action==='create'?storageMode(args):null
  const platform=localEngine()
  const init=(...args)=>run(process.execPath,['init-db.mjs',args[0],'ts',site,...args.slice(1)])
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
  const work=()=>operate(start,create,legacy,requested,platform,init)
  return legacy?work():exclusive(site,work)
}

function operate(start,create,legacy,requested,platform,init) {
  let prepared,probe
  if (create) {
    check(!legacy && !lstatSync(site,{throwIfNoEntry:false}),'Dev already exists. Use up or recover the original Dev.')
    const settings=envFile(join(cwd,'.env.dev'))
    freePorts(settings.DEV_BIND_IP||'127.0.0.1',pair==='python-ts'?
      [settings.DEV_BACKEND_HOST_PORT||'8000',settings.DEV_FRONTEND_HOST_PORT||'5191']:
      [settings.DEV_CSHARP_HOST_PORT||'18108',settings.DEV_JS_HOST_PORT||'5190'])
    if (requested==='bind') checkOwners(file('mysql'),null,true)
    prepared=prepare(pair,platform)
    if (requested==='bind') probe=checkBind(prepared.mysql)
    init('prepare')
    save(file('csharp-keys.json'),{signing:randomBytes(32).toString('base64'),binding:randomBytes(32).toString('base64')})
  } else {
    check(existsSync(site),'Missing Dev state. Restore it. Only a new site may use create.')
    if (!legacy) directory(root,false,start)
    directory(site,false,start)
  }
  const state=name=>{
    const st=lstatSync(file(name))
    check(st.isFile() && st.nlink===1,'Missing or linked private state')
    return read(file(name))
  }
  const db=parseEnv(state('db.env'))
  const id=db.MYSQL_DATABASE,project=id+'db'
  check(/^pw[a-f0-9]{12}$/.test(id) && db.COMPOSE_PROJECT_NAME===project,'Invalid Dev project')
  const present=name=>!!lstatSync(file(name),{throwIfNoEntry:false})
  const active=present('pair')?state('pair').trim():null
  if (!start) {
    const record=legacy?null:registration(site,project)
    const ready=present('ready')?state('ready'):null
    const identity=present('identity.txt')?state('identity.txt').trim().split(' '):null
    check(/^[a-f0-9]{64}$/.test(db.MYSQL_ROOT_PASSWORD) &&
      (!present('pair') || pairs.includes(active)) && (!present('ready') || /^[a-f0-9-]{36}$/.test(ready)) &&
      (!active || (pairs.includes(active) && ready)) && (!ready || identity) &&
      (!legacy || identity) && (!identity || (identity.length===4 && identity[0]===id &&
        /^[a-f0-9-]{36}$/.test(identity[1]) && /^\d+(\.\d+){3}\/\d+$/.test(identity[2]) &&
        (!ready || identity[1]===ready) && (legacy || record.uuid===identity[1]))),
      'Restore the matching Dev identity before control')
    const query=(...args)=>run('docker',args,process.env,'pipe')
    const mysql=verifyTarget({id,project,db,legacy,query,source:identity?.[2],uuid:identity?.[1]||record?.uuid,diagnostic:true})
    return control(action,[...applications(project,active,query),mysql])
  }
  const config=envFile(join(cwd,'.env.dev'))
  const shell=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^COMPOSE_/i.test(key)))
  const env={...shell,COMPOSE_DISABLE_ENV_FILE:'1',PW_SOURCE:buildSource(),
    MYSQL_DATABASE:id,MYSQL_ROOT_PASSWORD:db.MYSQL_ROOT_PASSWORD,DEV_APP_FILE:composePath(file('app.env'))}
  for (const key of Object.keys(parseEnv(read(join(cwd,'.env.dev.example'))))) env[key]=config[key]||''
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
  const target=pair||active
  const cs=target==='csharp-js'
  let opts,keys,original,maintenance,webTemplate
  if (start && !create) {
    const [database,uuid,source,runner,...extra]=state('identity.txt').trim().split(' ')
    const app=parseEnv(state('app.env'))
    check(!extra.length && /^sha256:[a-f0-9]{64}$/.test(runner) &&
      /^[a-f0-9]{64}$/.test(db.MYSQL_ROOT_PASSWORD) && /^[a-f0-9]{64}$/.test(app.JWT_SECRET_KEY) &&
      app.API_V1_PREFIX==='/api/v1' &&
      app.MYSQL_HOST==='mysql' && app.MYSQL_PORT==='3306' && app.MYSQL_USER==='pwapp' &&
      app.MYSQL_ENABLED==='True' && app.API_PERMISSION_MODE==='actions' && app.ADMIN_BOOTSTRAP_ENABLED==='False' &&
      pairs.includes(active) && uuid===state('ready') && database===id && app.MYSQL_DATABASE===id &&
      /^[0-9a-f]{48}$/.test(app.MYSQL_PASSWORD) && /^[0-9a-f-]{36}$/.test(uuid) &&
      /^\d+(\.\d+){3}\/\d+$/.test(source) && state('ca.pem').includes('BEGIN CERTIFICATE') &&
      inspect('volume',id+'-tls').Labels['pw.site']===project,'Restore Dev identity, credentials and TLS')
    maintenance=runner
    original=verifyTarget({id,project,source,uuid,db,ca:state('ca.pem'),query,legacy})
    if (!legacy) storage(site,project,false,uuid,mode)
    applications(project,active,query)
    const hasPrivate=legacy?cs || active==='csharp-js':
      active==='csharp-js' || query('volume','ls','--filter','name=^'+project+'_cs_private$','--format','{{.Name}}')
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
      let prior
      try { prior=JSON.parse(previous.slice(0,split)).Runtime } catch { throw Error('Invalid private C# state') }
      check(prior?.Database===id && prior.ServerUuid===uuid && prior.Account==='pwapp@'+source &&
        prior.AccessMode==='Daily' && prior.ConnectionString==='Server=mysql;Port=3306;Database='+id+
        ';User ID=pwapp;Password='+app.MYSQL_PASSWORD,'C# identity mismatch')
      keys={signing:prior.SigningKeyBase64,binding:prior.BindingKeyBase64}
    }
  }
  if (start && !legacy) {
    let saved
    try { saved=JSON.parse(state('csharp-keys.json')) } catch { throw Error('Invalid C# keys') }
    check(!keys || (keys.signing===saved.signing && keys.binding===saved.binding),'Restore matching C# keys')
    keys=saved
  }
  if (start && (cs || !legacy || active==='csharp-js')) {
    check([keys?.signing,keys?.binding].every(v=>typeof v==='string' && /^[A-Za-z0-9+/]{43}=$/.test(v) && Buffer.from(v,'base64').toString('base64')===v) &&
      keys.signing!==keys.binding,'Restore C# keys')
  }
  if (target) {
    check(pairs.includes(target),'Invalid Dev pair')
    const front=cs?'javascript':'typescript',back=cs?'csharp':'python'
    const fe=resolve(cwd,'../frontend-'+front+'/.env.docker.dev')
    if (start && !existsSync(fe)) webTemplate=fe
    env.DEV_WEB_FILE=composePath(existsSync(fe)?fe:fe+'.example')
    opts=envFile(resolve(cwd,'../backend-'+back+'/.env.docker.dev'))
    env.DEV_SUPERVISOR=opts.SUPERVISOR_API_PERMISSIONS_JSON||'[]'
    env.DEV_OPERATOR=opts.OPERATOR_API_PERMISSIONS_JSON||'[]'
    env.DEV_SCHEDULING=opts.SCHEDULING_ADOPTED||'false'
    compose.push('-f',back+'-'+front+'/docker-compose.dev.yml')
  }
  const model=JSON.parse(query(...compose,'config','--format','json'))
  if (modern) checkModel(model,project,env.PW_MYSQL_DIR,true)
  const overrides=cs?{}:model.services.backend.environment
  const ready=existsSync(file('ready'))
  const mysql=project+'-mysql'
  check(ready!==create,'Incomplete Dev. Preserve data, restore state and review migration evidence.')
  if (!ready) {
    check(!existsSync(file('identity.txt')),'Incomplete initialization. Keep Dev data and inspect migration.jsonl.')
    const image=id+'-backend:initial'
    maintenance=prepared.maintenance
    for (const [role,ref] of Object.entries(prepared)) {
      if (role==='mysql') continue
      const tag=role==='maintenance'?image:project+'-'+role+':dev'
      check(!query('image','ls','-q',tag),'Unexpected Dev image collision')
      query('image','tag',ref,tag)
      check(inspect('image',tag).Id===ref,'Prepared image changed')
    }
    validateSettings(maintenance,db,parseEnv(state('app.env')),overrides)
    storage(site,project,true,null,mode,prepared.mysql,probe)
    if (!existsSync(file('ca.pem'))) certificates({site,project,tls:id+'-tls',mysql:mysqlImage,maintenance:image})
  } else validateSettings(maintenance,db,parseEnv(state('app.env')),overrides)
  if (webTemplate) {
    copyFileSync(webTemplate+'.example',webTemplate)
    env.DEV_WEB_FILE=composePath(webTemplate)
  }
  if (modern) {
    const current=registration(site,project)
    checkOwners(current.data,original,current.probe.caseMode==='insensitive')
  }
  if (ready) {
    check(inspect('container',mysql).Id===original,'Dev container changed')
    dc('start','--wait','mysql')
  } else dc('up','-d','--wait','--pull','never','--no-recreate','mysql')
  const node=inspect('container',mysql)
  if (!legacy) validateMount(site,project,node)
  check(node.State.Running && node.State.Health?.Status==='healthy' && (!ready || original===node.Id),
    'Unexpected Dev MySQL start')
  const [uuid,version,value,filesystem]=query('exec',node.Id,'sh','-ec',
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NBe "SELECT @@server_uuid,@@version,@@lower_case_table_names,@@lower_case_file_system"').split('\t')
  check(version===policy.managed,'MySQL version changed')
  if (modern) checkCase(registration(site,project),uuid,value,filesystem)
  if (create) validateMount(site,project,node,uuid)
  if (!ready) {
    init('init-dev',uuid)
    save(file('ready'),uuid)
  }
  check(read(file('ready'))===uuid,'Dev database UUID changed')
  const [database,expected,source]=read(file('identity.txt')).split(' ')
  check(database===id && expected===uuid,'Wrong Dev identity')
  const doc=cs?runtime({id,uuid,source,mode:'Daily'},parseEnv(read(file('app.env'))).MYSQL_PASSWORD,opts):null
  if (cs) {
    doc.Runtime.SigningKeyBase64=keys.signing
    doc.Runtime.BindingKeyBase64=keys.binding
  }
  if (!create && (action==='rebuild'||!query('image','ls','-q',project+(cs?'-csharp':'-python')+':dev') ||
      !query('image','ls','-q',project+(cs?'-javascript':'-typescript')+':dev'))) dc('build','backend','frontend')
  // 先完成构建，再关闭原应用。切换不执行 down，不重建网络和数据库。
  applications(project,active,query)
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
  dc('up','-d','--wait','--no-build','--no-recreate','backend','frontend')
  console.log(target,'admin password file:',file('initial-admin.txt'))
  dc('ps')
}
try { main() } catch (e) { console.error(e.message); process.exitCode=1 }
