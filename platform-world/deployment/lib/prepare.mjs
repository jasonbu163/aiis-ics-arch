// 只在本机引擎做下载和构建。每次让 BuildKit 按实际输入复核缓存，不信任旧标签。
import {spawnSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {buildSource,check,hash} from '../windows/common.mjs'
import {image} from './storage.mjs'

const root=resolve(import.meta.dirname,'../..')
const context=process.platform==='linux'?'default':'desktop-linux'

export function platformOf(host,selected,endpoint,info) {
  const linux=host==='linux'
  const socket={darwin:'unix://'+homedir()+'/.docker/run/docker.sock',
    win32:'npipe:////./pipe/dockerdesktoplinuxengine',linux:'unix:///var/run/docker.sock'}[host]
  check(socket && selected===(linux?'default':'desktop-linux') &&
    (host==='win32'?endpoint.toLowerCase():endpoint)===socket,'Select the supported local Docker context and socket')
  if (!info) return
  const arch={x86_64:'amd64',amd64:'amd64',aarch64:'arm64',arm64:'arm64'}[info.Architecture]
  check(info.OSType==='linux' && arch && info.OperatingSystem &&
    /Docker Desktop/i.test(info.OperatingSystem)!==linux,'Use a supported local Linux engine and architecture')
  return 'linux/'+arch
}

export function localEngine() {
  check(!process.env.DOCKER_HOST,'Unset DOCKER_HOST and select the local Docker context')
  const call=(...args)=>{
    const r=spawnSync('docker',args,{encoding:'utf8',timeout:30000})
    check(r.status===0,'Check Docker Desktop or the local Engine and context')
    return r.stdout.trim()
  }
  const selected=call('context','show')
  const endpoint=call('context','inspect',context,'--format','{{.Endpoints.docker.Host}}')
  platformOf(process.platform,selected,endpoint)
  const info=JSON.parse(call('--context',context,'info','--format',
    '{"OSType":{{json .OSType}},"Architecture":{{json .Architecture}},"OperatingSystem":{{json .OperatingSystem}}}'))
  const platform=platformOf(process.platform,selected,endpoint,info)
  check(!process.env.DOCKER_DEFAULT_PLATFORM || process.env.DOCKER_DEFAULT_PLATFORM===platform,
    'Remove the conflicting DOCKER_DEFAULT_PLATFORM override')
  return platform
}

export function buildPlan(pair) {
  if (!pair) return []
  check(['python-ts','csharp-js'].includes(pair),'Unknown Dev pair')
  const cs=pair==='csharp-js'
  return [
    ['maintenance','backend-python','Dockerfile'],
    [cs?'csharp':'python',cs?'backend-csharp':'backend-python',cs?'Dockerfile':'Dockerfile.dev'],
    [cs?'javascript':'typescript',cs?'frontend-javascript':'frontend-typescript','Dockerfile.dev']
  ]
}

// 仅提取域名、包名和已知原因。禁止回显完整错误、URL、环境和构建命令。
export function failure(output) {
  const causes=[
    [/no matching manifest|no match for platform|exec format error|architecture mismatch/i,'architecture mismatch'],
    [/no such host|ENOTFOUND|EAI_AGAIN|failure resolving|name resolution/i,'DNS lookup failed'],
    [/certificate|TLS handshake|x509|SSL_ERROR/i,'TLS verification or handshake failed'],
    [/timed? ?out|ETIMEDOUT|deadline exceeded/i,'timeout'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)429\b|too many requests|toomanyrequests|rate limit/i,'rate limited'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)40[13]\b|unauthorized|authentication required|access denied/i,'authentication or access denied'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)404\b|not found|unable to locate package|no matching distribution|NU1101|manifest unknown/i,'missing image or package'],
    [/integrity|hash mismatch|checksum/i,'integrity check failed'],
    [/no space left|ENOSPC/i,'disk full']
  ]
  // BuildKit 在末尾回显完整 RUN（常同时含两个源）。只消费诊断，排除命令及其 URL。
  const commands=/(?:^|\s)(?:RUN|ARG|ENV|WARN(?:ING)?)\s+|process ["']?\/bin\/\S+ -c|did not complete successfully|(?:^|\s)export \w+=/i
  const lines=output.split(/\r?\n/).filter(line=>!commands.test(line))
  const fetchError=lines.find(line=>/\bERR_PNPM_FETCH_\w+\s+GET\s+https?:\/\//i.test(line))
  let cause,host,pkg
  for (const line of fetchError?[fetchError]:lines) {
    const urls=line.match(/https?:\/\/[^\s"'<>]+/gi)||[]
    const message=line.replace(/https?:\/\/[^\s"'<>]+/gi,'<url>').replace(/sha256:[a-f0-9]+/gi,'')
    const reason=causes.find(([pattern])=>pattern.test(message))?.[1]
    if (!reason && !/failed to (?:fetch|download|resolve)|ERR_PNPM_FETCH|error response from daemon/i.test(message)) continue
    if (!cause && reason) cause=reason
    pkg??=message.match(/(?:Unable to locate package|Unable to find package|Failed to download|No matching distribution found for)\s+['"\x60]?([a-z0-9_.+-]{1,80})(?=[\s'"\x60=,]|$)/i)?.[1]
    if (!host && urls.length) {
      try {
        const url=new URL(urls[0])
        host=url.hostname
        if (/ERR_PNPM_FETCH/i.test(message)) {
          const path=decodeURIComponent(url.pathname)
          pkg??=path.match(/^\/((?:@[a-z0-9_.-]{1,60}\/)?[a-z0-9_.-]{1,100})(?:\/-\/|:?$)/i)?.[1]
        }
      } catch { /* 无有效 URL 时不输出原文 */ }
    }
    if (cause && host && pkg) break
  }
  cause??='download or build failed'
  return [cause,host,pkg,'check the selected source, Docker mirror and target platform, then retry'].filter(Boolean).join(' · ')
}

function execute(args,stage) {
  const r=spawnSync('docker',['--context',context,...args],{encoding:'utf8',timeout:1800000,maxBuffer:32*1024*1024})
  const output=(r.stderr||'')+'\n'+(r.stdout||'')
  if (r.status!==0) throw Error(stage+' · '+failure((r.error?.code||'')+' '+output))
  if (args[0]==='build') console.log(stage,'BuildKit cached steps:',output.match(/^#\d+ CACHED$/gm)?.length||0)
  return r.stdout.trim()
}

export function prepare(pair,platform,run=execute) {
  const source=buildSource()
  const plan=buildPlan(pair)
  const tag='pw-prepare-'+hash([root,source,platform].join('\n')).slice(0,16)
  const verify=(name,stage)=>{
    const [meta]=JSON.parse(run(['image','inspect',name],stage))
    check(meta?.Os+'/'+meta?.Architecture===platform && /^sha256:[0-9a-f]{64}$/.test(meta.Id),
      stage+' · architecture mismatch, verify the local image and engine')
    return meta.Id
  }
  const stage=['MySQL',image,platform].join(' ')
  const cached=run(['image','ls','-q',image],stage)
  if (!cached) run(['pull','--platform',platform,image],stage)
  const result={mysql:verify(image,stage)}
  console.log(stage,cached?'local image verified':'pull completed',result.mysql)
  for (const [role,dir,file] of plan) {
    const name=tag+':'+role
    const step=['Build',role,dir+'/'+file,source,platform].join(' ')
    console.log(step,name)
    run(['build','--builder',context,'--load','--progress=plain','--platform',platform,
      '--build-arg','PW_SOURCE='+source,'-f',join(root,dir,file),'-t',name,join(root,dir)],step)
    result[role]=verify(name,step)
  }
  return result
}
