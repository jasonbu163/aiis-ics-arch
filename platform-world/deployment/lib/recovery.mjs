// 仅已登记 Linux Desktop 站点进入此路径。恢复永不调用 Compose 或按名称启动。
import {spawnSync} from 'node:child_process'
import {lstatSync,realpathSync,unlinkSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {isIPv4} from 'node:net'
import {userInfo} from 'node:os'
import {parseEnv,isDeepStrictEqual as equal} from 'node:util'
import {check,digest,hash,hex,pause,read,save} from '../windows/common.mjs'
import {pythonActions,pythonApplication} from '../windows/permissions.mjs'
import {exclusive,identity,matchesSource,mysqlCommand} from './bind.mjs'
import {directory,freePorts,image,policy,privateText,registration,root} from './storage.mjs'
import {siteProjects} from './project.mjs'
import {recoveryEngine,sameDevEndpoint,stoppedDev} from './engine.mjs'
import {entryStatus,paths,setEntry,validPaths} from './autostart.mjs'

const cwd=resolve(import.meta.dirname,'..'),site=join(root,'dev')
const file=name=>join(site,name),state=name=>privateText(file(name))
const present=path=>!!lstatSync(path,{throwIfNoEntry:false})
const record=file('recovery.json'),services=['mysql','backend','frontend']
const sha=/^sha256:[a-f0-9]{64}$/,full=/^[a-f0-9]{64}$/
const labels='com.docker.compose.'
const requireMatch=ok=>check(ok,'Identity mismatch')
const home=()=>userInfo().homedir
const local=()=>({site,uid:process.getuid(),home:home(),inode:identity(site),tree:identity(cwd)})
function load() {
  if (!present(record)) return null
  const {data,checksum}=JSON.parse(state('recovery.json'))
  requireMatch(checksum===digest(data) && equal(data.local,local()) && data.version===1 &&
    ['auto','manual','off'].includes(data.mode) && typeof data.run==='boolean' &&
    (data.autoBlocked===undefined || typeof data.autoBlocked==='boolean') &&
    data.paths.key===hash(site+'\n'+process.getuid()))
  return data
}
function persist(data) {
  save(record,{data,checksum:digest(data)})
}

function inputs() {
  const db=parseEnv(state('db.env')),app=parseEnv(state('app.env')),compose=parseEnv(state('compose.env'))
  const project=db.COMPOSE_PROJECT_NAME,id=db.MYSQL_DATABASE
  siteProjects(id,project,compose.COMPOSE_PROJECT_NAME,true)
  const storage=registration(site,project)
  const [database,uuid,subnet,runner,...extra]=state('identity.txt').trim().split(' ')
  const ca=state('ca.pem').trim(),pair=state('pair').trim(),keys=JSON.parse(state('csharp-keys.json'))
  requireMatch(storage.mode==='volume' && !storage.pending && database===id && storage.uuid===uuid &&
    uuid===state('ready') && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(uuid) &&
    /^\d+(\.\d+){3}\/\d+$/.test(subnet) && !extra.length && sha.test(runner) &&
    compose.PW_DB_NETWORK===project+'_default' && compose.PW_BACKEND_IMAGE===id+'-backend:initial' &&
    compose.PW_PRIVATE_VOLUME===id+'-profiles' && compose.PW_ENV_FILE===file('app.env') &&
    full.test(db.MYSQL_ROOT_PASSWORD) && full.test(app.JWT_SECRET_KEY) && app.API_V1_PREFIX==='/api/v1' &&
    app.MYSQL_HOST==='mysql' && app.MYSQL_PORT==='3306' && app.MYSQL_USER==='pwapp' &&
    app.MYSQL_ENABLED==='True' && app.ADMIN_BOOTSTRAP_ENABLED==='False' && app.MYSQL_DATABASE===id &&
    /^[a-f0-9]{48}$/.test(app.MYSQL_PASSWORD) && ca.includes('BEGIN CERTIFICATE') &&
    [keys.signing,keys.binding].every(v=>/^[A-Za-z0-9+/]{43}=$/.test(v) && Buffer.from(v,'base64').toString('base64')===v) &&
    keys.signing!==keys.binding && ['python-ts','csharp-js'].includes(pair))
  const fixed=digest(['db.env','compose.env','identity.txt','ready','storage.json','ca.pem','csharp-keys.json'].map(state))
  return {db,app,project,id,storage,runner,uuid,subnet,ca,pair,fixed,settings:hash(state('app.env'))}
}

function client(p) {
  requireMatch(validPaths(p) && process.env.HOME===home() &&
    !Object.keys(process.env).some(k=>/^(DOCKER_(HOST|CONFIG|TLS.*|CERT_PATH|API_VERSION|DEFAULT_PLATFORM)|BUILDKIT_HOST|BUILDX_BUILDER)$/.test(k) && process.env[k]) &&
    (!process.env.DOCKER_CONTEXT || process.env.DOCKER_CONTEXT==='desktop-linux'))
  const socket=join(home(),'.docker/desktop/docker.sock')
  const env={HOME:home(),PATH:[dirname(p.node),dirname(p.docker),'/usr/bin','/bin'].join(':')}
  function call(args,input,timeout=15000) {
    const r=spawnSync(p.docker,args,{cwd,env,input,encoding:'utf8',timeout,killSignal:'SIGKILL',maxBuffer:8*1024*1024})
    check(r.status===0,'Docker unavailable or operation failed')
    return r.stdout.trim()
  }
  function engine() {
    const st=lstatSync(socket)
    requireMatch(st.isSocket() && st.uid===process.getuid() && realpathSync.native(socket)===socket)
    return recoveryEngine((...args)=>call(args,undefined,5000))
  }
  const run=(args,input,timeout)=>call(['--context','desktop-linux',...args],input,timeout)
  const inspect=(kind,name)=>JSON.parse(run([kind,'inspect',name]))[0]
  return {engine,run,inspect}
}

function refs(project,pair) {
  return [image,...(pair==='python-ts'?['python','typescript']:['csharp','javascript']).map(role=>project+'-'+role+':dev')]
}
// Compose 必须提供本服务名。Docker 可在创建、启动间自动增减本容器名或短 ID，不能冒用其他名称。
function endpointNames(node,link) {
  const service=node.Config.Labels[labels+'service']
  const own=new Set([service,node.Name.slice(1),node.Id.slice(0,12)])
  requireMatch((!node.Config.Hostname || own.has(node.Config.Hostname)) &&
    Array.isArray(link.Aliases) && link.Aliases.includes(service) && link.Aliases.every(name=>own.has(name)) && !link.Links?.length &&
    (link.DNSNames==null || Array.isArray(link.DNSNames) && link.DNSNames.every(name=>own.has(name))))
}
function fingerprint(node) {
  const networks=Object.entries(node.NetworkSettings.Networks).map(([name,link])=>{
    endpointNames(node,link)
    return [name,link.NetworkID]
  }).sort()
  return {id:node.Id,image:node.Image,hash:digest([node.Name,node.Config,node.HostConfig,networks,
    [...node.Mounts].sort((a,b)=>a.Destination.localeCompare(b.Destination))])}
}
// Compose 可保留 -f 相对参数，也可写为绝对路径。只认原工作目录及同一有序文件链。
function templates(pair) {
  const stack=pair==='python-ts'?'python-typescript':'csharp-javascript'
  return ['docker-compose.dev.yml','docker-compose.volume.yml',stack+'/docker-compose.dev.yml']
}
function composeSource(n,pair,override) {
  const tags=n.Config.Labels,expected=templates(pair)
  if (override) expected.push(override)
  const actual=tags[labels+'project.config_files']?.split(',')
  return tags[labels+'project.working_dir']===cwd && actual?.length===expected.length &&
    expected.every((path,i)=>actual[i]===path || actual[i]===resolve(cwd,path))
}

// HostConfig 只是预设。健康时所有实际发布须与预设逐项相同，未发布的 EXPOSE 项可为 null。
function publishedPorts(n) {
  const configured=n.HostConfig.PortBindings||{}
  const actual=Object.fromEntries(Object.entries(n.NetworkSettings.Ports||{}).filter(([,values])=>values?.length))
  if (n.State.Running || Object.keys(actual).length) requireMatch(equal(actual,configured))
}
function objects(cli,x) {
  const {project,pair}=x
  const names=[project+'-mysql',project+'-backend-1',project+'-frontend-1']
  const members=cli.run(['ps','-a','--filter','label='+labels+'project='+project,'--format','{{.Names}}'])
  requireMatch(equal(members.split('\n').sort(),[...names].sort()))
  return names.map((name,i)=>{
    const n=cli.inspect('container',name),c=n.Config
    requireMatch(n.Name==='/'+name && full.test(n.Id) && sha.test(n.Image) && c.Image===refs(project,pair)[i] &&
      c.Labels[labels+'project']===project && c.Labels[labels+'service']===services[i] &&
      c.Labels[labels+'project.working_dir']===cwd && !n.HostConfig.CapAdd?.length && !n.HostConfig.Devices?.length &&
      !n.HostConfig.VolumesFrom?.length && !n.HostConfig.ExtraHosts?.length && !n.HostConfig.Links?.length &&
      !n.HostConfig.Privileged && !n.HostConfig.PublishAllPorts && ['','no'].includes(n.HostConfig.RestartPolicy.Name))
    const marker=c.Labels['pw.dev.update']
    if (!i) {
      // 原库保留首建时的组合标签，切换应用不会重建它。
      requireMatch(!marker && (composeSource(n,'python-ts') || composeSource(n,'csharp-js')))
    } else {
      requireMatch(marker===undefined?composeSource(n,pair):
        /^[0-9a-f]{48}$/.test(marker) && composeSource(n,pair,file('update-'+marker+'.json')))
    }
    if (i) {
      const port=(pair==='python-ts'?['8000','5191']:['18108','5190'])[i-1]+'/tcp'
      const bindings=n.HostConfig.PortBindings
      requireMatch((i===1?[project+'_web',project+'_default']:[project+'_web']).includes(n.HostConfig.NetworkMode) &&
        Object.keys(bindings).length===1 && bindings[port].length===1 &&
        isIPv4(bindings[port][0].HostIp) && /^[1-9]\d{3,4}$/.test(bindings[port][0].HostPort) &&
        +bindings[port][0].HostPort>=1024 && +bindings[port][0].HostPort<=65535)
    }
    publishedPorts(n)
    return n
  })
}
function mount(n,dest,name,rw) {
  const v=n.Mounts.find(m=>m.Destination===dest)
  requireMatch(v?.Type==='volume' && v.Name===name && v.Driver==='local' && v.RW===rw)
}
function volume(cli,name,owner) {
  const v=cli.inspect('volume',name)
  requireMatch(v.Name===name && v.Scope==='local' && v.Driver==='local' && !Object.keys(v.Options||{}).length &&
    cli.run(['ps','-a','--filter','volume='+name,'--format','{{.Names}}'])===owner.Name.slice(1))
  return v.Labels
}
// 网络配置在退出后保留，活跃端点则随启停变化。每次以同轮 inspect 双向核对，不能只排除额外成员。
function networks(cli,x,nodes) {
  const endpointIds=new Set()
  return ['default','web'].map((role,index)=>{
    const name=x.project+'_'+role,net=cli.inspect('network',name)
    const members=index?[1,2]:[0,1]
    const active=members.filter(i=>nodes[i].State.Running).map(i=>nodes[i].Id)
    const attached=net.Containers??{}
    requireMatch(full.test(net.Id) && (net.Name===undefined || net.Name===name) &&
      net.Driver==='bridge' && net.Internal===!index &&
      net.Labels[labels+'network']===role && net.Labels[labels+'project']===x.project &&
      net.IPAM.Config.length===1 && (index?net.Id!==x.storage.network:
        net.Id===x.storage.network && net.IPAM.Config[0].Subnet===x.subnet) &&
      Object.hasOwn(net,'Containers') && typeof attached==='object' && !Array.isArray(attached) &&
      equal(Object.keys(attached).sort(),active.sort()))
    nodes.forEach((n,i)=>{
      const links=n.NetworkSettings.Networks
      requireMatch(Object.keys(links).length===(i===1?2:1))
      if (!members.includes(i)) return
      const link=links[name],member=attached[n.Id]
      requireMatch(link?.NetworkID===net.Id)
      endpointNames(n,link)
      if (!n.State.Running) {
        requireMatch(!link.EndpointID && !member)
        return
      }
      requireMatch(member?.Name===n.Name.slice(1) && member.EndpointID===link.EndpointID)
      // 兼容两侧都不提供端点字段的输出。只要任一侧提供，就必须是同一独占端点。
      if (link.EndpointID!==undefined) {
        requireMatch(full.test(link.EndpointID) && !endpointIds.has(link.EndpointID))
        endpointIds.add(link.EndpointID)
      }
    })
    return [net.Id,net.IPAM.Config[0].Subnet]
  })
}
const checks=[
  ['CMD-SHELL','MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysqladmin ping -h127.0.0.1 -uroot --silent >/dev/null'],
  ['CMD','python','-c',"import httpx; httpx.get('http://127.0.0.1:8000/health', timeout=3).raise_for_status()"],
  ['CMD-SHELL','wget --quiet --tries=1 --spider http://127.0.0.1:5191/ || exit 1']
]
function environment(n,base,values) {
  const service=services.indexOf(n.Config.Labels[labels+'service'])
  requireMatch(equal(n.Config.Healthcheck.Test,checks[service]))
  const env=lines=>Object.fromEntries(lines.map(line=>[line.split('=')[0],line.slice(line.indexOf('=')+1)]))
  const actual=env(n.Config.Env)
  requireMatch(Object.keys(actual).length===n.Config.Env.length && equal(actual,{...env(base.Config.Env||[]),...values}) &&
    equal(n.Config.Entrypoint,base.Config.Entrypoint) && n.Config.User===base.Config.User &&
    n.Config.WorkingDir===base.Config.WorkingDir)
}
function database(cli,x,n) {
  const {project,storage,id,db}=x,tls=id+'-tls'
  const base=cli.inspect('image',image)
  requireMatch(base.Id===storage.id && n.Image===base.Id && n.HostConfig.NetworkMode===project+'_default' &&
    n.Config.Labels['pw.mysql.volume']===storage.data && !n.Config.Labels['pw.mysql.path'] && !n.Config.Labels['pw.mysql.policy'] &&
    equal(n.Config.Cmd,mysqlCommand(true,false)) && !Object.keys(n.HostConfig.PortBindings||{}).length &&
    !Object.values(n.NetworkSettings.Ports||{}).some(v=>v?.length) && n.Mounts.length===2)
  environment(n,base,{MYSQL_ROOT_PASSWORD:db.MYSQL_ROOT_PASSWORD,MYSQL_DATABASE:id,MYSQL_ROOT_HOST:'localhost',TZ:'Asia/Shanghai'})
  mount(n,'/var/lib/mysql',storage.data,true)
  mount(n,'/run/mysql-tls',tls,false)
  const data=volume(cli,storage.data,n)
  requireMatch(data['pw.site']===project && data['pw.token']===storage.token && volume(cli,tls,n)['pw.site']===project &&
    cli.inspect('image',x.runner).Id===x.runner)
}

// 每次操作都从模板反推宿主来源。允许两次操作之间的正常源码编辑，操作中不允许换 inode。
function sourceIdentity(path,dir=false) {
  const st=lstatSync(path,{bigint:true})
  requireMatch(realpathSync.native(path)===path && (dir?st.isDirectory():st.isFile() && st.nlink===1n))
  return [path,String(st.dev),String(st.ino)]
}
function hostSources(nodes,pair) {
  const sources=['dev.mjs','python-typescript/validate_settings.py',...templates(pair)]
    .map(path=>sourceIdentity(join(cwd,path)))
  if (pair!=='python-ts') return [...sources,sourceIdentity(join(cwd,'../backend-python/settings.py')),sourceIdentity(file('app.env'))]
  sources.push(sourceIdentity(join(cwd,'../frontend-typescript/.env.docker.dev')))
  for (const [i,dir,folders,files] of [
    [1,'backend-python','app common config core database projection scripts','main.py run.py settings.py .env'],
    [2,'frontend-typescript','src public scripts','index.html tsconfig.json vite.config.ts']
  ]) {
    const directories=folders.split(' '),expected=[...directories,...files.split(' ')]
    const mounts=nodes[i].Mounts
    requireMatch(mounts.length===expected.length+Number(i===1))
    if (i===1) mount(nodes[i],'/app/logs',nodes[0].Config.Labels[labels+'project']+'_backend_logs',true)
    for (const path of expected) {
      const source=path==='.env'?file('app.env'):join(cwd,'..',dir,path)
      const m=mounts.find(m=>m.Destination==='/app/'+path)
      requireMatch(m?.Type==='bind' && m.RW===false && matchesSource(m.Source,source))
      sources.push(sourceIdentity(source,directories.includes(path)))
    }
  }
  return sources
}

// 首次与显式更新按模板核验应用。重启只接受该次登记的原始只读挂载及发布范围。
function applications(cli,x,nodes,config) {
  const logs=x.project+'_backend_logs'
  hostSources(nodes,x.pair)
  const v=volume(cli,logs,nodes[1])
  requireMatch(v[labels+'project']===x.project && v[labels+'volume']==='backend_logs')
  const web=join(cwd,'../frontend-typescript/.env.docker.dev')
  const grants=pythonActions({},x.app)
  const bindings=[]
  for (const [i,port,values,cmd] of [
    [1,'8000',
      {DEBUG:'True',BACKEND_HOST:'0.0.0.0',BACKEND_PORT:'8000',MYSQL_HOST:'mysql',MYSQL_PORT:'3306',...grants},
      ['uv','run','--no-sync','python','run.py']],
    [2,'5191',
      {...parseEnv(read(web)),VITE_PROXY_TARGET:'http://backend:8000',VITE_API_BASE_URL:'/api/v1',VITE_APP_PORT:'5191'},
      ['pnpm','run','dev','--host','0.0.0.0','--port','5191','--strictPort']]
  ]) {
    const n=nodes[i],base=cli.inspect('image',n.Config.Image)
    requireMatch(base.Id===n.Image && equal(n.Config.Cmd,cmd))
    environment(n,base,values)
    const address=config.DEV_BIND_IP||'0.0.0.0'
    const host=config[i===1?'DEV_BACKEND_HOST_PORT':'DEV_FRONTEND_HOST_PORT']||port
    requireMatch(isIPv4(address) && /^[1-9]\d{3,4}$/.test(host) && +host>=1024 && +host<=65535)
    requireMatch(equal(n.HostConfig.PortBindings,{[port+'/tcp']:[{HostIp:address,HostPort:host}]}))
    bindings.push([address,host])
  }
  requireMatch(bindings[0][1]!==bindings[1][1])
  return bindings
}

function probe(cli,x,n,guard,stop) {
  guard()
  const options=['run','--rm','--pull=never','--network','none','--read-only']
  const anchor=cli.run([...options,'--volumes-from',n.Id+':ro','--entrypoint','sh',n.Image,'-ec',
    'cd /var/lib/mysql; test -s mysql.ibd && test ! -L mysql.ibd && test ! -L auto.cnf || exit 1; '+
    'test -d mysql; test "$(stat -c %a .)" = 700; test "$(stat -c %u .)" = "$(id -u mysql)"; '+
    'test -z "$(find . -type l ! -path ./mysql.sock -print -quit)"; '+
    'if test -L mysql.sock; then test "$(readlink mysql.sock)" = /var/run/mysqld/mysqld.sock; fi; '+
    'test "$(grep -i "^server-uuid" auto.cnf)" = "server-uuid=$1"; cd /run/mysql-tls; '+
    'for f in ca.pem server.pem server.key; do test -s "$f" && test ! -L "$f" || exit 1; done; '+
    'openssl verify -CAfile ca.pem -verify_hostname mysql server.pem >/dev/null; '+
    'pub=$(openssl x509 -in server.pem -pubkey -noout); key=$(openssl pkey -in server.key -pubout); '+
    'test "$pub" = "$key"; cat ca.pem','sh',x.uuid])
  requireMatch(anchor===x.ca)
  if (stop) return
  guard()
  const overrides={DEBUG:'True',BACKEND_HOST:'0.0.0.0',BACKEND_PORT:'8000',MYSQL_HOST:'mysql',MYSQL_PORT:'3306',...pythonActions({},x.app)}
  requireMatch(cli.run([...options,'-i','--mount','type=bind,src='+file('app.env')+',dst=/app/.env,readonly',
    '--mount','type=bind,src='+join(cwd,'../backend-python/settings.py')+',dst=/app/settings.py,readonly',
    '--entrypoint','python',x.runner,'-B','-c',read(join(cwd,'python-typescript/validate_settings.py')),'--settings'],
    JSON.stringify({database:x.id,password:x.app.MYSQL_PASSWORD,overrides}))==='ok')
}
function health(n) {
  const s=n.State
  requireMatch(!s.OOMKilled && !s.Error && !s.Paused && !s.Restarting && !s.Dead)
  if (stoppedDev(s)) return 'stopped'
  requireMatch(s.Status==='running' && s.Running && ['healthy','starting'].includes(s.Health?.Status))
  return s.Health.Status
}
function online(cli,x,n) {
  requireMatch(health(n)==='healthy' && cli.run(['exec',n.Id,'sh','-ec',
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NBe "SELECT @@server_uuid,@@version"'])===
    x.uuid+'\t'+policy.managed)
}

function session(data,report,{enroll=false,update=false,stop=false}={}) {
  report.stage='private files'
  const x=inputs(),cli=client(data.paths),registered=JSON.parse(state('engine.json'))
  report.stage='Desktop identity'
  const candidate=cli.engine()
  requireMatch(x.storage.platform===candidate.platform && sameDevEndpoint(registered,candidate))
  if (!enroll) requireMatch(equal(registered,data.engine) && x.fixed===data.fixed && x.pair===data.pair && x.settings===data.settings)
  report.stage='project, images and mounts'
  const nodes=objects(cli,x),net=networks(cli,x,nodes),ids=nodes.map(fingerprint)
  const originalSources=hostSources(nodes,x.pair)
  const sameSources=current=>requireMatch(equal(hostSources(current,x.pair),originalSources))
  database(cli,x,nodes[0])
  if (!enroll) requireMatch(equal(ids,data.ids) && equal(net,data.net))
  function guard(healthyCount=0) {
    requireMatch(equal(candidate,cli.engine()) && equal(registered,JSON.parse(state('engine.json'))) && equal(inputs(),x))
    const current=objects(cli,x)
    requireMatch(equal(current.map(fingerprint),ids) && equal(networks(cli,x,current),net))
    database(cli,x,current[0])
    if (x.pair==='python-ts' && !stop && !update) {
      requireMatch(volume(cli,x.project+'_backend_logs',current[1])[labels+'project']===x.project)
      for (const n of current.slice(1)) requireMatch(cli.inspect('image',n.Image).Id===n.Image)
    }
    requireMatch(equal(candidate,cli.engine()) && validPaths(data.paths) &&
      equal(local(),data.local))
    sameSources(current)
    if (!stop && !update) {
      // 已核实健康的上游不得退化。登录进行中仅接受自己写入的暂停标志。
      current.forEach((n,i)=>{
        const status=health(n),initial=health(nodes[i])
        if (i<healthyCount || initial==='healthy') requireMatch(status==='healthy')
        if (initial==='starting') requireMatch(status!=='stopped')
      })
      if (!enroll) requireMatch(equal(load(),data))
      if (report.action==='login') requireMatch(loginEnabled(data,data.paths.key))
    }
    return current
  }
  if (enroll) {
    requireMatch(x.pair==='python-ts' && nodes.slice(1).every(n=>!Object.hasOwn(n.Config.Labels,'pw.dev.update')))
    const config=join(cwd,'.env.dev')
    if (present(config)) sourceIdentity(config)
    data.bindings=applications(cli,x,nodes,present(config)?parseEnv(read(config)):{})
    Object.assign(data,{ids,net,engine:registered,fixed:x.fixed,settings:x.settings,pair:x.pair})
  }
  if (!stop && !update) {
    requireMatch(x.pair==='python-ts')
    nodes.forEach((n,i)=>{
      requireMatch(cli.inspect('image',n.Image).Id===n.Image)
      const status=health(n)
      if (enroll) requireMatch(status==='healthy')
      if (i && status==='stopped') {
        report.stage='published ports'
        const [ip,port]=data.bindings[i-1]
        freePorts(ip,[port])
      }
    })
  }
  report.stage='UUID, TLS and settings'
  probe(cli,x,nodes[0],guard,stop)
  return {x,cli,guard,candidate,registered,initial:nodes,sameSources}
}

function waitHealthy(cli,expected) {
  const until=Date.now()+150000
  for (;;) {
    const current=cli.inspect('container',expected.id)
    requireMatch(equal(fingerprint(current),expected))
    const status=health(current)
    if (status==='healthy') return publishedPorts(current)
    requireMatch(status==='starting' && Date.now()<until)
    pause()
  }
}

function restore(data,report,enroll=false) {
  const {x,cli,guard,candidate,registered,initial}=session(data,report,{enroll})
  for (const [i,service] of services.entries()) {
    report.stage=service
    let n=guard(i)[i]
    if (health(n)==='stopped' && report.action==='login' && !data.autoBlocked) {
      // 在第一次 start 前落盘。启动失败、进程中断或结果未知都不能由下一次登录自动重试。
      data.autoBlocked=true
      persist(data)
      n=guard(i)[i]
    }
    if (health(n)==='stopped') {
      requireMatch(!enroll && health(initial[i])==='stopped')
      cli.run(['start',n.Id],undefined,60000)
      report.started.push(service)
    }
    waitHealthy(cli,data.ids[i])
    const running=guard(i+1)
    if (!i) {
      report.stage='online MySQL UUID and version'
      online(cli,x,running[0])
      if (candidate.id!==registered.id) {
        report.stage='engine backup and commit'
        save(file('engine.previous.json'),registered)
        // 备份后复核在线身份，最后一次读取仍须确认原库健康、挂载及登记一致。
        online(cli,x,guard(1)[0])
        guard(1)
        save(file('engine.json'),candidate)
        Object.assign(registered,candidate)
        data.engine=candidate
        if (!enroll) persist(data)
      }
    }
  }
  data.run=true
  data.autoBlocked=false
}

function result(report,ok) {
  const time=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'}).format(new Date())
  const summary={time:time+' +08:00',...report,ok,reason:ok?'verified':report.stage+' failed or timed out',next:ok?'Check live status with node dev.mjs status':
    'Check the reported stage, Desktop, original site and logs before manual recovery.'}
  save(file('recovery-result.json'),{summary,checksum:digest(summary)})
  console.log(JSON.stringify(summary))
}

function loginEnabled(data,key) {
  return data?.mode==='auto' && data.run && !data.updating && data.pair==='python-ts' &&
    data.paths.key===key && entryStatus(data.paths)==='owned'
}
function shouldLogin(data,key) {
  return loginEnabled(data,key) && !data.autoBlocked
}
function loginReady(key) {
  const until=Date.now()+120000
  while (Date.now()<until) {
    const data=load()
    if (!shouldLogin(data,key)) return false
    try { client(data.paths).engine(); return true } catch { pause() }
  }
  return null
}
function changeMode(data,auto) {
  if (auto) {
    const next=paths(site,home())
    requireMatch(next.entry===data.paths.entry && validPaths(next))
    const installed=entryStatus(next)==='owned'
    setEntry(next,true)
    try {
      data.paths=next
      data.mode='auto'
      persist(data)
    } catch (error) {
      if (!installed) setEntry(next,false)
      throw error
    }
  } else {
    data.mode='manual'
    persist(data)
    setEntry(data.paths,false)
  }
}
function manage(action,command,args,work,ready) {
  const data=load()
  const report={action:action==='recovery'?command:action,stage:'registration',started:[]}
  if (action==='recovery') {
    if (command==='status') {
      let last=null
      if (present(file('recovery-result.json'))) {
        const {summary,checksum}=JSON.parse(state('recovery-result.json'))
        last=checksum===digest(summary) && JSON.stringify(summary).length<1024?summary:'invalid result'
      }
      console.log('Registration only, not live status',JSON.stringify({mode:data?.mode||'off',run:data?.run,
        pair:data?.pair,updating:data?.updating,autoBlocked:!!data?.autoBlocked,entry:data?entryStatus(data.paths):'absent',
        valid:!!(data?.mode==='auto' && entryStatus(data.paths)==='owned' && validPaths(data.paths)),last}))
      return
    }
    if (command==='disable') {
      if (data) {
        data.mode='off'
        persist(data)
        setEntry(data.paths,false)
      }
      console.log('Recovery disabled. Services unchanged.')
      return
    }
    if (command==='enable') {
      const auto=args[0]==='--auto-start'
      console.log('Trust this checkout and LAN before enabling. Login runs local code and restores published ports.')
      const next=data||{version:1,local:local(),paths:paths(site,home())}
      if (!data) {
        restore(next,report,true)
        next.updating=false
      } else {
        const x=inputs()
        requireMatch(!data.updating && data.fixed===x.fixed && data.settings===x.settings && data.pair===x.pair &&
          equal(data.engine,JSON.parse(state('engine.json'))))
        // 注销保留原基准和用户意图。再次接入只复核原对象，不启动、不采集新基准。
        if (data.mode==='off') session(data,report,{update:true}).guard()
      }
      changeMode(next,auto)
      console.log('Recovery mode:',next.mode,'run:',next.run)
      return
    }
    if (!shouldLogin(data,args[0])) return
  }
  if (!data || data.mode==='off') {
    if (work) return work()
    throw Error('Enable recovery first')
  }
  if (action==='stop') {
    data.run=false
    persist(data)
    console.log('Stop intent saved. Automatic start blocked.')
  }
  try {
    requireMatch(!data.updating)
    if (action==='stop') {
      const {cli,guard}=session(data,report,{stop:true})
      for (const i of [2,1,0]) {
        report.stage='stop '+services[i]
        const n=guard()[i]
        if (n.State.Running) cli.run(['stop','-t','120',n.Id],undefined,135000)
        requireMatch(!guard()[i].State.Running)
      }
    } else if (work) {
      update(data,report,work,command)
    } else {
      report.stage='Desktop readiness timeout'
      requireMatch(ready!==null)
      restore(data,report)
      persist(data)
    }
    report.stage='complete'
    result(report,true)
  } catch {
    result(report,false)
    throw Error('Check '+report.stage+' before retrying')
  }
}

// 保持普通 up 的构建与替换语义。先持久暂停，旧对象删除后仅接受本次创建、已核对的应用。
function update(data,report,work,pair) {
  // 登记仍是上次恢复的基准。更新期间只允许本次已核实的同一个引擎。
  const {cli,x,guard,sameSources,candidate}=session(data,report,{update:true})
  report.stage='manual update suspended'
  data.updating=true
  persist(data)
  // 只为本次显式替换生成私有 Compose 叠加文件。旧容器和并发插入的同名容器没有本次标记。
  const token=hex(24),override=file('update-'+token+'.json')
  const marker={'pw.dev.update':token}
  function owned(n) {
    const tags=n.Config.Labels
    return tags['pw.dev.update']===token && composeSource(n,pair,override)
  }
  const original=state('app.env')
  requireMatch(hash(original)===x.settings)
  let expectedSettings=original
  function verifySettings(expected) {
    const current=inputs()
    requireMatch(current.fixed===x.fixed && current.pair===pair && current.settings===hash(expected) &&
      equal(JSON.parse(state('engine.json')),data.engine))
  }
  let created,backend,createdSources
  // 仅创建态可缺 NetworkID。每次启动前都对照同一批配置、网络和实际服务身份。
  function expectedIds(nodes) {
    const expected=structuredClone(nodes)
    for (const n of expected.slice(1)) {
      if (n.State.Status!=='created') continue
      for (const [index,role] of ['default','web'].entries()) {
        const link=n.NetworkSettings.Networks[x.project+'_'+role]
        if (link?.NetworkID==='') link.NetworkID=data.net[index][0]
      }
    }
    requireMatch(equal(networks(cli,x,expected),data.net))
    return expected.map(fingerprint)
  }
  const hooks={
    beforeDatabase:guard,
    beforeRemove(){
      const flags=cli.run(['compose','create','--help'])
      for (const flag of ['--no-build','--no-recreate','--pull']) requireMatch(flags.includes(flag))
      guard()
    },
    afterRemove(){
      requireMatch(equal(cli.engine(),candidate) &&
        cli.run(['ps','-a','--filter','label='+labels+'project='+x.project,'--format','{{.Names}}'])===x.project+'-mysql')
      return override
    },
    checkBackend(){
      const n=cli.inspect('container',x.project+'-backend-1')
      requireMatch(equal(cli.engine(),candidate) && n.State.Status==='created' && owned(n))
      backend=n.Id
    },
    created(config){
      requireMatch(equal(cli.engine(),candidate))
      const nodes=objects(cli,{...x,pair})
      requireMatch(equal(fingerprint(nodes[0]),data.ids[0]) && nodes.slice(1).every((n,i)=>
        owned(n) && n.State.Status==='created' && n.Id!==data.ids[i+1].id && n.Image===cli.inspect('image',n.Config.Image).Id))
      if (pair==='csharp-js') requireMatch(backend===nodes[1].Id)
      created=expectedIds(nodes)
      if (x.pair===pair) sameSources(nodes)
      createdSources=hostSources(nodes,pair)
      if (pair==='python-ts') {
        const grants=pythonActions(config.grants||{},x.app)
        if (config.render) expectedSettings=config.render(original,grants)
        requireMatch(equal({...parseEnv(expectedSettings)},pythonApplication(x.app,grants)))
        data.bindings=applications(cli,{...x,pair,app:parseEnv(expectedSettings)},nodes,config)
      }
      // 核验后按不可变 ID 启动，避免再次按服务名解析到替换对象。
      for (const i of [1,2]) {
        report.stage='update '+services[i]
        const current=objects(cli,{...x,pair})
        requireMatch(equal(expectedIds(current),created) && current.slice(0,i).every(n=>health(n)==='healthy') &&
          current.slice(i).every(n=>n.State.Status==='created' && owned(n)) &&
          equal(cli.engine(),candidate) && equal(hostSources(current,pair),createdSources))
        verifySettings(original)
        cli.run(['start',created[i].id],undefined,60000)
        report.started.push(services[i])
        waitHealthy(cli,created[i])
      }
      const running=objects(cli,{...x,pair})
      requireMatch(equal(expectedIds(running),created) && running.every(n=>health(n)==='healthy') &&
        equal(hostSources(running,pair),createdSources) && equal(cli.engine(),candidate))
      verifySettings(original)
      if (expectedSettings!==original) {
        // 仅允许本次授权保存替换 app.env。保存后固定新文件身份和预先算出的精确内容。
        save(file('app.env'),expectedSettings)
        createdSources=createdSources.map(item=>item[0]===file('app.env')?sourceIdentity(item[0]):item)
      }
    }
  }
  writeFileSync(override,JSON.stringify({services:{backend:{labels:marker},frontend:{labels:marker}}}),{flag:'wx',mode:0o600})
  try { work(hooks) } finally { unlinkSync(override) }
  verifySettings(expectedSettings)
  const next=inputs(),nodes=objects(cli,next)
  requireMatch(equal(cli.engine(),candidate) && equal(JSON.parse(state('engine.json')),data.engine) &&
    next.fixed===data.fixed && next.pair===pair && nodes.slice(1).every(owned) && equal(created,nodes.map(fingerprint)) &&
    equal(networks(cli,next,nodes),data.net) && nodes.every(n=>health(n)==='healthy'))
  database(cli,next,nodes[0])
  online(cli,next,nodes[0])
  if (pair==='python-ts') {
    const [[DEV_BIND_IP,DEV_BACKEND_HOST_PORT],[,DEV_FRONTEND_HOST_PORT]]=data.bindings
    applications(cli,next,nodes,{DEV_BIND_IP,DEV_BACKEND_HOST_PORT,DEV_FRONTEND_HOST_PORT})
    data.run=true
    data.autoBlocked=false
  }
  const confirmed=objects(cli,next)
  requireMatch(equal(confirmed.map(fingerprint),created) && confirmed.every(n=>health(n)==='healthy') &&
    equal(networks(cli,next,confirmed),data.net) && equal(cli.engine(),candidate) &&
    equal(hostSources(confirmed,pair),createdSources))
  verifySettings(expectedSettings)
  Object.assign(data,{ids:created,settings:hash(expectedSettings),pair,updating:false})
  persist(data)
}

export function recovery(action,command,args,work) {
  try {
    requireMatch(process.platform==='linux' && !present(resolve(cwd,'../../.local/pw-dev')))
    for (const path of [dirname(root),root,site]) directory(path,false,false)
    if (!work) requireMatch(action==='recover'?command==='python-ts' && !args.length:
      (['disable','status','enable'].includes(command) && !args.length ||
       command==='enable' && args.length===1 && args[0]==='--auto-start' ||
       command==='login' && args.length===1 && full.test(args[0])))
    const ready=action==='recovery' && command==='login'?loginReady(args[0]):true
    if (ready===false) return
    return exclusive(site,()=>manage(action,command,args,work,ready))
  } catch {
    throw Error('Dev recovery refused. Check Linux desktop-linux, registration, paths, permissions, login item and site lock. See docs/troubleshooting.md.')
  }
}
