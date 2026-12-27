// 单机运维的受限命令、文件和摘要。绝不回显子进程输入或含敏感值的错误。
import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'
export const hex = n => randomBytes(n).toString('hex')
export const hash = data => createHash('sha256').update(data).digest('hex')
export function check(ok, why) { if (!ok) throw new Error(why) }
export const read = file => readFileSync(file,'utf8')
export const json = file => JSON.parse(read(file))
export function save(file,value) {
  const temp = file + '.' + hex(6)
  writeFileSync(temp,typeof value === 'string' ? value : JSON.stringify(value,null,2),{flag:'wx',mode:0o600})
  renameSync(temp,file)
}
export function manifest(dir, prefix='') {
  check(!lstatSync(dir).isSymbolicLink(),'Linked directory')
  const result = {}
  for (const name of readdirSync(dir).sort()) {
    const file = join(dir,name)
    const stat = lstatSync(file)
    check(!stat.isSymbolicLink() && (stat.isDirectory() || stat.isFile() && stat.nlink === 1),'Linked or special file')
    if (stat.isDirectory()) Object.assign(result,manifest(file,prefix+name+'/'))
    else result[prefix+name] = hash(readFileSync(file))
  }
  return result
}
export const digest = obj => hash(JSON.stringify(obj))
// 只提取已知诊断字段。命令参数、请求地址、环境变量、断言值和完整堆栈均不回显。
export function failureSummary(command,args,result) {
  const pnpm=command==='pnpm' ? args : command==='cmd.exe' && args[2]==='pnpm' ? args.slice(3) : null
  const step=pnpm && ['--version','install','check:modules','test:modules','check:access','build'].includes(pnpm[0])
    ? 'pnpm '+pnpm[0] : command==='docker' ? 'docker '+args[2] : command
  const status=result.status ?? result.error?.code ?? result.signal
  const base=step+' failed: '+status
  if (!pnpm && command!=='docker') return base
  const output=stripVTControlCharacters([result.stderr,result.stdout].join('\n')).replaceAll('\\','/')
  const details=new Set()
  for (const [pattern,reason] of [
    [/failed to resolve source metadata|ERROR.*load metadata for/i,'image metadata lookup failed'],
    [/failed to solve/i,'Docker build failed'],
    [/Cannot connect to the Docker daemon|error during connect/i,'Docker daemon unavailable'],
    [/Access denied for user/i,'MySQL access denied'],
    [/Unknown database/i,'unknown MySQL database'],
    [/failed to fetch anonymous token|unauthorized:|authentication required/i,'registry authentication failed'],
    [/no such host|ENOTFOUND|EAI_AGAIN/i,'DNS lookup failed'],
    [/i\/o timeout|timed out|ETIMEDOUT|context deadline exceeded/i,'connection timed out'],
    [/certificate (?:has expired|signed by unknown authority)|CERT_HAS_EXPIRED|SELF_SIGNED_CERT/i,'TLS certificate verification failed'],
    [/connection refused|ECONNREFUSED/i,'connection refused'],
    [/no space left on device|ENOSPC/i,'disk full'],
    [/port is already allocated|address already in use/i,'port in use'],
    [/Cannot find (?:module|package)/,'missing module or package'],
    [/EPERM.*symlink/i,'directory link creation denied'],
    [/ENOENT.*scandir/i,'directory not found'],
    [/ERR_ASSERTION/,'assertion failed'],
    [/ERR_PNPM_OUTDATED_LOCKFILE/,'lockfile does not match package.json'],
    [/not ok \d+|ERR_TEST_FAILURE/,'test failure'],
  ]) if (pattern.test(output)) details.add(reason)
  if (pnpm) {
    for (const match of output.matchAll(/\b(?:ERR_PNPM_[A-Z0-9_]{2,60}|ERR_MODULE_NOT_FOUND|ERR_ASSERTION|ENOENT|ENOTDIR|EPERM|EACCES|EINVAL|ECONNRESET|SyntaxError|ReferenceError|TypeError|TS\d{4,5})\b/g)) {
      details.add(match[0])
      if (details.size>=8) break
    }
    // TAP 的 location 和堆栈只保留项目中的相对文件名与行号。
    const paths=output.matchAll(/(?:^|\s|\/frontend-(?:java|type)script\/)((?:tests|src|scripts)\/(?:[\w.-]+\/){0,8}[\w.-]+\.(?:mjs|vue|ts|js))(?::\d+(?::\d+)?|\(\d+,\d+\))?/gm)
    const files=new Set()
    for (const [full,name] of paths) {
      const path=full.slice(full.indexOf(name))
      if (!path.includes('..') && !path.includes('/node_modules/')) files.add(path)
      if (files.size===5) break
    }
    for (const path of files) details.add(path)
  }
  return base+(details.size?' — '+[...details].join(', '):pnpm?' — run this step in the frontend build directory for local details':'')
}
export function run(command,args,options={}) {
  const result = spawnSync(command,args,{timeout:600000,encoding:'utf8',maxBuffer:256*1024*1024,...options})
  if (result.status!==0) {
    const error=new Error(failureSummary(command,args,result))
    error.summary=error.message
    error.steps=(result.stdout??'').split('\n').filter(line=>/^\{"revision": "[a-f0-9]{12}", "status": "completed"\}$/.test(line))
    // 维护失败只透出受限错误码，避免打印环境变量或数据库连接信息。
    const diagnostic=(result.stdout??'').split('\n').find(line=>line.startsWith('{"stage":'))
    if (diagnostic) {
      try {
        const {stage,status,reason,missing}=JSON.parse(diagnostic)
        if (status==='failed' && /^[a-z0-9_]{1,48}$/.test(stage) && /^[a-zA-Z0-9_]{1,64}$/.test(reason)) {
          error.message+=' '+stage+' '+reason
          if (Array.isArray(missing)) error.message+=' '+missing.filter(k=>/^(PW_|ENERGY_)[A-Z_]+$/.test(k)).join(',')
        }
      } catch { /* 非结构化输出保持隐藏。 */ }
    }
    throw error
  }
  return result.stdout.trim()
}
const context=process.platform==='linux'?'default':'desktop-linux'
// 下载源只作用于构建进程，不写入站点运行配置。
export function buildSource(env=process.env) {
  const source=env.PW_SOURCE||'cn'
  check(['cn','official'].includes(source),'PW_SOURCE must be cn or official')
  return source
}
export function docker(args,options) {
  if (args[0]==='build') args=['build','--build-arg','PW_SOURCE='+buildSource(),...args.slice(1)]
  if (args[0]==='run' && !args.includes('--pull=never')) args=['run','--pull=never',...args.slice(1)]
  return run('docker',['--context',context,...args],options)
}
export const inspect = (kind,id) => JSON.parse(docker([kind,'inspect',id]))[0]
export function vacant(kind,id) {
  const r=spawnSync('docker',['--context',context,kind,'inspect',id],{encoding:'utf8'})
  check(r.status===1 && /no such|not found/i.test(r.stderr),'Collision or unavailable: '+id)
}
export const pause = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1000)
export function healthy(id) {
  for (let i=0;i<150;i++) {
    const {State} = inspect('container',id)
    if (State.Health?.Status==='healthy') return
    check(State.Running,'Container exited')
    pause()
  }
  throw new Error('Health timeout')
}
export function validateSite(s,site,local) {
  if (s.backend==='csharp') {
    check(['Daily','ReadOnly'].includes(s.mode) && /^sha256:[a-f0-9]{64}$/.test(s.maintenance) &&
      s.tls===s.project+'-tls' && /^\d+(\.\d+){3}\/\d+$/.test(s.source) &&
      (!s.current || s.current.backend==='csharp' && s.current.mode===s.mode && s.current.frontend===s.frontend &&
        s.current.maintenance===s.maintenance),'Invalid C# installation')
  } else check(!s.current?.backend && !s.maintenance && !s.mode,'Mixed backend state')
  if (local) {
    if (s.backend==='csharp') check(s.mode===(s.frontend==='js'?'Daily':'ReadOnly'),'Wrong rehearsal mode')
    const port=(site.includes('/qa/')?28761:28661)+(s.frontend==='js'?1:0)+(s.backend==='csharp'?10:0)
    check(s.port===port,'Unexpected rehearsal port')
  } else check(s.port===(s.shared?18082:18081),'Unexpected Web port')
  if (s.shared) {
    check(!local && s.backend==='csharp' && s.frontend==='js','Invalid shared installation')
    if (s.current) check(s.python && s.python.image===s.maintenance && s.python.commit===s.current.commit &&
      s.python.project!==s.current.project && ['python','csharp'].includes(s.active),'Inconsistent shared pair')
  }
  if (local) check(site.includes('/mac/'+s.backend+'/'+s.frontend+'/'),'Wrong rehearsal state')
  check(/^pw[a-f0-9]{12}$/.test(s.id) && ['python','csharp'].includes(s.backend) && ['ts','js'].includes(s.frontend) &&
    s.variant===(s.frontend==='ts'?'typescript':'javascript') && s.project===s.id+'db' && s.network===s.project+'_default' &&
    s.volume===s.project+'_mysql_data' && s.site===site && /^[a-f0-9]{64}$/.test(s.db) &&
    /^\d+(\.\d+){3}\/\d+(\.\d+){3}$/.test(s.host),'Invalid installation identity')
}

// 两个站点共用数据库身份，应用容器和端口各自独立。
export function pythonSite(s) {
  return {...s,backend:'python',frontend:'ts',variant:'typescript',port:18081,current:s.python,candidate:undefined}
}
export function sharedTarget(action,active,running) {
  const target=action==='start-python'?'python':action==='start-csharp'?'csharp':active
  check(!running || target===active,'Stop the current application before switching')
  return target
}
