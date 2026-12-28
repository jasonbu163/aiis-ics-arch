// 新 bind 的本机目录互斥、挂载冲突与大小写约定。宿主文件锁不能代替容器归属检查。
import {lstatSync,statSync,mkdirSync,rmdirSync,realpathSync} from 'node:fs'
import {basename,dirname,join,resolve,sep} from 'node:path'
import {linuxDesktop} from './engine.mjs'
import {check,docker} from '../windows/common.mjs'

const devCommand=['--skip-log-bin','--ssl-ca=/run/mysql-tls/ca.pem',
  '--ssl-cert=/run/mysql-tls/server.pem','--ssl-key=/run/mysql-tls/server.key']
export function mysqlCommand(dev,modern) {
  return [...(dev?devCommand:[]),...(modern?['--lower-case-table-names=1']:[])]
}

export function identity(path) {
  const st=lstatSync(path,{bigint:true})
  check(st.isDirectory() && st.ino>0n && realpathSync.native(path)===path,'Expected the original, unlinked directory')
  return st.dev+'-'+st.ino
}

// 控制、重建和建库共用同一站点锁。异常退出的锁由运维核实后恢复，不按超时抢锁。
export function exclusive(site,work) {
  const locks=[]
  const lock=key=>{
    const path=join(dirname(site),'.'+key+'.lock')
    try { mkdirSync(path,{mode:0o700}) } catch { throw Error('Site busy or locked. Check the operator and original directory.') }
    locks.push(path)
  }
  try {
    lock(basename(site))
    const data=join(site,'mysql')
    if (lstatSync(data,{throwIfNoEntry:false})) lock(identity(data))
    return work()
  } finally {
    for (const path of locks.reverse()) rmdirSync(path)
  }
}

// POSIX 路径中的反斜杠是文件名字符。只有 Windows 的 Compose 输入使用斜杠分隔。
export function composePath(path,host=process.platform) {
  return host==='win32'?path.replaceAll('\\','/'):path
}

function hostPath(path,host=process.platform) {
  if (host==='linux' && !linuxDesktop) return path
  const local=composePath(path,host)
  const normalized=local.replace(/^\/(?:host_mnt|run\/desktop\/mnt\/host)(?=\/|$)/,'')||'/'
  return host==='win32'?normalized.replace(/^\/([a-z])\//i,'$1:/'):normalized
}

function driveCase(path,host=process.platform) {
  return host==='win32'?path.replace(/^[a-z]:/,drive=>drive.toUpperCase()):path
}

// 目标只认原路径和相应 Desktop 表示形式。别名、大小写与 inode 仅用于排除其他写者。
export function matchesSource(source,data,host=process.platform) {
  if (host==='linux' && !linuxDesktop) return source===data
  if (!['darwin','win32','linux'].includes(host) || typeof source!=='string') return false
  return driveCase(hostPath(source,host),host)===driveCase(composePath(data,host),host)
}

export function overlaps(source,data,insensitive) {
  const normalize=s=>insensitive?s.normalize('NFD').toLowerCase():driveCase(s)
  const target=normalize(resolve(data))
  const candidatePath=insensitive && (process.platform!=='linux' || linuxDesktop)?
    source.replace(/^\/(?:host_mnt|run\/desktop\/mnt\/host)(?=\/|$)/i,s=>s.toLowerCase()):source
  let path=resolve(hostPath(candidatePath))
  // 缺失的叶子也可能经过符号链接父目录。只核对路径与文件系统元数据。
  const suffix=[]
  while (true) {
    try { path=join(realpathSync.native(path),...suffix); break }
    catch (e) {
      if (e.code!=='ENOENT' || path===dirname(path)) throw Error('Cannot verify a Docker bind source')
      suffix.unshift(basename(path))
      path=dirname(path)
    }
  }
  const candidate=normalize(path)
  const inside=(a,b)=>a===b || a.startsWith(b.endsWith(sep)?b:b+sep)
  if (inside(target,candidate)||inside(candidate,target)) return true
  // Linux 的同一目录可能以不同挂载点暴露。比对两侧祖先与另一端点的设备号和 inode。
  const key=p=>{
    const st=statSync(p,{bigint:true,throwIfNoEntry:false})
    return st && st.dev+'-'+st.ino
  }
  const alias=(p,id)=>{
    if (!id) return false
    for (;p!==dirname(p);p=dirname(p)) if (key(p)===id) return true
    return false
  }
  return alias(path,key(data)) || alias(data,key(path))
}

// 仅投影被挂载卷的本地类型或 bind 设备路径。未知驱动、选项或缺失卷均拒绝。
// Docker 的 o 可能包含凭据，不将原值、其他选项、标签或完整卷记录带回入口。
const volumeSource='{{if and (eq .Driver "local") (eq .Scope "local")}}'+
  '{{if not .Options}}local'+
  '{{else if and (eq (len .Options) 3) (eq (index .Options "type") "none") '+
  '(eq (index .Options "o") "bind" "rbind" "bind,ro" "ro,bind" "bind,rw" "rw,bind" "rbind,ro" "ro,rbind" "rbind,rw" "rw,rbind")}}'+
  '{{json (index .Options "device")}}{{end}}{{end}}'

export function checkOwners(data,owner,insensitive,run=docker) {
  try {
    const rows=run(['ps','-a','--no-trunc','--format','{{.ID}} {{json .Mounts}}'])
    const volumes=new Set()
    for (const row of rows.split('\n').filter(Boolean)) {
      const id=row.slice(0,64)
      check(/^[a-f0-9]{64}$/.test(id) && row[64]===' ','Unknown owner')
      if (id===owner) continue
      const mounts=JSON.parse(row.slice(65))
      check(typeof mounts==='string' && !/[\n\r…]|\.\.\./.test(mounts),'Unknown mounts')
      if (!mounts) continue
      for (let source of mounts.split(',')) {
        if (/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(source)) {
          if (volumes.has(source)) continue
          volumes.add(source)
          const device=run(['volume','inspect','--format',volumeSource,source])
          if (device==='local') continue
          source=JSON.parse(device)
        }
        check(typeof source==='string' && !/[\n\r,]/.test(source) &&
          (process.platform==='win32'?/^[a-z]:[\\/]/i.test(hostPath(source)):source.startsWith('/')) &&
          !overlaps(source,data,insensitive),'Unknown or overlapping mount')
      }
    }
  } catch {
    throw Error('Unknown or overlapping MySQL bind. Preserve the site and resolve mount ownership.')
  }
}

export function checkDirectory(data,probe) {
  const key=identity(data),st=lstatSync(data)
  check(['sensitive','insensitive'].includes(probe?.caseMode) &&
    Number.isSafeInteger(probe.mysqlUid) && probe.mysqlUid>0 && probe.host===process.platform &&
    (process.platform==='win32' || ((st.mode&0o777)===0o700 &&
      st.uid===(process.platform==='linux'?probe.mysqlUid:process.getuid()))),
    'Restore verified bind ownership and permissions')
  return key
}

export function checkCase(state,uuid,actual,filesystem) {
  check(/^[a-f0-9-]{36}$/.test(uuid) && (!state.uuid || state.uuid===uuid),'Wrong MySQL UUID')
  if (state.mode==='bind') check(state.lowerCaseTableNames===1 && actual==='1' &&
    filesystem===(state.probe.caseMode==='insensitive'?'1':'0'),
    'Wrong MySQL identifier or filesystem case settings. Preserve the original directory.')
}

// 只对新策略增加断言。旧 bind、旧卷、新显式卷均保留原来的 MySQL 参数。
export function checkModel(model,project,data,dev) {
  const mysql=model.services.mysql
  const mounts=mysql.volumes.filter(v=>v.target==='/var/lib/mysql')
  const mount=mounts[0]
  check(model.name===project && mysql.container_name===project+'-mysql' && !mysql.entrypoint &&
    mysql.labels['pw.mysql.policy']==='bind-case-1' && mysql.labels['pw.mysql.path']===data &&
    JSON.stringify(mysql.command)===JSON.stringify(mysqlCommand(dev,true)) &&
    mounts.length===1 && mount.type==='bind' && !mount.read_only && mount.bind?.create_host_path===false &&
    composePath(mount.source)===data,'Restore the registered Compose MySQL mount and arguments')
}

export function verifyRunning(state,node) {
  if (state?.mode!=='bind' || !node.State.Running) return
  const values=docker(['exec',node.Id,'sh','-ec',
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NBe "SELECT @@server_uuid,@@lower_case_table_names,@@lower_case_file_system"'])
  checkCase(state,...values.split('\t'))
}
