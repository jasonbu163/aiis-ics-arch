// 安装、轻量诊断和建库前准备。选源不写入运行配置。
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {localEngine,prepare,buildOptions} from './lib/prepare.mjs'
import {library} from './lib/images.mjs'
import {buildSource} from './windows/common.mjs'

const root=resolve(import.meta.dirname,'..')
const usage='node sources.mjs install python-ts|csharp-js\nnode sources.mjs check source|dev|prod python-ts|csharp-js\nnode sources.mjs check native|database-only\nnode sources.mjs prepare dev python-ts|csharp-js\nnode sources.mjs prepare database-only'
const pairs=['python-ts','csharp-js']
export function feeds(source) {
  const official=buildSource({PW_SOURCE:source})==='official'
  return {
    npm:official?'https://registry.npmjs.org/':'https://registry.npmmirror.com/',
    python:official?'https://pypi.org/simple/':'https://mirrors.aliyun.com/pypi/simple/',
    nuget:official?'https://api.nuget.org/v3/index.json':'https://mirrors.huaweicloud.com/repository/nuget/v3/index.json',
    uv:official?'https://ghcr.io/v2/':'https://ghcr.m.daocloud.io/v2/',
    dotnet:official?'https://mcr.microsoft.com/v2/':'https://mcr.m.daocloud.io/v2/',
    apt:official?'https://deb.debian.org/debian/':'https://mirrors.aliyun.com/debian/'
  }
}

export function endpoints(mode,pair,source,hub) {
  const f=feeds(source),urls=[]
  if (mode==='dev' && pair==='python-ts') {
    const {effective}=buildOptions(source)
    f.npm=feeds(effective.PW_NPM_SOURCE).npm
    f.python=feeds(effective.PW_PYTHON_SOURCE).python
  }
  const docker=['dev','prod','database-only'].includes(mode)
  if (docker) urls.push(hub)
  if (mode==='dev' && source==='cn') urls.push('https://'+library.split('/')[0]+'/v2/')
  if (mode==='database-only') return urls
  urls.push(f.npm+'pnpm/11.11.0')
  // C# Dev 首装和 Prod 的维护工具也依赖 Python。
  if (docker) urls.push(f.uv)
  if (docker || pair==='python-ts') urls.push(f.python+'aiomysql/')
  if (mode==='dev' && pair==='python-ts') urls.push(f.apt+'dists/stable/InRelease')
  if (pair==='csharp-js' || mode==='native') urls.push(f.nuget)
  if (docker && pair==='csharp-js') urls.push(f.dotnet)
  return urls
}

export async function check(mode,pair,source) {
  if (mode==='dev' && pair==='python-ts')
    console.log('Dev downloads',buildOptions(source).effective,'Registry metadata only, not tarballs, CDN or build networking.')
  if (mode==='dev') localEngine('check')
  let hub='https://registry-1.docker.io/v2/'
  if (['dev','prod','database-only'].includes(mode)) {
    let mirrors
    try {
      mirrors=JSON.parse(execFileSync('docker',['info','--format','{{json .RegistryConfig.Mirrors}}'],
        {encoding:'utf8',stdio:'pipe'}))||[]
    } catch { throw Error('Check Docker availability and the registry mirror configuration') }
    if (mirrors.length) {
      const url=new URL(mirrors[0])
      if (url.protocol!=='https:' || url.username || url.password) throw Error('Check Docker mirror manually')
      hub=url.origin+'/v2/'
    }
  }
  console.log(source,'Host HTTPS checks only. Registry authentication and artifact availability are separate.')
  const results=await Promise.all(endpoints(mode,pair,source,hub).map(async url=>{
    const name=new URL(url).host
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(12000)})
      await response.body?.cancel()
      const ok=response.ok || (url.endsWith('/v2/') && response.status===401)
      console.log(ok?(response.status===401?'AUTH':'OK'):'FAIL',name,response.status)
      return ok
    } catch(e) {
      console.error('FAIL',name,e.cause?.code||e.name)
      return false
    }
  }))
  if (mode==='dev' && source==='cn') results.unshift(results.splice(0,2).some(Boolean))
  if (!results.every(Boolean)) process.exitCode=1
}

function install(pair,source) {
  const f=feeds(source),cs=pair==='csharp-js'
  const backend=resolve(root,cs?'backend-csharp':'backend-python')
  const frontend=resolve(root,cs?'frontend-javascript':'frontend-typescript')
  const run=(cmd,args,options={})=>execFileSync(cmd,args,{cwd:backend,stdio:'inherit',...options})
  if (cs) {
    run('dotnet',['restore','AIIS.Backend.Api.csproj','--configfile','NuGet.Config','--locked-mode','--source',f.nuget])
  } else if (source==='cn') {
    run('uv',['sync','--frozen','--extra','dev','--no-python-downloads'])
  } else {
    // uv.lock 中含绝对地址。保留每个依赖的版本与哈希，避免修改锁或全局配置。
    const python=resolve(backend,process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python')
    if (!existsSync(python)) run('uv',['venv','--no-python-downloads'])
    const requirements=run('uv',['export','--frozen','--extra','dev','--no-emit-project','--no-header'],{stdio:['ignore','pipe','inherit']})
    const args=['pip','install','--no-config','--python',python,'--index-url',f.python]
    run('uv',[...args,'--require-hashes','-r','-'],{input:requirements,stdio:['pipe','inherit','inherit']})
    run('uv',[...args,'--no-deps','-e','.'])
  }
  const windows=process.platform==='win32'
  run(windows?'cmd.exe':'pnpm',[...(windows?['/d','/c','pnpm']:[]),'install','--frozen-lockfile'],
    {cwd:frontend,env:{...process.env,pnpm_config_registry:f.npm}})
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [action,mode,pair,...extra]=process.argv.slice(2)
  try {
    if (action==='install' && pairs.includes(mode) && process.argv.length===4) install(mode,buildSource())
    else if (action==='prepare' && !extra.length && (
      mode==='dev' && pairs.includes(pair) || mode==='database-only' && pair===undefined)) {
      prepare(pair,localEngine(pair?'prepare':undefined))
    } else if (action==='check' && !extra.length && (
      (['dev','prod','source'].includes(mode) && pairs.includes(pair)) ||
      (['native','database-only'].includes(mode) && !pair))) await check(mode,pair,buildSource())
    else { console.log(usage); if (action) process.exitCode=2 }
  } catch(e) { console.error(e.message); process.exitCode=1 }
}
