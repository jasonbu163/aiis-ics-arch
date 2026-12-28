// 新独立开发库，旧命名卷仍使用原始 Compose。不会执行应用迁移。
import {unusedProject} from './lib/project.mjs'
import {lstatSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseEnv} from 'node:util'
import {composePath,exclusive,mysqlCommand,checkOwners,checkCase,checkModel} from './lib/bind.mjs'
import {localEngine,prepare} from './lib/prepare.mjs'
import {root,prepareRoot,directory,storage,storageMode,freePorts,dataMount,checkBind,policy,image,privateText,registration,validateMount} from './lib/storage.mjs'
import {check,docker,hex,inspect} from './windows/common.mjs'

function loopback(ports,port) {
  const list=ports?.['3306/tcp']
  return Object.values(ports||{}).filter(v=>v?.length).length===1 && list?.length===1 &&
    list[0].HostIp==='127.0.0.1' && list[0].HostPort===port
}

const defaultDatabase='aiis_ics_architecture'
function validDatabase(name) {
  return typeof name==='string' && /^[a-z][a-z0-9_]{0,63}$/.test(name) &&
    !['mysql','sys','information_schema','performance_schema'].includes(name)
}

function validProject(project,state) {
  return /^pw[a-f0-9]{12}db$/.test(project) ||
    (state?.project===project && ['bind','volume'].includes(state.mode) &&
      project==='aiis-ics-arch-database-only-'+state.mode && !state.pending && Boolean(state.uuid && state.network))
}

function registered(site,vars) {
  const state=registration(site,vars.COMPOSE_PROJECT_NAME)
  check((Object.hasOwn(state,'database')?state.database:defaultDatabase)===vars.MYSQL_DATABASE,
    'Database registration mismatch')
  return state
}

function target(site,vars,diagnostic=false,expected) {
  const project=vars.COMPOSE_PROJECT_NAME,port=vars.MYSQL_HOST_PORT
  const node=inspect('container',project+'-mysql'),meta=inspect('image',image)
  check(node.Id && (!expected||node.Id===expected),'Unexpected container ID')
  validateMount(site,project,node)
  const config=node.Config
  const modern=registered(site,vars).mode==='bind'
  check(docker(['ps','-a','--filter','label=com.docker.compose.project='+project,'--format','{{.Names}}'])===project+'-mysql' &&
    node.Image===meta.Id && config.Image===image && node.Mounts.length===1 &&
    JSON.stringify(config.Cmd)===JSON.stringify(modern?mysqlCommand(false,true):meta.Config.Cmd) &&
    JSON.stringify(config.Entrypoint)===JSON.stringify(meta.Config.Entrypoint) &&
    config.Env.filter(v=>v.split('=',1)[0]==='MYSQL_DATABASE').length===1 &&
    ['MYSQL_DATABASE='+vars.MYSQL_DATABASE,'MYSQL_ROOT_PASSWORD='+vars.MYSQL_ROOT_PASSWORD,
      'MYSQL_ROOT_HOST=localhost','TZ=Asia/Shanghai'].every(value=>config.Env.includes(value)) &&
    !node.HostConfig.PublishAllPorts && loopback(node.HostConfig.PortBindings,port) &&
    (!node.State.Running || loopback(node.NetworkSettings.Ports,port)) &&
    (diagnostic || (node.State.Status==='running' && node.State.Health?.Status==='healthy') ||
      (node.State.Status==='exited' && node.State.ExitCode===0 && !node.State.OOMKilled)),
    'Restore original database-only container, configuration and loopback port')
  return node
}

// 固定查询，库名仅作为单独的客户端参数。UUID 冲突与普通查询失败分别处理。
function verify(node,vars,state) {
  let row
  try {
    row=docker(['exec',node.Id,'sh','-ec',
      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket --connect-timeout=5 -uroot --database "$1" -NBe "SELECT @@server_uuid,DATABASE(),@@version,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),@@lower_case_table_names,@@lower_case_file_system"',
      'sh',vars.MYSQL_DATABASE],{timeout:15000}).split('\t')
  } catch { return {} }
  const [uuid,name,version,offset,value,filesystem]=row
  if (/^[a-f0-9-]{36}$/.test(uuid) && state.uuid && state.uuid!==uuid) return {conflict:true}
  if (row.length!==6 || name!==vars.MYSQL_DATABASE || version!==policy.managed || offset!=='28800') return {}
  try { checkCase(state,uuid,value,filesystem) } catch { return {} }
  return {uuid}
}

function guard(state) {
  if (state.uuid) docker(['run','--rm','--network','none','--mount',
    dataMount(state),'--entrypoint','sh',state.id,'-ec',
    'test ! -L /data/auto.cnf; grep -Fxq "server-uuid=$1" /data/auto.cnf','sh',state.uuid])
}

function stop(site,vars,state,id) {
  try {
    guard(state)
    const node=target(site,vars,true,id)
    check(node.State.Running && registered(site,vars).uuid===state.uuid,'Instance changed')
  } catch {
    console.error('Stop withheld: verify ownership manually')
    return false
  }
  try {
    docker(['stop','--timeout','-1',id],{timeout:120000})
  } catch { /* 客户端退出不代表服务端已停，仍检查同一实例。 */ }
  try {
    const [end]=JSON.parse(docker(['container','inspect',id],{timeout:10000}))
    check(end.Id===id && end.State.Running===false && end.State.Status==='exited' &&
      end.State.ExitCode===0 && !end.State.OOMKilled,'Normal exit not confirmed')
    console.log('Normal stop confirmed')
    return true
  } catch {
    console.error('Stop unconfirmed: inspect manually')
    return false
  }
}

function main([action,...args]) {
  if (!['create','up','stop','status','rebuild'].includes(action) ||
      action!=='create' && args.length) {
    console.log('node database-only.mjs create [PORT] [--storage volume|bind] [--database NAME] | up | stop | status | rebuild')
    if (action===undefined) console.log('Create only: NAME defaults to aiis_ics_architecture. Use 1-64 lowercase ASCII letters, digits or underscores, starting with a letter. System schemas are reserved.')
    if (action!==undefined) process.exitCode=2
    return
  }
  const port=args.length && !args[0].startsWith('--')?args.shift():'3307'
  check(/^[1-9]\d{3,4}$/.test(port) && +port>=1024 && +port<=65535,'Invalid port')
  let database=defaultDatabase
  const index=args.indexOf('--database')
  if (index!==-1) {
    check(index%2===0 && validDatabase(args[index+1]),'Invalid database option')
    database=args.splice(index,2)[1]
  }
  const requested=action==='create'?storageMode(args):null
  const platform=localEngine()
  const site=join(root,'database-only'),file=join(site,'db.env')
  const create=action==='create'
  if (create) prepareRoot()
  else {
    directory(root,false,!['status','stop'].includes(action))
    directory(site,false,!['status','stop'].includes(action))
  }
  return exclusive(site,()=>operate(site,file,action,port,requested,platform,create,database))
}

function operate(site,file,action,port,requested,platform,create,database) {
  let prepared,probe
  if (create) {
    check(!lstatSync(site,{throwIfNoEntry:false}),'New site required')
    freePorts('127.0.0.1',[port])
    if (requested==='bind') checkOwners(join(site,'mysql'),null,true)
    unusedProject('aiis-ics-arch-database-only-'+requested)
    prepared=prepare(null,platform)
    if (requested==='bind') probe=checkBind(prepared.mysql)
    directory(site,true)
    writeFileSync(file,`COMPOSE_PROJECT_NAME=aiis-ics-arch-database-only-${requested}
MYSQL_DATABASE=${database}
MYSQL_ROOT_PASSWORD=${hex(32)}
MYSQL_HOST_PORT=${port}
`,{flag:'wx',mode:0o600})
  }
  const diagnostic=action==='stop'||action==='status'
  directory(root,false,!diagnostic)
  directory(site,false,!diagnostic)
  const text=privateText(file)
  const vars=parseEnv(text)
  const lines=text.replace(/\r?\n$/,'').split(/\r?\n/)
  check(lines.length===4 && Object.entries(vars).every(([key,value])=>lines.includes(key+'='+value)),
    'Invalid private configuration')
  const project=vars.COMPOSE_PROJECT_NAME,name=project+'-mysql'
  check(Object.keys(vars).length===4 &&
    validDatabase(vars.MYSQL_DATABASE) && /^[a-f0-9]{64}$/.test(vars.MYSQL_ROOT_PASSWORD) &&
    /^[1-9]\d{3,4}$/.test(vars.MYSQL_HOST_PORT) && +vars.MYSQL_HOST_PORT>=1024 && +vars.MYSQL_HOST_PORT<=65535,
    'Invalid database registration')
  const state=create?null:registered(site,vars)
  check(create?project==='aiis-ics-arch-database-only-'+requested:validProject(project,state),'Invalid database project')
  if (create) check(vars.MYSQL_DATABASE===database,'Create configuration changed')
  else check(diagnostic||!state.pending,'Incomplete registration')
  const original=create?null:target(site,vars,diagnostic)
  if (diagnostic && (action==='status'||!original.State.Running)) guard(state)
  if (original?.State.Running) {
    const result=verify(original,vars,state)
    console.log(result.uuid?'SQL verified':'SQL verification failed')
    if (result.conflict) {
      console.error('UUID conflict: stop withheld, inspect manually')
      throw Error('UUID conflict')
    }
    if (action==='stop') check(stop(site,vars,state,original.Id),'Stop failed')
    else if (!diagnostic) check(target(site,vars,false,original.Id).State.Running,'Instance stopped')
    check(result.uuid,'Preflight failed')
  } else if (diagnostic) {
    console.log('Not running: SQL not checked')
    if (action==='stop') {
      const {State}=target(site,vars,true,original.Id)
      const clean=!State.Running && State.Status==='exited' && State.ExitCode===0 && !State.OOMKilled
      console.log(clean?'Already stopped normally':'Stop unconfirmed: inspect manually')
      check(clean,'Stop unconfirmed')
    }
  }
  if (diagnostic) {
    if (action==='status') {
      const {State}=target(site,vars,true,original.Id)
      check(State.Running===original.State.Running,'Instance state changed')
      console.log(State.Status,State.Running?State.Health?.Status||'':'',state.pending?'pending':'')
    }
    return
  }
  const mode=requested||state.mode||'bind'
  const modern=create?mode==='bind':state.mode==='bind'
  const shell=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^COMPOSE_/i.test(key)))
  const env={...shell,...vars,COMPOSE_DISABLE_ENV_FILE:'1',PW_MYSQL_DIR:composePath(join(site,'mysql'))}
  if (modern) env.PW_MYSQL_COMMAND=mysqlCommand(false,true).join(' ')
  const compose=(...args)=>docker(['compose','-p',project,'-f','docker-compose.database-only.yml',
    '-f','docker-compose.database-only.bind.yml','-f','docker-compose.'+mode+'.yml',...(modern?['-f','docker-compose.bind-case.yml']:[]),...args],{env,cwd:import.meta.dirname})
  const model=JSON.parse(compose('config','--format','json'))
  if (modern) checkModel(model,project,env.PW_MYSQL_DIR,false)
  const service=model.services.mysql,mount=service.volumes[0],published=service.ports[0]
  check(model.name===project && service.container_name===name && service.image===image && (modern||!service.command) &&
    !service.entrypoint && Object.keys(service.networks).join()==='default' && model.networks.default.name===project+'_default' &&
    service.volumes.length===1 && mount.type===mode && mount.target==='/var/lib/mysql' && !mount.read_only &&
    (mode==='volume'?mount.source==='mysql_data' && model.volumes.mysql_data.external===true &&
      service.labels['pw.mysql.volume']===project+'_mysql_data' && !service.labels['pw.mysql.path'] &&
      !service.labels['pw.mysql.policy'] && model.volumes.mysql_data.name===project+'_mysql_data':
      composePath(mount.source)===env.PW_MYSQL_DIR && mount.bind?.create_host_path===false) &&
    service.ports.length===1 && published.target===3306 && published.protocol==='tcp' &&
    published.host_ip==='127.0.0.1' && published.published===vars.MYSQL_HOST_PORT &&
    service.environment.MYSQL_DATABASE===vars.MYSQL_DATABASE && service.environment.MYSQL_ROOT_PASSWORD===vars.MYSQL_ROOT_PASSWORD &&
    service.environment.TZ==='Asia/Shanghai' && service.environment.MYSQL_ROOT_HOST==='localhost',
    'Unexpected database-only Compose configuration')
  storage(site,project,create,state?.uuid,mode,prepared?.mysql,probe,create?database:undefined)
  const current=registered(site,vars)
  if (modern) checkOwners(current.data,original?.Id,current.probe.caseMode==='insensitive')
  check(create?current.pending:current.uuid===state.uuid,'Registration changed')
  if (original) check(target(site,vars,false,original.Id).State.Running===original.State.Running,'Instance state changed')
  let started=false
  try {
    if (action==='up') compose('start','--wait','mysql')
    else compose('up','-d','--wait','--pull','never',create?'--no-recreate':'--force-recreate','mysql')
    started=true
  } catch { console.error('Start failed: checking ownership') }
  const node=target(site,vars,true,action==='up'?original.Id:undefined)
  check(node.State.Running && (action!=='rebuild'||node.Id!==original.Id),'Unexpected start result')
  const result=verify(node,vars,current)
  if (result.conflict) {
    console.error('SQL UUID conflict: stop withheld, inspect manually')
    throw Error('UUID conflict')
  }
  try {
    check(started && result.uuid,'Start verification failed')
    const end=target(site,vars,false,node.Id)
    check(end.State.Running && registered(site,vars).uuid===current.uuid,'Instance changed')
    validateMount(site,project,end,result.uuid)
    console.log('Start and SQL verified')
  } catch {
    console.error(result.uuid?'Start verification failed':'SQL verification failed')
    if (action!=='up'||!original.State.Running) stop(site,vars,current,node.Id)
    throw Error('Verification failed')
  }
}
try {main(process.argv.slice(2))} catch { console.error('Database-only operation failed. Verify ownership. Use the original site for occupied resources.'); process.exitCode=1 }
