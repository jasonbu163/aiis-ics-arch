// 按提交或获批的本地快照复制构建输入，生成只包含白名单参数的生产候选。
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { check,digest,docker,hash,hex,inspect,json,manifest,read,run,save,vacant } from './common.mjs'
const root = resolve(import.meta.dirname,'../../..')
const pw = join(root,'platform-world')
const windows = process.platform==='win32'
const pnpm = (args,cwd) => windows
  ? run('cmd.exe',['/d','/c','pnpm',...args],{cwd})
  : run('pnpm',args,{cwd})
const profiles = {task:'TASK_INTEGRATION_PROFILE_FILE',obs:'OBSERVATION_PROFILE_FILE',plc:'PLC_FACTS_V2_PROFILE_FILE',
  consumers:'ACQ_CONSUMPTION_CREDENTIALS_FILE',performance:'PERFORMANCE_INTEGRATION_ADOPTION_FILE'}
export function settings(dir,cs=false) {
  const files=manifest(dir)
  const {frontend,backend,files:expected,...unknown}=json(join(dir,'settings.json'))
  delete files['settings.json']
  check(!Object.keys(unknown).length && Object.keys(files).length===Object.keys(expected).length,'Unexpected pending files')
  for (const [name,sha] of Object.entries(files)) {
    check((cs?name==='observation.json':Object.keys(profiles).some(key=>name===key+'.json')) && expected[name]===sha,'Profile name or digest')
    check(json(join(dir,name))?.constructor===Object,'Expected JSON object')
  }
  const page=['VITE_SUPERVISOR_PAGE_ACCESS_JSON','VITE_OPERATOR_PAGE_ACCESS_JSON','VITE_SCHEDULING_ADOPTED']
  const keys=cs?['SCHEDULING_ADOPTED','ACQUISITION_ADOPTED','SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON']:['SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON','SCHEDULING_ADOPTED','SCHEDULING_LEGACY_WRITES_PAUSED',
    'PERFORMANCE_MAPPING_INGEST_ID','PERFORMANCE_INTEGRATION_ENABLED','PERFORMANCE_INTEGRATION_EQUIPMENT_IDS_JSON',
    'PERFORMANCE_INTEGRATION_PRODUCER_IDS_JSON','PERFORMANCE_INTEGRATION_STORAGE_PROFILE','TASK_INTEGRATION_ENABLED',
    'OBSERVATION_ENABLED','PLC_FACTS_V2_ENABLED',...Object.values(profiles)]
  for (const [values,allowed] of [[frontend,page],[backend,keys]]) {
    for (const [key,value] of Object.entries(values)) {
      check(allowed.includes(key) && typeof value==='string' && !/['$\r\n\\]/.test(value),'Unsupported setting')
      if (key.endsWith('_JSON')) check(Array.isArray(JSON.parse(value)),'Expected JSON array')
      if (/_(ENABLED|ADOPTED|PAUSED)$/.test(key)) check(['true','false'].includes(value),'Expected boolean string')
    }
  }
  check((frontend.VITE_SCHEDULING_ADOPTED??'false')===(backend.SCHEDULING_ADOPTED??'false'),'Scheduling mismatch')
  for (const [name,key] of Object.entries(profiles)) {
    const file=name+'.json'
    const flag={task:'TASK_INTEGRATION_ENABLED',obs:'OBSERVATION_ENABLED',plc:'PLC_FACTS_V2_ENABLED',performance:'PERFORMANCE_INTEGRATION_ENABLED'}[name]
    if (backend[key] || backend[flag]==='true') check(files[file] && (!backend[key] || backend[key]==='/run/pw/'+file),'Missing or invalid '+file)
    if (files[file]) backend[key]='/run/pw/'+file
  }
  return {frontend,backend,files}
}
function source(front,commit,cs) {
  check(/^[a-f0-9]{40}$/.test(commit),'Invalid source revision')
  if (!windows) {
    const snapshot=json(join(root,'snapshot.json'))
    const actual=manifest(pw)
    check(snapshot.commit===commit && digest(actual)===digest(snapshot.files),'Snapshot mismatch')
    return actual
  }
  const git=(...args)=>run('git',['-C',root,...args])
  check(git('rev-parse','HEAD')===commit && !git('status','--porcelain','--untracked-files=all'),'Unconfirmed or dirty source')
  const files={}
  const deployment='platform-world/deployment/'
  const selected=['platform-world/'+front,'platform-world/backend-python',deployment+'windows',
    deployment+'python-'+front.slice(9)+'/docker-compose.prod.yml',deployment+'docker-compose.app-private.yml',
    deployment+'docker-compose.database-only.yml',deployment+'docker-compose.database-only.prod.yml']
  if (cs) selected.push(deployment+'csharp-javascript')
  for (const path of git('ls-files','-z','--',...selected).split('\0').filter(Boolean)) {
    files[path.slice(15)]=hash(readFileSync(join(root,path)))
  }
  return files
}
// 两版使用同一公开输入与编译边界。C# 严格离线，不复制原生选择器。
export function compileWeb(web,frontend,secretMarkers=[],offline=!windows) {
  const front=web.split(/[\\/]/).at(-1)
  const dist=join(web,'dist')
  const env={...parseEnv(read(join(web,'.env.example'))),...parseEnv(read(join(web,'.env.production.example'))),...frontend}
  delete env.VITE_PROXY_TARGET
  delete env.VITE_APP_PORT
  check(env.VITE_API_BASE_URL==='/api/v1' && env.VITE_FRONTEND_MOCK_ENABLED==='false' && env.VITE_LOGIN_DEMO_ACCOUNTS_ENABLED==='false','Unsafe production defaults')
  save(join(web,'.env.production'),Object.entries(env).map(([k,v])=>k+"='"+v+"'").join('\n')+'\n')
  check(process.version==='v22.19.0' && pnpm(['--version'],web)==='11.11.0','Node 22.19.0 and pnpm 11.11.0 required')
  for (const args of [['install','--frozen-lockfile',...(offline?['--offline']:[])],['check:modules'],['test:modules'],['check:access','--mode','production'],['build']]) {
    console.log(front,args.join(' '))
    pnpm(args,web)
  }
  const assets=manifest(dist)
  for (const file of Object.keys(assets).filter(n=>/\.(html|js|css)$/.test(n))) {
    const text=read(join(dist,file))
    check(!/pw006-invalid|127\.0\.0\.1:8000|localhost:8000|127\.0\.0\.1:18108/.test(text) && !secretMarkers.some(v=>text.includes(v)),'Contaminated dist')
  }
  return digest(assets)
}
export function build(state,site,commit,record,images) {
  const cs=state.backend==='csharp'

  const front='frontend-'+state.variant
  const files=source(front,commit,cs)
  const pending=join(site,'pending')
  const active=state.current
  const selected=existsSync(pending) ? pending : active && join(site,active.version,'settings')
  const config=selected ? manifest(selected) : {}
  const fingerprint=digest({files,config,commit,images})
  if (active?.fingerprint===fingerprint) return null
  const contract=digest(Object.fromEntries(Object.entries(files).filter(([name])=>name.startsWith('backend-python/') &&
    /^(backend-python\/(app|database|alembic|common|core|config|projection)\/|backend-python\/(settings|main)\.py|backend-python\/uv.lock)/.test(name))))
  check(!active || active.contract===contract,'Backend contract changed: require independent compatibility review')
  const version='v'+hex(6)
  const dir=join(site,version)
  mkdirSync(dir)
  const input=join(dir,'source')
  for (const [name,sha] of Object.entries(files)) {
    check(!name.split('/').includes('..') && !/^[\\/]|:/.test(name),'Invalid source path')
    if (!name.startsWith(front+'/') && (cs || !name.startsWith('backend-python/'))) continue
    check(!name.endsWith('/.local-business.json'),'Native selector forbidden')
    check(!/(^|\/)\.env($|\.)/.test(name) || name.endsWith('.example'),'Private env in source')
    const dest=join(input,name)
    mkdirSync(dirname(dest),{recursive:true})
    copyFileSync(join(pw,name),dest)
    check(hash(readFileSync(dest))===sha,'Source changed during copy')
  }
  save(join(dir,'source.json'),files)
  const cfg=join(dir,'settings')
  if (selected) {
    cpSync(selected,cfg,{recursive:true})
    check(digest(manifest(cfg))===digest(config),'Candidate settings changed')
  }
  else { mkdirSync(cfg); save(join(cfg,'settings.json'),{frontend:{},backend:{},files:{}}) }
  const {frontend,backend,files:privateFiles}=settings(cfg,cs)
  const app=cs?{}:parseEnv(read(join(site,'base.env')))
  Object.assign(app,backend)
  if (!cs) save(join(dir,'app.env'),Object.entries(app).map(([key,value])=>key+"='"+value+"'").join('\n')+'\n')
  const web=join(input,front)
  const tag=cs?images.csharp:state.id+'-'+version+':prod'
  const project=state.id+version
  const volume=project+'-profiles'
  const candidate={version,commit,contract,tag,project,volume,fingerprint:digest({files,config:manifest(cfg),commit,images}),dist:join(web,'dist'),nginx:join(web,'nginx.conf')}
  if (cs) {
    Object.assign(candidate,{image:images.csharp,maintenance:images.maintenance,platform:images.platform,uid:images.uid,
      logs:project+'-logs',backend:'csharp',mode:state.mode,frontend:state.frontend})
    for (const [kind,name] of [['volume',volume],['volume',candidate.logs],['network',project+'_app'],['container',project+'-backend'],['container',project+'-web']]) vacant(kind,name)
  } else for (const [kind,name] of [['volume',volume],['image',tag],['network',project+'_default'],['container',project+'-backend-python'],['container',project+'-'+front]]) vacant(kind,name)
  state.candidate=candidate
  record('build')
  candidate.assets=compileWeb(web,frontend,cs?[read(join(site,'application.secret'))]:[app.JWT_SECRET_KEY,app.MYSQL_PASSWORD],!windows||cs)
  if (cs) {
    candidate.nginx=join(dir,'nginx.conf')
    copyFileSync(join(import.meta.dirname,'../csharp-javascript/nginx.conf'),candidate.nginx)
    return candidate
  }
  candidate.conf=digest([manifest(cfg),hash(read(join(dir,'app.env'))),hash(read(candidate.nginx))])
  console.log('Building Python production image',tag)
  docker(['build','--pull=false','-t',tag,join(input,'backend-python')])
  candidate.image=inspect('image',tag).Id
  docker(['volume','create','--label','pw.site='+state.id,volume])
  docker(['run','--rm','--network','none','-v',volume+':/out','-v',cfg+':/in:ro',candidate.image,'sh','-ec',
    'chmod 700 /out; for f in "$@"; do cp "/in/$f" "/out/$f"; chmod 600 "/out/$f"; done; test "$(stat -c %u:%a /out)" = "0:700"','sh',...Object.keys(privateFiles)])
  // 调用真实私有文件加载器，候选未入业务网络。
  const validate = `
from pathlib import Path
from app.task.eligibility import get_profile as task
from app.equipment_observation.profile import get_profile as observation
from app.plc_facts.v2_config import get_profile as plc
from app.plc_facts.consumption_config import get_grants
from app.performance.integration_config import IntegrationConfig
import json, sys
expected=json.load(sys.stdin)
if Path('/run/pw/performance.json').exists():
 config=IntegrationConfig(_env_file='/app/.env')
 target=config.require_ready(json.loads(config.PERFORMANCE_INTEGRATION_EQUIPMENT_IDS_JSON)[0],json.loads(config.PERFORMANCE_INTEGRATION_PRODUCER_IDS_JSON)[0])
 assert target['serverUuid']==expected['uuid'] and target['schema']==expected['id']
if Path('/run/pw/task.json').exists(): task()
if Path('/run/pw/consumers.json').exists(): get_grants()
for name,loader in [('obs',observation),('plc',plc)]:
 if Path('/run/pw/'+name+'.json').exists():
  target=loader()['target']
  assert target['serverUuid']==expected['uuid'] and target['schema']==expected['id']
`
  docker(['run','-i','--rm','--network','none','-v',volume+':/run/pw:ro','-v',join(dir,'app.env')+':/app/.env:ro',
    candidate.image,'python','-c',validate],{input:JSON.stringify({uuid:state.uuid,id:state.id})})
  return candidate
}
