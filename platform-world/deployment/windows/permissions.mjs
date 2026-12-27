// 外置生产部署只接收两项页面授权、两项动作授权。缺省沿用当前版本，[] 显式撤销。
import {existsSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {parseEnv} from 'node:util'
import {check,json,read,save} from './common.mjs'

const pages=['VITE_SUPERVISOR_PAGE_ACCESS_JSON','VITE_OPERATOR_PAGE_ACCESS_JSON']
const actions=['SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON']
const domains=['plan','performance','project','quality','system.dictionary','maintenance.records',
  'maintenance.stop_records','energy.pricing','scheduling','user']
const known=new Set([...domains.flatMap(d=>[d+'.read',d+'.write']),
  'scheduling.config','equipment.read','monitor.read','energy.consumption.read'])

function overrides(file,keys,previous,cs=false) {
  if (!existsSync(file)) return {}
  check(lstatSync(file).isFile(),'Expected regular permission env file')
  const env=parseEnv(read(file))
  if (!keys.some(k=>Object.hasOwn(env,k))) return {}
  const result={}
  const [supervisor,operator]=keys.map(key=>{
    let values
    try { values=JSON.parse(env[key]??previous[key]??'[]') }
    catch { throw Error(key+': invalid JSON array') }
    check(Array.isArray(values) && values.every(v=>typeof v==='string' &&
      /^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(v)) && new Set(values).size===values.length,
      key+': expected distinct permission keys')
    result[key]=JSON.stringify(values)
    const expanded=new Set(values)
    if (keys===actions) for (const value of values) {
      check(known.has(value)||(!cs && value==='control_agent.scopes.read'),key+': unsupported API action')
      if (/\.(write|config)$/.test(value)) expanded.add(value.slice(0,value.lastIndexOf('.'))+'.read')
    }
    return expanded
  })
  check([...operator].every(key=>supervisor.has(key)),keys[1]+': must be a supervisor subset')
  return result
}

export function pageGrants(source,cfg) {
  const file=join(cfg,'settings.json'),doc=json(file)
  const updated=overrides(join(source,'.env.production'),pages,doc.frontend)
  if (Object.keys(updated).length) {
    Object.assign(doc.frontend,updated)
    save(file,doc)
  }
  return updated
}

export function pythonGrants(source,app) {
  return overrides(join(source,'.env.docker.prod'),actions,app)
}

export function csharpGrants(source,doc) {
  const auth=doc.Auth
  const updated=overrides(join(source,'.env.docker.prod'),actions,{
    [actions[0]]:auth.SupervisorPermissionsJson,[actions[1]]:auth.OperatorPermissionsJson
  },true)
  if (!Object.keys(updated).length || (auth.SupervisorPermissionsJson===updated[actions[0]] &&
      auth.OperatorPermissionsJson===updated[actions[1]])) return false
  auth.SupervisorPermissionsJson=updated[actions[0]]
  auth.OperatorPermissionsJson=updated[actions[1]]
  return true
}
