// 只在本机引擎做下载和构建。每次让 BuildKit 按实际输入复核缓存，不信任旧标签。
import {spawnSync} from 'node:child_process'
import {context,accelerated,builder} from './engine.mjs'
import {library,inspectImage,baseImages,inputs,mysqlDev} from './images.mjs'
export {localEngine,platformOf} from './engine.mjs'
import {join,resolve} from 'node:path'
import {buildSource,check,hash} from '../windows/common.mjs'
import {image} from './storage.mjs'

const root=resolve(import.meta.dirname,'../..')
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
  // 先检查完整输出，前面的暂时性网络错误不得掩盖后续不可重试错误。
  const fatal=[
    [/integrity|hash mismatch|checksum|digest mismatch|unexpected digest|verification failed|failed size validation/i,'integrity check failed'],
    [/no matching manifest|no match for platform|exec format error|architecture mismatch|does not match the specified platform/i,'architecture mismatch'],
  ].find(([pattern])=>pattern.test(output))
  const causes=[
    [/no such host|ENOTFOUND|EAI_AGAIN|failure resolving|name resolution/i,'DNS lookup failed'],
    [/certificate|TLS handshake|x509|SSL_ERROR/i,'TLS verification or handshake failed'],
    [/timed? ?out|ETIMEDOUT|deadline exceeded/i,'timeout'],
    [/connection refused|ECONNREFUSED/i,'connection refused'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)429\b|too many requests|toomanyrequests|rate limit/i,'rate limited'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)40[13]\b|unauthorized|authentication required|access denied/i,'authentication or access denied'],
    [/(?:^|[ :]|ERR_PNPM_FETCH_)404\b|not found|unable to locate package|no matching distribution|NU1101|manifest unknown/i,'missing image or package'],
    [/cancelled|canceled|SIGINT/i,'cancelled'],
    [/no space left|ENOSPC/i,'disk full']
  ]
  // BuildKit 在末尾回显完整 RUN（常同时含两个源）。只消费诊断，排除命令及其 URL。
  const commands=/(?:^|\s)(?:RUN|ARG|ENV|WARN(?:ING)?)\s+|process ["']?\/bin\/\S+ -c|did not complete successfully|(?:^|\s)export \w+=/i
  const lines=output.split(/\r?\n/).filter(line=>!commands.test(line))
  const fetchError=lines.find(line=>/\bERR_PNPM_FETCH_\w+\s+GET\s+https?:\/\//i.test(line))
  let cause=fatal?.[1],host,pkg
  const diagnostics=fatal?lines.filter(line=>fatal[0].test(line)):fetchError?[fetchError]:lines
  for (const line of diagnostics) {
    const urls=line.match(/https?:\/\/[^\s"'<>]+/gi)||[]
    const message=line.replace(/https?:\/\/[^\s"'<>]+/gi,'<url>').replace(/sha256:[a-f0-9]+/gi,'')
    const reason=fatal?.[1]||causes.find(([pattern])=>pattern.test(message))?.[1]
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
  return [cause,host,pkg,fatal?'stop and verify the manifest, content and target platform':
    'check the selected source, Docker mirror and target platform, then retry'].filter(Boolean).join(' · ')
}

// 诊断可以概括多行，切源只接受本次仓库请求的确定网络终态。
function registryNetworkFailure(args,line) {
  if (args[0]==='pull' && !args.at(-1).startsWith('ghcr.')) {
    line=line.replace(/^Error response from daemon: /i,'')
  } else if (args[0]==='buildx' && args.includes('--load')) {
    const metadata=line.match(/^ERROR: (?:failed to solve: )?(?:\S+: )?failed to resolve source metadata for (?:docker\.io|docker\.m\.daocloud\.io)\/library\/(?:python|node)[:@]\S+: (.+)$/i)
    if (!metadata) return false
    line=metadata[1]
  } else return false
  const reason=line.replace(/^(?:Get|Head) "https:\/\/[^"]+": /i,'')
    .replace(/^dial tcp(?: \S+)?: (?:lookup [\w.-]+(?: on \S+)?: |connect: )?/i,'')
  return /^(?:(?:transient |i\/o )?timeout(?: on (?:first|last) attempt)?|context deadline exceeded|connection refused|no such host|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|ECONNREFUSED)$/i.test(reason)
}

function execute(args,stage) {
  const r=spawnSync('docker',['--context',context,...args],{encoding:'utf8',timeout:1800000,maxBuffer:32*1024*1024})
  const output=(r.stderr||'')+'\n'+(r.stdout||'')
  if (r.status!==0) {
    // 两个流不能重建输出顺序。终态不唯一时保留诊断并停止。
    const streams=[r.stderr,r.stdout].map(s=>s?.trim()).filter(Boolean)
    const terminal=streams[0]?.split(/\r?\n/).at(-1)
    let summary=failure((r.error?.code||'')+' '+output)
    const network=r.status===1 && !r.error && streams.length===1 && registryNetworkFailure(args,terminal)
    if (!network && (streams.length>1 || streams[0]?.includes('\n')) && /^(DNS|timeout|connection refused)/.test(summary) &&
        (args[0]==='pull' || args.includes('--load') && /failed to resolve source metadata/i.test(output))) {
      summary='download or build failed · unconfirmed registry failure, inspect the final error before retrying'
    }
    if (args.includes('--network=host')) summary+=' · unset PW_BUILD_NETWORK to restore default networking'
    const error=Error(stage+' · '+summary+(args[0]==='buildx' && !args.includes('--load')?
      ' · verify the selected docker driver and install a compatible Buildx plugin':''))
    error.registryUnavailable=network && /^(DNS|timeout|connection refused)/.test(summary)
    throw error
  }
  if (args.includes('--load')) console.log(stage,'BuildKit cached steps:',output.match(/^#\d+ CACHED$/gm)?.length||0,
    'metadata steps:',output.match(/load metadata for/g)?.length||0)
  return r.stdout.trim()
}

export function buildOptions(source,env=process.env) {
  const values={}
  for (const key of ['PW_PYTHON_SOURCE','PW_NPM_SOURCE','PW_UV_CONCURRENCY','PW_UV_TIMEOUT_SECONDS',
    'PW_PNPM_CONCURRENCY','PW_PNPM_TIMEOUT_MS']) {
    const value=env[key]
    if (value===undefined) continue
    check(key.endsWith('_SOURCE')?['cn','official'].includes(value):
      /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)),'Invalid '+key)
    values[key]=value
  }
  const network=env.PW_BUILD_NETWORK??'default'
  check(['default','host'].includes(network),'PW_BUILD_NETWORK must be default or host')
  const effective={PW_PYTHON_SOURCE:source,PW_NPM_SOURCE:source,PW_PNPM_CONCURRENCY:'6',...values,PW_BUILD_NETWORK:network}
  const args=role=>[
    ...(network==='host'?['--network=host']:[]),
    ...Object.entries(values).filter(([k])=>/^(PW_NPM_|PW_PNPM_)/.test(k)===(role==='typescript'))
      .flatMap(([k,v])=>['--build-arg',k+'='+v])
  ]
  return {effective,args}
}

export function candidate(root,source,platform) {
  return 'pw-prepare-'+hash([root,source,platform].join('\n')).slice(0,16)
}

export function prepare(pair,platform,run=execute,project) {
  const source=buildSource()
  if (!pair) {
    const stage=['MySQL',image,platform].join(' ')
    const cached=run(['image','ls','-q',image],stage)
    if (!cached) run(['pull','--platform',platform,image],stage)
    const mysql=inspectImage(run,image,stage,platform).Id
    console.log(stage,cached?'local image verified':'pull completed',mysql)
    return {mysql}
  }
  const options=pair==='python-ts'?buildOptions(source):null
  if (options) console.log('Dev downloads',options.effective)
  const plan=buildPlan(pair).slice(project?1:0)
  const pins=inputs(root,plan,source)
  builder(platform,run)
  const tag=candidate(root,source,platform)
  const result={}
  let prefix=source==='cn' && !accelerated?library:''
  // 仅基础仓库连通性失败时可换等价路径。完整性、平台和依赖下载失败均停止。
  function attempt(work) {
    try { return work() } catch (e) {
      if (source!=='cn' || !e.registryUnavailable) throw e
      console.warn(e.message,'retrying the alternate Docker Hub library route')
      prefix=prefix?'':library
      return work()
    }
  }
  if (!project) result.mysql=attempt(()=>mysqlDev(run,platform,image,prefix))
  attempt(()=>baseImages(run,platform,pins,source,prefix))
  for (const [role,dir,file] of plan) {
    const name=project?project+'-'+role+':dev':tag+':'+role
    const step=['Build',role,dir+'/'+file,source,platform].join(' ')
    console.log(step,name)
    attempt(()=>run(['buildx','build','--builder',context,'--load','--progress=plain','--platform',platform,
      ...(options?.args(role)||[]),'--build-arg','PW_SOURCE='+source,...(dir==='backend-csharp'?[]:['--build-arg','PW_LIBRARY='+prefix]),
      '-f',join(root,dir,file),'-t',name,join(root,dir)],step+' '+(prefix||'Docker Hub')))
    result[role]=inspectImage(run,name,step,platform).Id
  }
  return result
}
