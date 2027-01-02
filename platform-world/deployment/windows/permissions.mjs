// 外置生产部署只接收两项页面授权、两项动作授权。缺省沿用当前版本，[] 显式撤销。
import {lstatSync} from 'node:fs'
import {join} from 'node:path'
import {parseEnv} from 'node:util'
import {pathToFileURL} from 'node:url'
import {check,json,read,save} from './common.mjs'
import {actions,pages,select,input} from '../lib/component-env.mjs'
const domains=['plan','performance','project','quality','system.dictionary','maintenance.records',
  'maintenance.stop_records','energy.pricing','scheduling','user']
const known=new Set([...domains.flatMap(d=>[d+'.read',d+'.write']),
  'scheduling.config','equipment.read','monitor.read','energy.consumption.read'])

export function roleInputs(fresh,legacy,current,snapshot,cs=false,web=false,existing=true) {
  const keys=web?pages:actions
  if (web || cs) return validate(select(keys,fresh,legacy,existing?current:{},snapshot,current),keys,current,cs)
  // 逐角色处理旧 actions 来源，不能把另一文件的模式借给新授权。
  checkPythonMode(fresh)
  checkPythonMode(legacy)
  checkPythonMode(current)
  // 比较有效集合时排序。发布沿用原顺序，避免等效授权触发无意义的重建。
  const prior={...snapshot}
  const selected=select(keys,fresh,legacy,existing?current:{},snapshot,current,(key,before,after)=>{
    const effective=(raw,source)=>[...parseRole(key,raw,keys,false,source).expanded].sort()
    return JSON.stringify(effective(before,prior[key]?{}:current))===JSON.stringify(effective(after,legacy))
  })
  for (const key of keys) {
    if (!(key in selected)) continue
    const source=key in fresh?fresh:snapshot[key].legacy?legacy:prior[key]?{}:current
    if (source.API_PERMISSION_MODE==='actions')
      selected[key]=JSON.stringify(parseRole(key,selected[key],keys,false,source).values)
    snapshot[key].value=selected[key]
  }
  return pythonActions(selected,current)
}

function parseRole(key,raw,keys,cs,source) {
  let values
  try { values=JSON.parse(raw) }
  catch { throw Error(key+': invalid JSON array') }
  check(Array.isArray(values) && values.every(v=>typeof v==='string' &&
    /^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(v)) && new Set(values).size===values.length,
    key+': expected distinct permission keys')
  const expanded=new Set(values)
  if (keys===actions) for (const value of values) {
    check(known.has(value)||(!cs && value==='control_agent.scopes.read'),key+': unsupported API action')
    if (/\.(write|config)$/.test(value)) expanded.add(value.slice(0,value.lastIndexOf('.'))+'.read')
  }
  if (keys===actions && !cs) {
    if (source.API_PERMISSION_MODE==='actions') values=[...expanded]
    else check(!expanded.has('scheduling.read') || values.includes('scheduling.read'),
      key+': confirm scheduling.read before migration')
  }
  return {values,expanded}
}

function validate(env,keys,previous,cs,migration=false) {
  const result={}
  const [supervisor,operator]=keys.map(key=>{
    const source=Object.hasOwn(env,key)?env:previous
    const {values,expanded}=parseRole(key,source[key]??'[]',keys,cs,source)
    result[key]=migration?[...expanded].sort():JSON.stringify(values)
    return expanded
  })
  // 单独核对旧覆盖文件时，缺项由原站点继承，不能假定另一角色为空。
  if (!migration || keys.every(k=>Object.hasOwn(env,k)))
    check([...operator].every(key=>supervisor.has(key)),keys[1]+': must be a supervisor subset')
  return result
}

export function pageGrants(source,cfg,snapshot={},existing=false) {
  const file=join(cfg,'settings.json'),doc=json(file)
  const legacy=input(join(source,'.env.production')),fresh=input(join(source,'.env.prod'))
  if (!pages.some(k=>k in fresh || k in legacy || k in snapshot)) return {}
  const installed=existing?{[pages[0]]:'[]',[pages[1]]:'[]',...doc.frontend}:doc.frontend
  const updated=roleInputs(fresh,legacy,installed,snapshot,false,true,existing)
  if (Object.keys(updated).length) {
    Object.assign(doc.frontend,updated)
    save(file,doc)
  }
  return updated
}

function pythonEnv(file) {
  const stat=lstatSync(file,{throwIfNoEntry:false})
  if (!stat) return {}
  check(stat.isFile(),'Expected regular permission env file')
  return parseEnv(read(file))
}

export function pythonGrants(source,app,snapshot,existing=false) {
  const legacy=pythonEnv(join(source,'.env.prod'))
  const fresh=snapshot?input(join(source,'../../backend-python/.env.prod')):{}
  return roleInputs(fresh,legacy,app,snapshot??{},false,false,existing)
}

// 逐角色追溯授权来自哪个文件。旧 actions 行只能解释同一文件中已有的隐含读权限。
export function pythonActions(env,previous={}) {
  for (const source of [env,previous]) checkPythonMode(source)
  return validate(env,actions,previous,false)
}

function checkPythonMode(source) {
  check(!Object.hasOwn(source,'ROLE_API_PERMISSIONS_JSON') &&
    (!Object.hasOwn(source,'API_PERMISSION_MODE') || source.API_PERMISSION_MODE==='actions'),
    'Migrate legacy API permissions before upgrading Python')
}

// 仅显式升级核对才读取旧权限文件。日常部署不回退到旧路径。
export function checkPythonMigration(mode,base=join(import.meta.dirname,'..')) {
  check(mode==='dev'||mode==='prod','Expected dev or prod')
  const old=pythonEnv(join(base,'../backend-python','.env.docker.'+mode))
  check(actions.some(key=>Object.hasOwn(old,key)),'No previous Python role overrides to compare')
  const next=pythonEnv(join(base,mode==='dev'?'.env.dev':'python-typescript/.env.prod'))
  for (const env of [old,next]) checkPythonMode(env)
  const before=validate(old,actions,{},false,true)
  const after=validate(next,actions,{},false,true)
  for (const key of actions) {
    if (!Object.hasOwn(old,key)) continue
    check(Object.hasOwn(next,key) && JSON.stringify(before[key])===JSON.stringify(after[key]),
      key+': missing or conflicting migrated grants')
  }
}

export function pythonApplication(app,grants) {
  const result={...app,...grants}
  for (const key of ['API_PERMISSION_MODE','SCHEDULING_ADOPTED','PLC_FACTS_V2_ENABLED','OBSERVATION_ENABLED',
    'PW_TARGET_JSON','PLC_FACTS_V2_PROFILE_FILE']) delete result[key]
  for (const key of ['OBSERVATION_PROFILE_FILE','OBSERVATION_SCOPES_JSON']) {
    if (!result[key]?.trim()) delete result[key]
  }
  return result
}

export function csharpGrants(source,doc,snapshot,existing=false) {
  const auth=doc.Auth
  const legacy=input(join(source,'.env.docker.prod')),fresh=snapshot?input(join(source,'.env.prod')):{}
  snapshot??={}
  if (!actions.some(k=>k in fresh || k in legacy || k in snapshot)) return false
  const updated=roleInputs(fresh,legacy,{
    [actions[0]]:auth.SupervisorPermissionsJson,[actions[1]]:auth.OperatorPermissionsJson
  },snapshot,true,false,existing)
  if (!Object.keys(updated).length || (auth.SupervisorPermissionsJson===updated[actions[0]] &&
      auth.OperatorPermissionsJson===updated[actions[1]])) return false
  auth.SupervisorPermissionsJson=updated[actions[0]]
  auth.OperatorPermissionsJson=updated[actions[1]]
  return true
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [command,mode,...extra]=process.argv.slice(2)
  if (command!=='check-migration' || !['dev','prod'].includes(mode) || extra.length) {
    console.log('node windows/permissions.mjs check-migration dev|prod')
    if (command!==undefined) process.exitCode=1
  } else {
    try {
      checkPythonMigration(mode)
      console.log('Python role overrides checked:',mode)
    } catch (error) {
      console.error(error.code?'Cannot read Python role overrides':error.message)
      process.exitCode=1
    }
  }
}
