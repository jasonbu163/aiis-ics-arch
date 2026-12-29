// 模拟互相独立的本机引擎和 Docker CLI，禁止访问真实服务。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {homedir,userInfo} from 'node:os'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {localEngine,platformOf,siteEngine,builder} from '../lib/engine.mjs'
import {matchesSource} from '../lib/bind.mjs'

const native='unix:///var/run/docker.sock'
const desktop='unix://'+userInfo().homedir+'/.docker/desktop/docker.sock'
const endpoints=[['linux',native],['linux',desktop],['darwin','unix://'+homedir()+'/.docker/run/docker.sock'],
  ['win32','npipe:////./pipe/dockerDesktopLinuxEngine']]
function engine(host,socket,arch='amd64',overrides={}) {
  const context=socket===native?'default':'desktop-linux',env={...overrides.env}
  const info={ID:context,Architecture:arch,OSType:'linux',OperatingSystem:socket===native?'Linux':'Docker Desktop',...overrides.info}
  const calls=[]
  function call(...args) {
    calls.push(args)
    if (args[0]==='context') {
      if (args[1]==='show') return context
      assert.equal(args[2],context)
      return socket
    }
    assert.deepEqual(args.slice(0,2),['--context',context])
    if (args[2]==='info') return JSON.stringify(info)
    assert.equal(args[2],'compose')
    return overrides.help?.[args[3]]??overrides.help??'--format --wait --no-build --no-recreate --pull'
  }
  return {calls,env,context,start:action=>localEngine(action,call,host,env)}
}

test('only Dev enables the current user Linux Desktop socket, with no default fallback',()=>{
  for (const [host,socket] of endpoints) for (const arch of ['amd64','arm64']) {
    for (const action of ['prepare','create','up','switch','rebuild','logs','status','stop','init-dev']) {
      const e=engine(host,socket,arch)
      assert.equal(e.start(action),'linux/'+arch)
      assert.equal(e.env.DOCKER_CONTEXT,e.context)
      assert.equal(e.calls.some(a=>a.includes('default')),socket===native)
      assert.equal(matchesSource('/host_mnt/home/data','/home/data','linux'),socket===desktop)
    }
    if (socket===desktop) assert.throws(()=>engine(host,socket).start())
    else assert.equal(engine(host,socket).start(),'linux/amd64')
  }
  for(const path of ['unix:///home/another/.docker/desktop/docker.sock',native,'ssh://remote','tcp://localhost:2375'])
    assert.throws(()=>platformOf('linux','desktop-linux',path,null,true))
  for (const env of [{DOCKER_HOST:native},{BUILDKIT_HOST:'tcp://remote'},{BUILDX_BUILDER:'default'},{DOCKER_DEFAULT_PLATFORM:'linux/arm64'}])
    assert.throws(()=>engine('linux',desktop,'amd64',{env}).start('prepare'))
  for (const action of ['status','logs','stop','recover']) {
    const local=engine('linux',desktop,'amd64',{env:{BUILDX_BUILDER:'other'}})
    local.start(action)
    assert(!local.calls.some(a=>a.includes('compose')||a.includes('buildx')))
  }
  for (const info of [{OperatingSystem:'Debian'},{OSType:'windows'},{Architecture:'unknown'},{ID:''}])
    assert.throws(()=>engine('linux',desktop,'amd64',{info}).start('prepare'))
  assert.throws(()=>engine('linux',desktop,'amd64',{help:'--format --wait-timeout'}).start('create'),/up --wait/)
})

test('Dev accepts an ID change only for existing sites on the same local endpoint',()=>{
  const base=resolve(import.meta.dirname,'../../../.local/ARCH-PW-034')
  mkdirSync(base,{recursive:true})
  const site=mkdtempSync(join(base,'engine-'))
  try {
    engine('linux',desktop).start('create')
    assert.throws(()=>siteEngine(site))
    writeFileSync(join(site,'engine.json'),JSON.stringify(siteEngine(site,true)))
    siteEngine(site)
    engine('linux',desktop,'amd64',{info:{ID:'replacement'}}).start('up')
    assert.throws(()=>siteEngine(site),/original Dev engine/)
    siteEngine(site,false,true)
    for (const other of [engine('linux',native),engine('linux',desktop,'arm64')]) {
      other.start('status')
      assert.throws(()=>siteEngine(site,false,true),/original Dev engine/)
    }
    engine('linux',desktop).start('up')
    siteEngine(site)
    writeFileSync(join(site,'engine.json'),JSON.stringify({...siteEngine(site,true),id:''}))
    assert.throws(()=>siteEngine(site,false,true),/original Dev engine/)
  } finally {rmSync(site,{recursive:true})}
})

test('Dev restart on every host ignores inactive builders and changed engine IDs, never a changed socket',()=>{
  const base=resolve(import.meta.dirname,'../../../.local/DIRECT-dev-simplify')
  mkdirSync(base,{recursive:true})
  const site=mkdtempSync(join(base,'restart-'))
  try {
    for (const [host,socket] of endpoints) {
      engine(host,socket).start('create')
      const initial=siteEngine(site,true)
      const path=join(site,'engine.json')
      writeFileSync(path,JSON.stringify(initial))
      const e=engine(host,socket,'amd64',{env:{BUILDX_BUILDER:'unused'},info:{ID:'new'}})
      e.start('up')
      siteEngine(site,false,true)
      writeFileSync(path,JSON.stringify({...initial,endpoint:'other'}))
      assert.throws(()=>siteEngine(site,false,true),/original Dev engine/)
    }
  } finally {rmSync(site,{recursive:true})}
})

test('wrong driver, stopped, remote, different architecture or missing load stop before builds',()=>{
  engine('linux',desktop).start('prepare')
  const data='Driver: docker\nEndpoint: desktop-linux\nStatus: running\nPlatforms: linux/amd64*, linux/arm64'
  const help='--builder --platform --progress --load'
  for (const [match,value] of [['docker','docker-container'],['desktop-linux','default'],['running','stopped'],['amd64','386'],['--load','']]) {
    assert.throws(()=>builder('linux/amd64',args=>(args.includes('--help')?help:data).replace(match,value)))
  }
})

test('Compose checks follow the requested operation and target pair',()=>{
  for (const action of ['create','up','switch','rebuild']) for (const pair of ['python-ts','csharp-js']) {
    const help={config:'--format',up:'--wait --no-build --no-recreate',start:'--wait',create:'--no-build --no-recreate'}
    if (action==='create') help.up+=' --pull'
    const probe=flags=>engine('linux',native,'amd64',{help:flags}).start({action,pair})
    assert.equal(probe(help),'linux/amd64')
    for (const [cmd,flags] of Object.entries(help)) for (const flag of flags.split(' ')) {
      const run=()=>probe({...help,[cmd]:flags.replace(flag,'')})
      if (cmd==='start' && action==='create' || cmd==='create' && pair!=='csharp-js')
        assert.equal(run(),'linux/amd64')
      else assert.throws(run,new RegExp(cmd+' '+flag))
    }
  }
})
