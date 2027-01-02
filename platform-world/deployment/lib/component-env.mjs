// 按站点和组合解析公开配置。候选记录由调用方在成功后随站点或版本提交。
import {lstatSync} from 'node:fs'
import {join} from 'node:path'
import {parseEnv} from 'node:util'
import {check,read} from '../windows/common.mjs'

export const pages=['VITE_SUPERVISOR_PAGE_ACCESS_JSON','VITE_OPERATOR_PAGE_ACCESS_JSON']
export const actions=['SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON']
export const brand=['SYSTEM_NAME_ZH_CN','SYSTEM_NAME_EN_US','SYSTEM_SUBTITLE_ZH_CN','SYSTEM_SUBTITLE_EN_US',
  'BRAND_LOGO_FILE','BRAND_LOGO_ALIGN','BRAND_GLOW_LEFT','BRAND_GLOW_CENTER','BRAND_GLOW_RIGHT'].map(k=>'VITE_'+k)
export const development=[...pages,...brand,'VITE_REQUEST_TIMEOUT','VITE_FRONTEND_MOCK_ENABLED',
  'VITE_LOGIN_DEMO_ACCOUNTS_ENABLED','VITE_SCHEDULING_ADOPTED']

export function input(file) {
  const stat=lstatSync(file,{throwIfNoEntry:false})
  if (!stat) return {}
  check(stat.isFile() && stat.nlink===1,'Expected a regular environment file')
  return parseEnv(read(file))
}

export function directories(base,cs) {
  return {front:join(base,'..',cs?'frontend-javascript':'frontend-typescript'),
    back:join(base,'..',cs?'backend-csharp':'backend-python'),
    pair:join(base,cs?'csharp-javascript':'python-typescript')}
}

// 仅明确接管的键屏蔽旧输入。首次遇到旧值和现站不一致时不能推断操作者意图。
export function select(keys,fresh,legacy,current,snapshot,defaults={},equivalent) {
  const result={}
  for (const key of keys) {
    const entry=snapshot[key]
    const owned=Object.hasOwn(fresh,key)||entry?.owned===true
    const prior=entry?.value??current[key]
    const value=fresh[key]??(owned?prior:legacy[key]??prior)??defaults[key]
    if (value===undefined) continue
    check(typeof value==='string' && !/['$\\\r\n\0]/.test(value),'Unsupported character in '+key)
    if (legacy[key]!==undefined && legacy[key]!==value)
      console.warn(key+': component setting overrides legacy file')
    // 仅连续来自旧文件的键可按旧路径更新。缺失一次后重新出现须重新比对。
    const fromLegacy=!owned && legacy[key]!==undefined
    if (fromLegacy && !entry?.legacy && prior!==undefined && prior!==value) {
      let same=false
      if (equivalent) same=equivalent(key,prior,value)
      else if (key.endsWith('_JSON')) {
        try { same=JSON.stringify(JSON.parse(prior))===JSON.stringify(JSON.parse(value)) } catch {}
      }
      check(same,key+': legacy file conflicts with installed value. Confirm in component file')
    }
    result[key]=value
    snapshot[key]=fromLegacy?{owned,value,legacy:true}:{owned,value}
  }
  return result
}
