// 本地持久目录或独占卷、镜像与实例登记。旧卷只走原模板。
import {execFileSync} from 'node:child_process'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,rmdirSync,unlinkSync,realpathSync,statfsSync,writeFileSync} from 'node:fs'
import {basename,join,resolve} from 'node:path'
import {composePath,matchesSource,checkDirectory,checkOwners,mysqlCommand} from './bind.mjs'
import {check,docker,hex,inspect,json,read,save,vacant} from '../windows/common.mjs'

const runtime=resolve(import.meta.dirname,'../../../runtime')
export const root=join(runtime,'platform-world')
export const policy=json(join(import.meta.dirname,'../mysql-policy.json'))
export const image='mysql:'+policy.managed

export function directory(path,create=false,checkSpace=true) {
  if (create) mkdirSync(path,{mode:0o700})
  const stat=lstatSync(path)
  // Git 检出的 runtime/ 只放公开说明，允许其他用户读和进入。其下的运行目录仍须私有。
  const forbidden=path===runtime?0o022:0o077
  check(stat.isDirectory() && realpathSync.native(path)===path && !/[,\n\r$]/.test(path) &&
    (process.platform==='win32'||stat.uid===process.getuid() && !(stat.mode&forbidden)),
    'Expected a private local directory without links: '+path)
  if (process.platform==='win32') {
    const script=`
      $ErrorActionPreference='Stop'
      $acl=Get-Acl -LiteralPath $env:PW_STORAGE_CHECK
      $user=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
      if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $user) { exit 1 }
      foreach ($rule in $acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])) {
        if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Value -notin @($user,'S-1-5-18','S-1-5-32-544')) { exit 1 }
      }`
    execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',script],{
      env:{...process.env,PW_STORAGE_CHECK:path},stdio:'pipe'})
  }
  if (!checkSpace) return
  const disk=statfsSync(path)
  check(disk.bavail*disk.bsize>=2**30,'Less than 1 GiB available')
}
export function prepareRoot() {
  for (const path of [runtime,root]) directory(path,!existsSync(path))
}
// 控制与启动共用本地身份检查，先排除错项目，再按登记访问 Docker。
export function privateText(path) {
  const stat=lstatSync(path)
  check(stat.isFile() && stat.nlink===1 && realpathSync.native(path)===path &&
    (process.platform==='win32'||stat.uid===process.getuid() && !(stat.mode&0o077)),'Missing or linked private file')
  return read(path)
}

// 只绑定后释放本机端口，不连接任何正在运行的服务。
export function freePorts(host,ports) {
  check(new Set(ports).size===ports.length && ports.every(p=>/^[1-9]\d{3,4}$/.test(p) && +p>=1024 && +p<=65535),
    'Choose distinct unprivileged host ports')
  try {
    execFileSync(process.execPath,['-e',`
      const [host,...ports]=process.argv.slice(1)
      for (const port of ports) {
        const server=require('node:net').createServer()
        server.listen({host,port:Number(port)},()=>server.close())
      }`,'--',host,...ports],{stdio:'pipe',timeout:5000})
  } catch { throw Error('Check local bind address and available ports before create') }
}

export function storageMode(args,host=process.platform) {
  check(['darwin','win32','linux'].includes(host),'Unsupported local Docker host')
  if (!args.length) return 'bind'
  check(args.length===2 && args[0]==='--storage' && ['volume','bind'].includes(args[1]),
    'Only create accepts --storage volume|bind')
  return args[1]
}

export function registration(site,project) {
  let state
  try {
    const raw=privateText(join(site,'storage.json'))
    state=JSON.parse(raw)
    if (basename(site)==='database-only') {
      const keys=raw.match(/"(?:[^"\\]|\\.)*"(?=\s*:)/g)||[]
      check(keys.filter(k=>JSON.parse(k)==='database').length===Number(Object.hasOwn(state,'database')),
        'Duplicate database registration')
    }
  } catch { throw Error('Restore storage registration') }
  const data=join(site,'mysql')
  const volume=state?.mode==='volume'
  check(state?.project===project && state.version===policy.managed &&
    (!project.startsWith('aiis-ics-arch-') || volume || state.mode==='bind') &&
    /^sha256:[a-f0-9]{64}$/.test(state.id) && /^linux\/(amd64|arm64)$/.test(state.platform) &&
    ((state.pending===true && !('uuid' in state) && !('network' in state)) ||
      !('pending' in state) && /^[a-f0-9-]{36}$/.test(state.uuid) && /^[a-f0-9]{64}$/.test(state.network)) &&
    (volume ? state.data===project+'_mysql_data' && /^[a-f0-9]{32}$/.test(state.token) &&
      !lstatSync(data,{throwIfNoEntry:false}) :
      (!('mode' in state) || state.mode==='bind') && state.data===data &&
      lstatSync(data,{throwIfNoEntry:false})?.isDirectory() && realpathSync.native(data)===data),
    'Restore original project, data and registration')
  if (state.mode==='bind') {
    if (process.platform==='win32') directory(data,false,false)
    check(state.lowerCaseTableNames===1 && state.directoryId===checkDirectory(data,state.probe) &&
      !('token' in state),'Restore the original bind identity and policy')
  } else check(!('probe' in state || 'directoryId' in state || 'lowerCaseTableNames' in state),
    'Conflicting legacy storage policy')
  return state
}

export function dataMount(state,target='/data') {
  return 'type='+(state.mode==='volume'?'volume':'bind')+',source='+state.data+',target='+target+',readonly'
}

// 同时核对卷身份和实际使用者。缺失卷不得进入会隐式建卷的 docker run。
function volumeOwner(state,owner) {
  const v=inspect('volume',state.data)
  check(v.Name===state.data && v.Driver==='local' && v.Scope==='local' && !Object.keys(v.Options||{}).length &&
    v.Labels?.['pw.site']===state.project && v.Labels['pw.token']===state.token &&
    docker(['ps','-a','--filter','volume='+state.data,'--format','{{.Names}}'])===owner,
    'Restore the original exclusive MySQL volume and owner')
}

// 按已验证的不可变容器 ID 操作，避免 Compose 根据项目名扩大范围。
export function control(action,nodes) {
  if (action==='status') {
    for (const n of nodes) console.log(n.Name,n.State.Status,n.State.Running?n.State.Health?.Status||'':'')
  } else if (action==='logs') {
    const apps=nodes.filter(n=>n.Config.Labels['com.docker.compose.service']!=='mysql')
    for (const n of apps.length?apps:nodes) console.log(n.Name,docker(['logs','--tail','50',n.Id]))
  } else {
    check(action==='stop','Invalid control')
    for (const n of nodes) if (n.State.Running) docker(['stop','-t','120',n.Id])
  }
}

const space='cd /var/lib/mysql; test "$(df -Pk . | tail -1 | awk \'{print $4}\')" -ge 1048576; '

// 先用同一文件系统的临时空目录验证 bind。失败时没有站点，可以显式改选卷。
export function checkBind(id) {
  const scratch=mkdtempSync(join(root,'.bind-'))
  const marker=join(scratch,'.pwCheck'),nonce=hex(16)
  try {
    directory(scratch)
    writeFileSync(marker,nonce,{flag:'wx',mode:0o600})
    const caseMode=existsSync(join(scratch,'.pwcheck'))?'insensitive':'sensitive'
    const args=['run','--rm','--network','none','--mount','type=bind,src='+scratch+',dst=/var/lib/mysql','--entrypoint','sh']
    const result=docker([...args,id,'-ec',space+
      'test "$(cat .pwCheck)" = "$1"; '+
      'if test -e .pwcheck; then test .pwcheck -ef .pwCheck; echo insensitive; else echo sensitive; fi; '+
      'if sh -C -c ": > .pwCheck" 2>/dev/null; then exit 1; fi; '+
      'rm .pwCheck; test -z "$(ls -A)"; chown mysql:mysql .; chmod 700 .; id -u mysql','sh',nonce])
    const [observed,uid]=result.split('\n')
    check(observed===caseMode && !existsSync(marker),'Bind sharing mismatch')
    const probe={caseMode,mysqlUid:Number(uid),host:process.platform}
    checkDirectory(scratch,probe)
    // Desktop 可按访问进程映射属主。实际以 mysqld 用户在另一次挂载下核验读写。
    docker([...args,'--user','mysql',id,'-ec',space+
      'test "$(stat -c %a .)" = 700; test "$(stat -c %u .)" = "$(id -u)"; '+
      'umask 077; set -C; echo ok > .pwWrite; trap "rm -f .pwWrite" EXIT; '+
      'test "$(cat .pwWrite)" = ok; if sh -C -c ": > .pwWrite" 2>/dev/null; then exit 1; fi'])
    return probe
  } catch {
    throw Error('Check bind sharing, permissions, exclusive creation and space, or use --storage volume on a new site')
  } finally {
    if (existsSync(marker)) unlinkSync(marker)
    rmdirSync(scratch)
  }
}

export function storage(site,project,create,uuid,mode,prepared,probe,database) {
  directory(site)
  const stored=create?null:registration(site,project)
  const volume=mode==='volume',name=project+'_mysql_data'
  const data=volume?name:join(site,'mysql')
  const meta=inspect('image',image)
  const state={project,mode,data,id:meta.Id,platform:meta.Os+'/'+meta.Architecture,version:policy.managed}
  if (!volume) {
    const owners=docker(['ps','-a','--filter','label=pw.mysql.path='+composePath(data),'--format','{{.Names}}'])
    check(!owners || (!create && owners===project+'-mysql'),'Data path already registered to another container')
  }
  if (create || !volume) vacant('volume',name)
  if (create) {
    if (database!==undefined) state.database=database
    check(prepared===meta.Id,'Prepared MySQL image changed')
    check(!docker(['ps','-aq','--filter','label=com.docker.compose.project='+project]),'Project already in use')
    vacant('container',project+'-mysql')
    vacant('network',project+'_default')
    if (volume) {
      check(!lstatSync(join(site,'mysql'),{throwIfNoEntry:false}),'Conflicting MySQL directory')
      state.token=hex(16)
      docker(['volume','create','--label','pw.site='+project,'--label','pw.token='+state.token,name])
      volumeOwner(state,'')
    } else {
      checkOwners(data,null,probe.caseMode==='insensitive')
      directory(data,true)
      check(lstatSync(root).dev===lstatSync(data).dev,'Bind probe and data directory must share a filesystem')
    }
    const mount='type='+mode+',source='+data+',target=/var/lib/mysql'
    docker(['run','--rm','--network','none','--mount',mount,'--entrypoint','sh',state.id,'-ec',
      space+'test -z "$(ls -A)"; chown mysql:mysql .; chmod 700 .; test "$(stat -c %a .)" = 700'])
    if (!volume) {
      if (process.platform==='win32') directory(data,false,false)
      Object.assign(state,{lowerCaseTableNames:1,probe,directoryId:checkDirectory(data,probe)})
    }
    writeFileSync(join(site,'storage.json'),JSON.stringify({...state,pending:true}),{mode:0o600,flag:'wx'})
    return
  }
  check(uuid && stored.uuid===uuid && Object.keys(state).every(k=>
    k==='mode'?(stored.mode||'bind')===mode:stored[k]===state[k]),'Restore original storage registration, image and UUID')
  check(stored.network===inspect('network',project+'_default').Id,'Restore original database network')
  if (volume) volumeOwner(stored,project+'-mysql')
  const reader=stored.mode==='bind'?['--user','mysql']:[]
  docker(['run','--rm','--network','none',...reader,'--mount',dataMount(stored,'/var/lib/mysql'),'--entrypoint','sh',state.id,'-ec',
    space+'test ! -L auto.cnf; test -s mysql.ibd; test -d mysql; '+
    'test "$(stat -c %a .)" = 700; uid=$(stat -c %u .); '+
    (stored.mode==='bind'?'test "$uid" = "$(id -u)"; ':
      'if test "$uid" != "$(id -u mysql)"; then test "$uid" = 0; grep -q " /var/lib/mysql virtiofs " /proc/mounts; fi; ')+
    'grep -Fxq "server-uuid=$1" auto.cnf; test -z "$(find . -type l ! -path ./mysql.sock -print -quit)"; '+
    'if test -L mysql.sock; then test "$(readlink mysql.sock)" = /var/run/mysqld/mysqld.sock; fi','sh',uuid])
}

// 空卷初始复制可能继承镜像目录的 1777。只在新建、已核实身份的卷首次登记时收紧。
function sealVolume(node) {
  docker(['exec',node.Id,'sh','-ec','cd /var/lib/mysql; test "$(stat -c %u .)" = "$(id -u mysql)"; '+
    'chmod 700 .; test "$(stat -c %a .)" = 700'])
}

export function validateMount(site,project,node,uuid) {
  const path=join(site,'storage.json'),state=registration(site,project)
  const net=project+'_default',network=inspect('network',net)
  const volume=state.mode==='volume'
  const mount=node.Mounts.find(m=>m.Destination==='/var/lib/mysql')
  if (volume) volumeOwner(state,project+'-mysql')
  check(network.Labels?.['com.docker.compose.project']===project && network.Labels['com.docker.compose.network']==='default' &&
    (!state.network || state.network===network.Id) && node.HostConfig.NetworkMode===net &&
    Object.keys(node.NetworkSettings.Networks).length===1 && node.NetworkSettings.Networks[net]?.NetworkID===network.Id &&
    node.Name==='/'+project+'-mysql' && node.Config.Labels['com.docker.compose.service']==='mysql' &&
    node.Image===state.id && node.Config.Labels['com.docker.compose.project']===project &&
    mount?.RW && (volume ? mount.Type==='volume' && mount.Driver==='local' && mount.Name===state.data &&
      node.Config.Labels['pw.mysql.volume']===state.data && !node.Config.Labels['pw.mysql.path'] :
      mount.Type==='bind' && node.Config.Labels['pw.mysql.path']===composePath(state.data) &&
      !node.Config.Labels['pw.mysql.volume'] &&
      matchesSource(mount.Source,state.data,process.platform)),'Unexpected MySQL mount or image')
  if (state.mode==='bind') {
    check(node.Config.Labels['pw.mysql.policy']==='bind-case-1' &&
      JSON.stringify(node.Config.Cmd)===JSON.stringify(mysqlCommand(basename(site)==='dev',true)),
      'Unexpected MySQL bind command')
    checkOwners(state.data,node.Id,state.probe.caseMode==='insensitive')
  } else check(!node.Config.Labels['pw.mysql.policy'],'Restore original MySQL storage policy')
  if (uuid) {
    check(/^[a-f0-9-]{36}$/.test(uuid) && (!state.uuid||state.uuid===uuid),'Wrong UUID')
    if (!state.uuid) {
      check(node.State.Running && node.State.Health?.Status==='healthy','Expected healthy new MySQL')
      if (volume) sealVolume(node)
      delete state.pending
      save(path,{...state,uuid,network:network.Id})
    }
  }
}
