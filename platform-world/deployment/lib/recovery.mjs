// Dev 登录项只管理用户意图。数据库身份、Compose 与健康检查统一走 dev.mjs。
import {spawnSync} from 'node:child_process'
import {lstatSync} from 'node:fs'
import {userInfo} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {check,digest,hash,pause,save} from '../windows/common.mjs'
import {exclusive} from './bind.mjs'
import {directory,privateText,root} from './storage.mjs'
import {entryStatus,paths,setEntry,validPaths} from './autostart.mjs'

const site=join(root,'dev')
const file=name=>join(site,name)
const record=file('recovery.json')
const present=path=>!!lstatSync(path,{throwIfNoEntry:false})
const state=name=>privateText(file(name))
const home=()=>userInfo().homedir

// 读取旧登记时丢弃应用指纹，更新中断只暂停自动登录，不拦截显式 up。
function load() {
  if (!present(record)) return null
  const {data,checksum}=JSON.parse(state('recovery.json'))
  const {local,mode,run,pair,paths:p,autoBlocked=false,updating=false}=data
  check(checksum===digest(data) && [1,2].includes(data.version) &&
    local.site===site && local.uid===process.getuid() && local.home===home() &&
    ['auto','manual','off'].includes(mode) && typeof run==='boolean' &&
    typeof updating==='boolean' && typeof autoBlocked==='boolean' &&
    p.key===hash(site+'\n'+local.uid),'Check the original recovery registration and user')
  return {version:2,local:{site,uid:local.uid,home:local.home},mode,run,pair,paths:p,
    autoBlocked,updating,uuid:data.version===1?state('ready'):data.uuid}
}
function persist(data) {
  save(record,{data,checksum:digest(data)})
}
function result(action,stage,ok) {
  const time=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'}).format(new Date())
  const summary={time:time+' +08:00',action,stage,ok}
  save(file('recovery-result.json'),{summary,checksum:digest(summary)})
}
function status(data) {
  let last=null
  if (present(file('recovery-result.json'))) {
    const {summary,checksum}=JSON.parse(state('recovery-result.json'))
    last=checksum===digest(summary)?summary:'invalid result'
  }
  const entry=data?entryStatus(data.paths):'absent'
  console.log('Registration only, not live status',JSON.stringify({mode:data?.mode||'off',run:data?.run,
    pair:data?.pair,updating:data?.updating,autoBlocked:data?.autoBlocked,entry,
    valid:entry==='owned' && data.mode==='auto' && validPaths(data.paths),last}))
}
function loginAllowed(data,key) {
  return data?.mode==='auto' && data.run && data.pair==='python-ts' && !data.updating && !data.autoBlocked &&
    data.paths.key===key && entryStatus(data.paths)==='owned'
}

// 方德桌面可能未激活 graphical-session.target。仅对显式启用的原用户启动 Desktop。
function waitDesktop(key) {
  const data=load()
  if (!loginAllowed(data,key)) return false
  const p=data.paths
  if (!validPaths(p)) return null
  const env={HOME:home(),PATH:process.env.PATH}
  const endpoint=spawnSync(p.docker,['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'],
    {timeout:5000,encoding:'utf8',env})
  check(endpoint.status===0 && endpoint.stdout.trim()==='unix://'+join(home(),'.docker/desktop/docker.sock'),
    'Select the original local Docker Desktop socket')
  const ready=()=>spawnSync(p.docker,['--context','desktop-linux','info','--format','{{.ID}}'],
    {timeout:5000,stdio:'ignore',env}).status===0
  if (ready()) return true
  spawnSync('/usr/bin/systemctl',['--user','start','--no-block','docker-desktop.service'],
    {timeout:10000,stdio:'ignore'})
  const until=Date.now()+120000
  while (Date.now()<until) {
    if (!loginAllowed(load(),key)) return false
    if (ready()) return true
    pause()
  }
  return null
}

function enable(data,auto,work) {
  console.log('Trust this checkout and LAN. Login runs local code and restores published ports.')
  const p=paths(site,home())
  check(!data || data.paths.entry===p.entry,'Check the original XDG directory')
  const next={version:2,local:{site,uid:process.getuid(),home:home()},paths:p,mode:auto?'auto':'manual',
    run:data?.run??true,pair:'python-ts',autoBlocked:data?.autoBlocked??false,updating:false,uuid:state('ready')}
  check(!data || data.uuid===next.uuid,'Restore the original database identity')
  if (!data || data.mode==='off' || data.updating) work('enable')
  const installed=entryStatus(p)==='owned'
  setEntry(p,auto)
  try { persist(next) } catch (error) {
    if (auto && !installed) setEntry(p,false)
    throw error
  }
  result('enable','registered',true)
  console.log('Recovery mode:',next.mode,'run:',next.run)
}

export function recovery(action,command,args,work) {
  check(process.platform==='linux' && !present(resolve(root,'../../.local/pw-dev')),'Expected an existing Linux Desktop Dev site')
  for (const path of [dirname(root),root,site]) directory(path,false,false)
  const manage=action==='recovery',login=manage && command==='login'
  if (manage || action==='recover') {
    check(manage?(['disable','status','enable'].includes(command) && !args.length ||
      command==='enable' && args.length===1 && args[0]==='--auto-start' ||
      login && args.length===1 && /^[a-f0-9]{64}$/.test(args[0])):
      command==='python-ts' && !args.length,'Invalid Dev recovery arguments')
  }
  // 等待时不持锁，允许 stop 或 disable 取消本次登录。
  const ready=login?waitDesktop(args[0]):true
  if (ready===false) return
  return exclusive(site,()=>{
    const data=load()
    if (manage && command==='status') return status(data)
    if (manage && command==='disable') {
      if (data) {
        data.mode='off'
        persist(data)
        setEntry(data.paths,false)
      }
      console.log('Recovery disabled. Services unchanged.')
      return
    }
    if (manage && command==='enable') return enable(data,args[0]==='--auto-start',work)
    if (login && !loginAllowed(data,args[0])) return
    const resume=login || action==='recover'
    if (!data || data.mode==='off') {
      check(!resume,'Enable recovery first')
      return work()
    }
    if (action==='stop') {
      data.run=false
      persist(data)
      console.log('Stop intent saved. Automatic start blocked.')
    }
    const verb=login?'login':action
    let stage='site'
    try {
      if (login) {
        stage='Desktop readiness timeout'
        check(ready,'Check Docker Desktop and the user service')
        process.env.PATH=[dirname(data.paths.docker),dirname(data.paths.node),'/usr/bin','/bin'].join(':')
        process.env.DOCKER_CONTEXT='desktop-linux'
      }
      stage='database identity'
      check(data.uuid===state('ready'),'Restore the registered database UUID')
      if (resume) check(state('pair').trim()==='python-ts','Use up to select Python + TS')
      if (action!=='stop') {
        data.autoBlocked=true
        persist(data)
      }
      stage='Dev '+verb
      work(resume?'recover':undefined)
      data.updating=false
      if (action!=='stop') {
        data.pair=state('pair').trim()
        data.run=true
        data.autoBlocked=false
      }
      persist(data)
      result(verb,'complete',true)
    } catch (error) {
      result(verb,stage,false)
      throw error
    }
  })
}
