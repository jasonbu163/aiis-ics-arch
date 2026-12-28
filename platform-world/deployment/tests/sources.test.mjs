// 无网络回归，确保每个入口只检查实际使用的源。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {isIPv4} from 'node:net'
import {randomBytes} from 'node:crypto'
import {projectOptions,unusedProject} from '../lib/project.mjs'
import {endpoints,feeds} from '../sources.mjs'

const read=path=>readFileSync(resolve(import.meta.dirname,'../..',path),'utf8')
const hub='https://mirror.invalid/v2/'
for (const source of ['cn','official']) {
  test(source+' covers eight entrypoints, including Python maintenance for C#',()=>{
    const f=feeds(source),npm=f.npm+'pnpm/11.11.0',python=f.python+'aiomysql/'
    const paths=(mode,pair)=>endpoints(mode,pair,source,hub)
    assert.deepEqual(paths('source','python-ts'),[npm,python])
    assert.deepEqual(paths('source','csharp-js'),[npm,f.nuget])
    const routes=source==='cn'?[hub,'https://docker.m.daocloud.io/v2/']:[hub]
    assert.deepEqual(paths('dev','python-ts'),[...routes,npm,f.uv,python,f.apt+'dists/stable/InRelease'])
    assert.deepEqual(paths('prod','python-ts'),[hub,npm,f.uv,python])
    for (const mode of ['dev','prod']) assert.deepEqual(paths(mode,'csharp-js'),[...(mode==='dev'?routes:[hub]),npm,f.uv,python,f.nuget,f.dotnet])
    assert.deepEqual(paths('native'),[npm,f.nuget])
    assert.deepEqual(paths('database-only'),[hub])
  })
}
test('native and Docker sources match project defaults and locks',()=>{
  assert.throws(()=>feeds('invalid'),/PW_SOURCE/)
  const script=read('backend-csharp/scripts/package-windows.ps1')
  assert.equal(script.match(/dotnet restore .*--source \$nuget .*--locked-mode/g)?.length,2)
  const cn=feeds('cn')
  assert(read('backend-csharp/NuGet.Config').includes(cn.nuget))
  for (const name of ['javascript','typescript']) assert(read('frontend-'+name+'/pnpm-workspace.yaml').includes(cn.npm))
  for (const source of ['cn','official']) {
    const f=feeds(source)
    assert(script.includes(f.nuget) && script.includes(f.npm))
    assert(read('backend-csharp/Dockerfile').includes(new URL(f.dotnet).host+'/dotnet/sdk:'))
    for (const file of ['Dockerfile','Dockerfile.dev'])
      assert(read('backend-python/'+file).includes(new URL(f.uv).host+'/astral-sh/uv:'))
  }
})

import {homedir} from 'node:os'
import {runInNewContext} from 'node:vm'
import {join} from 'node:path'
import {check} from '../windows/common.mjs'
import {pythonActions} from '../windows/permissions.mjs'
import {storageMode} from '../lib/storage.mjs'
import {platformOf,prepare,failure} from '../lib/prepare.mjs'

test('Python production and maintenance share the default allowlist while Dev only builds dependencies',()=>{
  const rules=file=>read('backend-python/'+file).split(/\r?\n/).map(line=>line.trim()).filter(line=>line && !line.startsWith('#'))
  assert(!existsSync(resolve(import.meta.dirname,'../../backend-python/Dockerfile.dockerignore')))
  assert.deepEqual(rules('Dockerfile.dev.dockerignore'),['*','!Dockerfile.dev','!pyproject.toml','!uv.lock'])
  const prod=rules('.dockerignore')
  assert.equal(prod[0],'*')
  const inputs=[...read('backend-python/Dockerfile').matchAll(/^COPY (?!--from)(.+)$/gm)]
    .flatMap(match=>match[1].trim().split(/\s+/).slice(0,-1))
  assert(inputs.includes('alembic') && inputs.includes('scripts/maintenance'))
  for (const path of inputs) assert(prod.includes('!'+path) || prod.includes('!'+path+'/**'),path)
  for (const deny of ['**/.env','**/.env.*','**/data/**','**/logs/**','app/dashboard/mocks/dashboard.py'])
    assert(prod.indexOf(deny)>prod.indexOf('!scripts/maintenance/**'),deny)
})

test('the host, endpoint and target engine must agree',()=>{
  const desktop={OSType:'linux',Architecture:'aarch64',OperatingSystem:'Docker Desktop'}
  const engine={OSType:'linux',Architecture:'x86_64',OperatingSystem:'Debian GNU/Linux'}
  for (const [host,context,path,info,expected] of [
    ['darwin','desktop-linux','unix://'+homedir()+'/.docker/run/docker.sock',desktop,'linux/arm64'],
    ['win32','desktop-linux','npipe:////./pipe/dockerDesktopLinuxEngine',desktop,'linux/arm64'],
    ['linux','default','unix:///var/run/docker.sock',engine,'linux/amd64']]) {
    assert.equal(platformOf(host,context,path,info),expected)
    assert.throws(()=>platformOf(host,context,'ssh://remote',info))
    assert.throws(()=>platformOf(host,'other',path,info))
    assert.throws(()=>platformOf(host,context,path,{...info,Architecture:'unknown'}))
    assert.throws(()=>platformOf(host,context,path,info===desktop?engine:desktop))
  }
})

import {context as selected} from '../lib/engine.mjs'
function synthetic(args,arch='arm64') {
  if(args[0]==='buildx') return args[1]==='inspect'?
    'Driver: docker\nEndpoint: '+selected+'\nStatus: running\nPlatforms: linux/arm64':
    '--builder --load --progress --platform'
  if(args[1]==='inspect') return JSON.stringify([{Os:'linux',Architecture:arch,Id:'sha256:'+'a'.repeat(64),
    Config:{Env:['MYSQL_VERSION=8.4.6-1.el9']},RepoDigests:[args[2]]}])
  return ''
}

test('prepare rechecks the selected build inputs, target architecture and MySQL cache without site operations',()=>{
  const prev=process.env.PW_SOURCE
  try {
    for (const source of ['cn','official']) for (const pair of [null,'python-ts','csharp-js']) {
      process.env.PW_SOURCE=source
      const calls=[]
      const run=args=>{
        calls.push(args)
        return args.includes('-q')?'cached':synthetic(args)
      }
      const out=prepare(pair,'linux/arm64',run)
      assert.deepEqual(Object.keys(out),!pair?['mysql']:pair==='python-ts'?
        ['mysql','maintenance','python','typescript']:['mysql','maintenance','csharp','javascript'])
      assert(calls.every(args=>['image','buildx','pull'].includes(args[0])))
      const builds=calls.filter(args=>args[1]==='build' && args.includes('--load'))
      assert.equal(builds.length,pair?3:0)
      if (!pair) continue
      const expected=['backend-python/Dockerfile',pair==='python-ts'?'backend-python/Dockerfile.dev':'backend-csharp/Dockerfile',
        'frontend-'+(pair==='python-ts'?'typescript':'javascript')+'/Dockerfile.dev']
      builds.forEach((args,i)=>{
        assert.equal(args[args.indexOf('-f')+1],resolve(import.meta.dirname,'../..',expected[i]))
        assert(args.includes('PW_SOURCE='+source) && args.includes('linux/arm64') && args.includes('--load'))
      })
    }
  } finally {
    if (prev===undefined) delete process.env.PW_SOURCE
    else process.env.PW_SOURCE=prev
  }
})

test('download errors use only diagnostic fields',()=>{
  for (const [reason,pattern] of [['no such host',/DNS/],['x509 certificate',/TLS/],['timed out',/timeout/],
    ['401 Unauthorized',/authentication/],['429 Too Many Requests',/rate limited/],['404 manifest unknown',/missing image/],
    ['no matching manifest',/architecture mismatch/],['NU1101 Unable to find package AIIS.Core',/AIIS.Core/]]) {
    const summary=failure('SDK 10.0.403 sha256:429404ee '+reason+' https://user:SECRET@mirror.invalid/a?token=SECRET env=SECRET')
    assert.match(summary,pattern)
    assert.match(summary,/mirror.invalid/)
    assert.doesNotMatch(summary,/SECRET|user:|token=|env=/)
  }
})

test('failed preparation cannot register a site and leaves the same create command retryable',()=>{
  for (const pair of [null,'python-ts','csharp-js']) {
    const source=read('deployment/'+(pair?'dev':'database-only')+'.mjs')
    const code=source.slice(source.indexOf(pair?'const cwd=':'function loopback'),
      source.indexOf(pair?'try { main()':'try {main(')).replace('import.meta.dirname','"/deployment"')+
      (pair?'\nmain()':'\nmain(["create"])')
    for(const fault of ['pull','platform',...(pair?['build']:[])]) {
      const events=[]
      let failed=true
      const run=args=>{
        const operation=args.includes('--load')?'build':args[0]
        events.push(operation)
        if(failed && operation===fault)throw Error('simulated '+fault)
        return synthetic(args,failed && fault==='platform'?'amd64':'arm64')
      }
      const ctx={buildOptions:()=>{},buildSource:()=>'cn',join,resolve,check,pythonActions,storageMode,projectOptions,isIPv4,randomBytes,
        unusedProject:(name,id)=>unusedProject(name,id,()=>'',()=>{}),root:'/new',localEngine:()=> 'linux/arm64',
        process:{argv:['node','dev','create',pair],env:{}},prepareRoot:()=>{},exclusive:(_,fn)=>fn(),
        lstatSync:()=>undefined,existsSync:()=>false,read:()=>'',parseEnv:()=>({}),freePorts:()=>{},checkOwners:()=>{},
        prepare:(target,platform)=>prepare(target,platform,run),checkBind:()=>{events.push('probe');throw Error('probe reached')},
        directory:()=>events.push('site'),writeFileSync:()=>events.push('site'),execFileSync:()=>events.push('site')}
      assert.throws(()=>runInNewContext(code,{...ctx,checkOwners:()=>{throw Error('mount conflict')}}),/mount conflict/)
      assert.deepEqual(events,[])
      assert.throws(()=>runInNewContext(code,{...ctx}),fault==='platform'?/architecture mismatch/:/simulated/)
      assert(!events.includes('site') && !events.includes('probe'))
      failed=false
      assert.throws(()=>runInNewContext(code,{...ctx}),/probe reached/)
      assert(!events.includes('site'))
      events.length=0
      assert.throws(()=>runInNewContext(code,{...ctx,lstatSync:()=>({})}))
      assert.deepEqual(events,[])
    }
  }
})

test('source switches preserve lock integrity across native, source, Dev and Prod entrypoints',()=>{
  const uv=read('backend-python/uv.lock')
  assert(uv.includes('sha256:'))
  assert([...uv.matchAll(/https?:\/\/[^"\s]+/g)].every(([url])=>/^https:\/\/mirrors\.aliyun\.com\/pypi\/(simple|packages)\//.test(url)))
  for(const file of ['Dockerfile','Dockerfile.dev']) {
    const py=read('backend-python/'+file)
    assert(py.includes('https://files.pythonhosted.org/packages/') && py.includes('uv sync --frozen'))
    for(const front of ['frontend-javascript','frontend-typescript']) {
      const text=read(front+'/'+file)
      assert(text.includes(feeds('cn').npm) && text.includes(feeds('official').npm))
      assert(text.includes('pnpm install --frozen-lockfile'))
      assert(!read(front+'/pnpm-lock.yaml').includes('tarball:'))
    }
  }
  assert(read('deployment/linux-prod.sh').includes('windows/external.mjs'))
  assert(read('deployment/windows/external.mjs').includes("docker(['build'"))
  assert(read('deployment/windows/common.mjs').includes("'PW_SOURCE='+buildSource()"))
  assert(read('deployment/windows/build.mjs').includes('pnpm_config_registry:registry'))
  assert(read('backend-csharp/Dockerfile').includes('--locked-mode --source '+feeds('official').nuget))
})

test('BuildKit download diagnostics follow the failed request and ignore echoed conditional source commands',()=>{
  const cn='registry.npmmirror.com',official='registry.npmjs.org'
  for (const [host,other,code,reason,part,name] of [
    [cn,official,404,'missing image or package','vue/-/vue-3.5.1.tgz','vue'],
    [official,cn,401,'authentication or access denied','@vue%2Fruntime-core/-/runtime-core-3.5.1.tgz','@vue/runtime-core'],
    [cn,official,429,'rate limited','pnpm','pnpm']
  ]) {
    const command='if [ "$PW_SOURCE" = official ]; then export pnpm_config_registry=https://'+other+'/; fi && pnpm install --frozen-lockfile'
    const log=['#3 [build 1/2] RUN '+command,'#11 sha256:429404ee SDK 10.0.403',
      '#11 WARN GET https://'+other+'/other: 403, retrying',
      '#12 1.04 ERR_PNPM_FETCH_'+code+' GET https://user:SECRET@'+host+'/'+part+'?token=SECRET&code=403: Request failed - '+code,
      'ERROR: failed to solve: process "/bin/sh -c '+command+'" did not complete successfully: exit code: 1'].join('\n')
    const report=failure(log)
    assert.deepEqual(report.split(' · ').slice(0,3),[reason,host,name])
    assert(!report.includes(other))
    assert.doesNotMatch(report,/SECRET|token|user:|PW_SOURCE|https:/)
  }
})

test('Python TS validates process overrides and distinguishes npm from base and apt routes',async()=>{
  const {buildOptions}=await import('../lib/prepare.mjs')
  for (const key of ['PW_UV_CONCURRENCY','PW_UV_TIMEOUT_SECONDS','PW_PNPM_CONCURRENCY','PW_PNPM_TIMEOUT_MS']) {
    for (const invalid of ['0','-1','1.2','9007199254740992','','1; echo','1e3',' 1'])
      assert.throws(()=>buildOptions('cn',{[key]:invalid}),new RegExp(key))
  }
  for (const key of ['PW_BUILD_NETWORK','PW_PYTHON_SOURCE','PW_NPM_SOURCE'])
    assert.throws(()=>buildOptions('cn',{[key]:'https://example.invalid/'}),new RegExp(key))
  assert.deepEqual(buildOptions('official',{PW_BUILD_NETWORK:'default'}).args('python'),[])
  const old=process.env.PW_NPM_SOURCE
  try {
    process.env.PW_NPM_SOURCE='official'
    const selected=endpoints('dev','python-ts','cn','local')
    assert(selected.includes(feeds('official').npm+'pnpm/11.11.0'))
    assert(selected.includes(feeds('cn').python+'aiomysql/'))
    assert(selected.includes(feeds('cn').apt+'dists/stable/InRelease'))
    assert(endpoints('prod','python-ts','cn','local').includes(feeds('cn').npm+'pnpm/11.11.0'))
  } finally {
    if (old===undefined) delete process.env.PW_NPM_SOURCE
    else process.env.PW_NPM_SOURCE=old
  }
})
