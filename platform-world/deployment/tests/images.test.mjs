// 在独立测试进程替换 Docker CLI，核对实际命令、重建输入和冷暖缓存。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import cp from 'node:child_process'
import {syncBuiltinESMExports} from 'node:module'
import {homedir,userInfo} from 'node:os'
import {resolve} from 'node:path'
import {localEngine} from '../lib/engine.mjs'
import {prepare,buildPlan} from '../lib/prepare.mjs'
import {library,inputs} from '../lib/images.mjs'
import {image} from '../lib/storage.mjs'
import {docker,vacant} from '../windows/common.mjs'

const pins=inputs(resolve(import.meta.dirname,'../..'),buildPlan('python-ts'),'cn')
const native='unix:///var/run/docker.sock'
const linux='unix://'+userInfo().homedir+'/.docker/desktop/docker.sock'
const mac='unix://'+homedir()+'/.docker/run/docker.sock'
const win='npipe:////./pipe/dockerDesktopLinuxEngine'
const id=n=>'sha256:'+String(n).repeat(64)
function fake(t,{host='linux',socket=linux,arch='amd64',source='cn',mirror=false,fault,proxy=false}={}) {
  const saved={...process.env}
  const target=socket===native?'default':'desktop-linux',calls=[],images=new Map(),tags=new Map()
  const mysql={Id:id(1),Config:{Env:['MYSQL_VERSION=8.4.6-1.el9']}}
  for(const k of ['DOCKER_HOST','DOCKER_DEFAULT_PLATFORM','BUILDX_BUILDER','BUILDKIT_HOST']) delete process.env[k]
  process.env.PW_SOURCE=source
  if(proxy) process.env.HTTPS_PROXY='http://proxy.invalid'
  const add=(name,digest,repo)=>{
    const key=id({node:2,python:3,uv:4}[name])
    const ref=repo+'@'+digest
    images.set(key,{Id:key,RepoDigests:[ref]})
    tags.set(ref,key)
  }
  function warm(missing) {
    tags.set(image,mysql.Id)
    tags.set(library+image,mysql.Id)
    images.set(mysql.Id,mysql)
    for(const [name,d] of pins) if(name!==missing)
      add(name,d,name==='uv'?'ghcr.m.daocloud.io/astral-sh/uv':library+name)
  }
  function run(command,args) {
    assert.equal(command,'docker')
    if(args[0]==='context') return args[1]==='show'?target:socket
    assert.deepEqual(args.slice(0,2),['--context',target])
    const a=args.slice(2),[cmd,verb]=a,ref=a.at(-1)
    calls.push(a)
    if (cmd==='info') return JSON.stringify({OSType:'linux',OperatingSystem:socket===native?'Debian':'Docker Desktop',
      Architecture:arch,ID:'local',Mirrors:mirror?['https://mirror.invalid']:[]})
    assert.equal(process.env.DOCKER_CONTEXT,target)
    if (cmd==='buildx') {
      if (verb==='inspect') return 'Driver: docker\nEndpoint: '+target+'\nStatus: running\nPlatforms: linux/'+arch
      if (ref==='--help') return '--builder --load --platform --progress'
      assert.deepEqual(a.slice(0,8),['buildx','build','--builder',target,'--load','--progress=plain','--platform','linux/'+arch])
      if(proxy) assert.equal(process.env.HTTPS_PROXY,'http://proxy.invalid')
      const tag=a[a.indexOf('-t')+1]
      tags.set(tag,id(5))
      images.set(id(5),{Id:id(5)})
      return ''
    }
    if (cmd==='image' && verb==='ls') {
      if(a.includes('-q')) return tags.get(ref)||''
      return [...images.values()].flatMap(m=>(m.RepoDigests||[]).map(d=>d.replace('@',' ')+' '+m.Id)).join('\n')
    }
    if(cmd==='image' && verb==='inspect') {
      const m=images.get(tags.get(ref)||ref)
      assert(m,ref)
      return JSON.stringify([{Os:'linux',Architecture:arch,...m}])
    }
    if(cmd==='image' && verb==='tag') {
      assert(!tags.has(ref))
      tags.set(ref,a[2])
      return ''
    }
    if(cmd==='pull') {
      assert.deepEqual(a.slice(1,3),['--platform','linux/'+arch])
      if(ref.endsWith(image)) {
        images.set(mysql.Id,mysql)
        tags.set(ref,mysql.Id)
      } else {
        const [repo,d]=ref.split('@')
        const name=repo.split('/').at(-1)
        assert.equal(d,pins.get(name))
        add(name,d,repo)
      }
      return ''
    }
    if(cmd==='ps') return 'only-selected-engine'
    assert.fail('Unexpected command '+cmd)
  }
  const mock=t.mock.method(cp,'spawnSync',(command,args)=>{
    const fail=fault?.(args)
    if(typeof fail==='object' && fail) return fail
    if(fail) return {status:1,stderr:fail,stdout:''}
    return {status:0,stdout:run(command,args),stderr:''}
  })
  syncBuiltinESMExports()
  t.after(()=>{
    mock.mock.restore()
    syncBuiltinESMExports()
    for(const k of Object.keys(process.env)) if(!(k in saved)) delete process.env[k]
    Object.assign(process.env,saved)
  })
  const start=()=>localEngine('prepare',undefined,host)
  return {start,warm,images,tags,calls,pulls:()=>calls.filter(a=>a[0]==='pull'),builds:()=>calls.filter(a=>a.includes('--load'))}
}

for(const [host,socket,arch] of [['linux',native,'amd64'],['linux',linux,'amd64'],['darwin',mac,'arm64'],['win32',win,'amd64']])
  for(const source of ['cn','official']) for(const pair of ['python-ts','csharp-js'])
    test([socket,source,pair,'cold, warm and rebuild'].join(' '),t=>{
      const f=fake(t,{host,socket,arch,source})
      const platform=f.start()
      prepare(pair,platform)
      assert.equal(f.pulls().length,4)
      assert(f.pulls().every(a=>a.at(-1).includes('daocloud')===(source==='cn')))
      assert.equal(f.builds().length,3)
      assert(f.builds().every(a=>a.includes('PW_SOURCE='+source)))
      const prefix='PW_LIBRARY='+(source==='cn'?library:'')
      assert(f.builds().filter(a=>!a.at(-1).endsWith('backend-csharp')).every(a=>a.includes(prefix)))
      prepare(pair,platform)
      assert.equal(f.pulls().length,4)
      assert.equal(f.builds().length,6)
      prepare(pair,platform,undefined,'shared')
      assert.equal(f.builds().length,8)
      assert(f.builds().slice(-2).every(a=>a[a.indexOf('-t')+1].startsWith('shared-')))
      assert.equal(docker(['ps']),'only-selected-engine')
    })

for(const missing of [undefined,'python','node','uv']) test('prewarmed aliases, missing '+missing,t=>{
  const f=fake(t)
  f.warm(missing)
  prepare('python-ts',f.start())
  assert.deepEqual(f.pulls().map(a=>a.at(-1).split('@')[0].split('/').at(-1)),missing?[missing]:[])
})

test('Mac proxy and daemon mirror remain usable',t=>{
  const f=fake(t,{host:'darwin',socket:mac,arch:'arm64',mirror:true,proxy:true})
  prepare('python-ts',f.start())
  assert(f.pulls().some(a=>a.at(-1)===image))
  assert(f.builds().every(a=>a.includes('PW_LIBRARY=')))
})
test('a platform manifest or ID without the pinned index requires a verified pull',t=>{
  const f=fake(t)
  f.warm()
  f.images.get(id(3)).RepoDigests=['python@'+id(3),'other.invalid/python@'+pins.get('python')]
  prepare('python-ts',f.start())
  assert.equal(f.pulls().length,1)
  assert.equal(f.pulls()[0].at(-1),library+'python@'+pins.get('python'))
})
for(const failure of ['arch','conflict','version','digest']) test('fail closed on '+failure,t=>{
  const f=fake(t,{fault:a=>failure==='digest' && a.includes('pull')?'digest mismatch https://user:SECRET@registry.invalid/':null})
  f.warm(failure==='digest'?'node':undefined)
  if(failure==='arch') f.images.get(id(2)).Architecture='arm64'
  if(failure==='conflict') {
    f.images.set(id(6),{...f.images.get(id(1)),Id:id(6)})
    f.tags.set(image,id(6))
  }
  if(failure==='version') f.images.get(id(1)).Config.Env=['MYSQL_VERSION=8.4.5']
  assert.throws(()=>prepare('python-ts',f.start()),e=>!e.message.includes('SECRET') && /architecture|MYSQL_VERSION|integrity|conflicting/.test(e.message))
  assert.equal(f.builds().length,0)
})
test('unavailable default is never queried, vacant uses selected context',t=>{
  const f=fake(t,{fault:a=>a.includes('default')?'engine unavailable':
    a[0]==='--context' && a[1]==='desktop-linux' && a[2]==='volume'?'no such volume':null})
  f.start()
  vacant('volume','same-name')
})
test('no service stops without creating resources',t=>{
  const f=fake(t,{fault:a=>a.includes('info')?'connection refused':null})
  assert.throws(f.start,/Start the selected/)
  assert.equal(f.calls.length,0)
})

import {check as checkSources} from '../sources.mjs'
test('a Hub timeout alone does not block cn, 401 only accepted on registry probes',async t=>{
  fake(t,{host:process.platform,socket:{darwin:mac,win32:win,linux}[process.platform]})
  const info=t.mock.method(cp,'execFileSync',()=> '[]')
  syncBuiltinESMExports()
  const saved=process.exitCode
  t.after(()=>{info.mock.restore();syncBuiltinESMExports();process.exitCode=saved})
  let packages=200
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('registry-1.docker.io')) throw Error('timeout')
    const status=url.endsWith('/v2/')?401:packages
    return {status,ok:status===200}
  })
  for(const [source,status,code] of [['cn',200,0],['official',200,1],['cn',401,1]]) {
    process.exitCode=0
    packages=status
    await checkSources('dev','python-ts',source)
    assert.equal(process.exitCode,code)
  }
})
test('failed Hub metadata with a configured mirror retries a pinned domestic build',t=>{
  let retries=0
  const f=fake(t,{mirror:true,fault:a=>{
    if(a.includes('--load') && a.includes('PW_LIBRARY=')) {
      retries++
      return 'ERROR: failed to resolve source metadata for docker.io/library/python:3.11-slim: i/o timeout'
    }
  }})
  f.warm()
  prepare('python-ts',f.start())
  assert.equal(retries,1)
  assert.equal(f.pulls().length,0)
  assert(f.builds().every(a=>a.includes('PW_LIBRARY='+library)))
})

for(const [message,expected] of [
  ['failed to copy: unexpected digest sha256:abc expected sha256:xyz',/integrity/],
  ['image with reference docker.m.daocloud.io/library/mysql:8.4.6 was found but does not match the specified platform: wanted linux/arm64, actual: linux/amd64',/architecture/],
  ['failed commit on ref "layer-sha256:abc": "layer-sha256:abc" failed size validation: 232 != 231: failed precondition',/integrity/],
  ['unclassified terminal failure',/download or build failed/],
  ['unclassified terminal failure: timeout',/download or build failed/],
  ['hash mismatch',/integrity/],['no matching manifest for linux/amd64',/architecture/],
  ['exec format error',/architecture/],['architecture mismatch',/architecture/]
]) test('mixed transient and fatal pull output stops immediately: '+message,t=>{
  let pulls=0
  const f=fake(t,{fault:a=>{
    if(a.includes('pull')) {
      pulls++
      return 'transient timeout on first attempt\n'+message
    }
  }})
  assert.throws(()=>prepare('python-ts',f.start()),expected)
  assert.equal(pulls,1)
  assert.equal(f.builds().length,0)
})
for (const message of ['transient timeout on first attempt','i/o timeout',
  'Error response from daemon: Get "https://docker.m.daocloud.io/v2/": dial tcp: lookup docker.m.daocloud.io: no such host',
  'Error response from daemon: Head "https://docker.m.daocloud.io/v2/": dial tcp 192.0.2.1:443: connect: connection refused'
]) test('a terminal network failure permits an equivalent alternate pull: '+message,t=>{
  const refs=[]
  const f=fake(t,{fault:a=>{
    if(a.includes('pull') && a.at(-1).endsWith(image)) {
      refs.push(a.at(-1))
      if(refs.length===1) return message
    }
  }})
  prepare('python-ts',f.start())
  assert.deepEqual(refs,[library+image,image])
})

test('a previous metadata timeout does not justify retrying an unknown build failure',t=>{
  let attempts=0
  const f=fake(t,{mirror:true,fault:a=>{
    if(a.includes('--load')) {
      attempts++
      return 'ERROR: failed to resolve source metadata for docker.io/library/python:3.11-slim: i/o timeout\nunknown terminal failure'
    }
  }})
  f.warm()
  assert.throws(()=>prepare('python-ts',f.start()),/download or build failed/)
  assert.equal(attempts,1)
})

test('inconclusive order between stderr and stdout prevents an alternate pull',t=>{
  let pulls=0
  const f=fake(t,{fault:a=>{
    if(a.includes('pull')) {
      pulls++
      return {status:1,stdout:'unknown terminal failure',stderr:'i/o timeout'}
    }
  }})
  assert.throws(()=>prepare('python-ts',f.start()),/unconfirmed registry failure/)
  assert.equal(pulls,1)
})

test('Python TS per-stage downloads, host network and explicit rebuild stay out of C# JS',t=>{
  const f=fake(t)
  f.warm()
  Object.assign(process.env,{PW_BUILD_NETWORK:'host',PW_PYTHON_SOURCE:'cn',PW_NPM_SOURCE:'official',
    PW_UV_CONCURRENCY:'1',PW_UV_TIMEOUT_SECONDS:'120',PW_PNPM_CONCURRENCY:'1',PW_PNPM_TIMEOUT_MS:'120000'})
  const platform=f.start()
  prepare('python-ts',platform)
  prepare('python-ts',platform,undefined,'existing')
  prepare('csharp-js',platform)
  for (const [i,args] of f.builds().entries()) {
    const ts=args.at(-1).endsWith('frontend-typescript')
    assert.equal(args.includes('--network=host'),i<5)
    assert(args.includes('PW_SOURCE=cn'))
    for (const key of ['PW_UV_CONCURRENCY','PW_UV_TIMEOUT_SECONDS','PW_PYTHON_SOURCE','PW_NPM_SOURCE','PW_PNPM_CONCURRENCY','PW_PNPM_TIMEOUT_MS'])
      assert.equal(args.includes(key+'='+process.env[key]),i<5 && ts===/^PW_(NPM|PNPM)/.test(key))
  }
  assert.equal(f.builds().length,8)
})

test('unsupported host network identifies the build stage and recovery without retrying',t=>{
  const f=fake(t,{fault:a=>a.includes('--network=host')?'network host is not supported':null})
  process.env.PW_BUILD_NETWORK='host'
  f.warm()
  assert.throws(()=>prepare('python-ts',f.start()),/Build maintenance .*unset PW_BUILD_NETWORK/)
  assert.equal(f.pulls().length,0)
})
