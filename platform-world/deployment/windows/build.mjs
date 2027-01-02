// 按提交或获批的本地快照复制构建输入，生成只包含白名单参数的生产候选。
import {brand,input,select} from '../lib/component-env.mjs'
import {pageGrants,pythonGrants,pythonActions,pythonApplication} from './permissions.mjs'
import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { buildSource,check,digest,docker,hash,hex,inspect,json,manifest,read,run,save,vacant } from './common.mjs'
const root = resolve(import.meta.dirname,'../../..')
const pw = join(root,'platform-world')
const windows = process.platform==='win32'
function pnpm(args,cwd) {
  const registry=buildSource()==='official'?'https://registry.npmjs.org/':'https://registry.npmmirror.com/'
  const options={cwd,env:{...process.env,pnpm_config_registry:registry}}
  // Vite 进程环境优先于文件，避免终端残留的角色配置覆盖版本快照。
  for (const key of Object.keys(options.env)) if (/^VITE_/i.test(key)) delete options.env[key]
  return windows ? run('cmd.exe',['/d','/c','pnpm',...args],options) : run('pnpm',args,options)
}
const profiles = {task:'TASK_INTEGRATION_PROFILE_FILE',obs:'OBSERVATION_PROFILE_FILE',
  consumers:'ACQ_CONSUMPTION_CREDENTIALS_FILE'}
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
  const keys=cs?['SCHEDULING_ADOPTED','ACQUISITION_ADOPTED','SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON']:['SUPERVISOR_API_PERMISSIONS_JSON','OPERATOR_API_PERMISSIONS_JSON','OBSERVATION_SCOPES_JSON','SCHEDULING_LEGACY_WRITES_PAUSED',
    'PERFORMANCE_MAPPING_INGEST_ID','TASK_INTEGRATION_ENABLED',...Object.values(profiles)]
  for (const [values,allowed] of [[frontend,page],[backend,keys]]) {
    for (const [key,value] of Object.entries(values)) {
      check(allowed.includes(key) && typeof value==='string' && !/['$\r\n\\]/.test(value),'Unsupported setting')
      // 观测范围由候选镜像的实际加载器验证，显式私有文件具有优先权。
      if (key.endsWith('_JSON') && key!=='OBSERVATION_SCOPES_JSON') {
        try { check(Array.isArray(JSON.parse(value)),'Expected JSON array') }
        catch { throw Error(key+': expected JSON array') }
      }
      if (/_(ENABLED|ADOPTED|PAUSED)$/.test(key)) check(['true','false'].includes(value),'Expected boolean string')
    }
  }
  if (cs) check((frontend.VITE_SCHEDULING_ADOPTED??'false')===(backend.SCHEDULING_ADOPTED??'false'),'Scheduling mismatch')
  for (const [name,key] of Object.entries(profiles)) {
    const file=name+'.json'
    if (backend[key] || (name==='task' && backend.TASK_INTEGRATION_ENABLED==='true')) check(files[file] && (!backend[key] || backend[key]==='/run/pw/'+file),'Missing or invalid '+file)
    if (files[file]) backend[key]='/run/pw/'+file
  }
  return {frontend,backend,files}
}
function source(front,commit,cs) {
  check(/^[a-f0-9]{40}$/.test(commit),'Invalid source revision')
  if (process.platform==='darwin') {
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
    deployment+'python-typescript/app.env.example',
    deployment+'docker-compose.database-only.yml',deployment+'docker-compose.database-only.prod.yml']
  if (cs) selected.push(deployment+'csharp-javascript')
  for (const path of git('ls-files','-z','--',...selected).split('\0').filter(Boolean)) {
    files[path.slice(15)]=hash(readFileSync(join(root,path)))
  }
  return files
}
// 只从本机前端生产配置选取公开品牌字段。开发配置和其他现场图片不进入生产副本。
export function productionBrand(sourceDir,web,snapshot={},previous) {
  const legacyFile=join(sourceDir,'.env.production')
  const legacy=input(legacyFile),fresh=input(join(sourceDir,'.env.prod'))
  const installed=previous && !brand.every(key=>key in snapshot)?input(join(previous,'.env.production')):{}
  const values=select(brand,fresh,legacy,installed,snapshot)
  if (previous) {
    for (const key of brand) {
      const value=values[key]?.trim().toLowerCase()
      check(value!==undefined && (value || key.startsWith('VITE_SYSTEM_SUBTITLE_')),
        'Restore original production branding or confirm '+key)
      if (key==='VITE_BRAND_LOGO_ALIGN') check(['left','center','right'].includes(value),'Invalid '+key)
      if (key.startsWith('VITE_BRAND_GLOW_'))
        check(['light','high-light','hight-light','accent','none'].includes(value),'Invalid '+key)
    }
  } else {
    const defaults=input(join(web,'.env.example'))
    for (const key of brand) if (!(key in values) && key in defaults)
      snapshot[key]={owned:false,value:defaults[key]}
  }
  const name=values.VITE_BRAND_LOGO_FILE?.trim()
  if (name && name!=='demo-organization-logo.svg') {
    check(/^[\p{L}\p{N}_ -][\p{L}\p{N}_. -]*\.(png|svg|webp|jpe?g)$/iu.test(name) && !name.includes('..'),
      'VITE_BRAND_LOGO_FILE must be a local PNG, SVG, WebP or JPEG filename')
    const folder=join(sourceDir,'src/assets/brand')
    const logo=join(folder,name)
    const stat=lstatSync(logo,{throwIfNoEntry:false})
    check(['src','src/assets','src/assets/brand'].every(p=>lstatSync(join(sourceDir,p),{throwIfNoEntry:false})?.isDirectory()) &&
      stat?.isFile() && stat.nlink===1,
      'Missing or linked VITE_BRAND_LOGO_FILE in src/assets/brand')
    copyFileSync(logo,join(web,'src/assets/brand',name))
  }
  return values
}
// 外置部署始终创建独立的候选目录。未更新的一侧复用已验证的镜像或静态文件。
export function stageExternal(state,site,commit,refreshWeb,image,ports,inputs=structuredClone(state.current.inputs??{})) {
  const old=state.current, cs=state.backend==='csharp'
  const version='v'+hex(6), project=state.id+version
  const dir=join(site,version), prior=join(site,old.version)
  const front='frontend-'+state.variant
  const web=join(dir,'source',front)
  const cfg=join(dir,'settings'), runtime=cs?'runtime.json':'app.env'
  const c={...old,version,project,ports,inputs,dist:join(web,'dist'),nginx:join(dir,'nginx.conf'),
    webCommit:refreshWeb?commit:old.webCommit??old.commit,apiCommit:image?commit:old.apiCommit??old.commit}
  delete c.api
  delete c.web
  delete c.fingerprint
  mkdirSync(dir)
  cpSync(join(prior,'settings'),cfg,{recursive:true})
  copyFileSync(join(prior,runtime),join(dir,runtime))
  const configHash=nginx=>digest([manifest(cfg),hash(read(join(dir,runtime))),hash(read(nginx))])
  check(configHash(old.nginx)===old.conf,'Runtime changed during update')
  if (image && !cs) {
    const file=join(dir,runtime), app=parseEnv(read(file))
    const grants=pythonGrants(join(pw,'deployment','python-typescript'),app,inputs,true)
    saveApp(file,pythonApplication(app,grants))
  }
  if (refreshWeb) {
    const files=source(front,commit,cs)
    for (const [name,sha] of Object.entries(files)) {
      if (!name.startsWith(front+'/')) continue
      check(!name.split('/').includes('..') && !name.endsWith('/.local-business.json') &&
        (!/(^|\/)\.env($|\.)/.test(name) || name.endsWith('.example')),'Unexpected frontend input')
      const dest=join(dir,'source',name)
      mkdirSync(dirname(dest),{recursive:true})
      copyFileSync(join(pw,name),dest)
      check(hash(readFileSync(dest))===sha,'Source changed during copy')
    }
    const {frontend}=settings(cfg,cs)
    Object.assign(frontend,pageGrants(join(pw,front),cfg,inputs,true),productionBrand(join(pw,front),web,inputs,join(prior,'source',front)))
    const app=parseEnv(read(join(site,'base.env')))
    c.assets=compileWeb(web,frontend,[app.JWT_SECRET_KEY,app.MYSQL_PASSWORD],false)
    copyFileSync(cs?join(import.meta.dirname,'../csharp-javascript/nginx.conf'):join(web,'nginx.conf'),c.nginx)
  } else {
    // 非 Web 更新不读工作树配置，但旧版只保留过构建输入时需把公开品牌带到下一版。
    if (!brand.every(key=>key in inputs)) {
      const installed=input(join(prior,'source',front,'.env.production'))
      for (const key of brand) if (key in installed) inputs[key]??={owned:false,value:installed[key]}
    }
    mkdirSync(web,{recursive:true})
    cpSync(old.dist,c.dist,{recursive:true})
    const assets=manifest(c.dist)
    publicAssets(c.dist,assets)
    check(digest(assets)===old.assets,'Static files changed during copy')
    copyFileSync(old.nginx,c.nginx)
  }
  c.conf=configHash(c.nginx)
  if (image) {
    c.image=image
    c.tag=cs?image:project+':prod'
    if (!cs) docker(['tag',image,c.tag])
  }
  c.commit=c.apiCommit===c.webCommit?c.apiCommit:'api='+c.apiCommit+' web='+c.webCommit
  return c
}
function publicAssets(dist,assets) {
  // Linux 运维入口使用 umask 077。只让 Nginx 能读取挂载的公开静态文件。
  if (process.platform==='linux') {
    chmodSync(dist,0o755)
    for (const name of Object.keys(assets)) {
      const file=join(dist,name)
      chmodSync(file,0o644)
      for (let dir=dirname(file);dir!==dist;dir=dirname(dir)) chmodSync(dir,0o755)
    }
  }
}
// 两版使用同一公开输入与编译边界。单套 C# 严格离线，不复制原生选择器。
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
  publicAssets(dist,assets)
  for (const file of Object.keys(assets).filter(n=>/\.(html|js|css)$/.test(n))) {
    const text=read(join(dist,file))
    check(!/pw006-invalid|127\.0\.0\.1:8000|localhost:8000|127\.0\.0\.1:18108/.test(text) && !secretMarkers.some(v=>text.includes(v)),'Contaminated dist')
  }
  return digest(assets)
}
function saveApp(file,app) {
  save(file,Object.entries(app).map(([key,value])=>key+"='"+value+"'").join('\n')+'\n')
}
export function build(state,site,commit,record,images,runtimePassword,inputs={}) {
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
  let app=cs?{}:parseEnv(read(join(site,'base.env')))
  if (cs) Object.assign(app,backend)
  else {
    const prior=active?parseEnv(read(join(site,active.version,'app.env'))):app
    for (const key of ['OBSERVATION_PROFILE_FILE','ACQ_CONSUMPTION_CREDENTIALS_FILE']) {
      check(!prior[key] || backend[key],'Retain approved private files in pending settings')
    }
    if (prior.OBSERVATION_SCOPES_JSON && !Object.hasOwn(backend,'OBSERVATION_SCOPES_JSON'))
      app.OBSERVATION_SCOPES_JSON=prior.OBSERVATION_SCOPES_JSON
    app=pythonApplication({...app,...backend},pythonActions(backend,prior))
    if (state.external) Object.assign(app,pythonGrants(join(pw,'deployment','python-typescript'),app,inputs))
    saveApp(join(dir,'app.env'),app)
  }
  const web=join(input,front)
  if (state.external) Object.assign(frontend,pageGrants(join(pw,front),cfg,inputs),productionBrand(join(pw,front),web,inputs))
  const tag=cs?images.csharp:state.id+'-'+version+':prod'
  const project=state.id+version
  const volume=project+'-profiles'
  const candidate={version,commit,contract,tag,project,volume,fingerprint:digest({files,config:manifest(cfg),commit,images}),dist:join(web,'dist'),nginx:join(web,'nginx.conf')}
  if (cs) {
    Object.assign(candidate,{image:images.csharp,maintenance:images.maintenance,platform:images.platform,uid:images.uid,
      logs:project+'-logs',backend:'csharp',mode:state.mode,frontend:state.frontend})
    for (const [kind,name] of [['volume',volume],['volume',candidate.logs],['network',project+'_app'],['container',project+'-backend'],['container',project+'-web']]) vacant(kind,name)
  } else for (const [kind,name] of [['volume',volume],['image',tag],['network',project+'_default'],['container',project+'-backend-python'],['container',project+'-'+front]]) vacant(kind,name)
  if (state.external) candidate.inputs=inputs
  state.candidate=candidate
  record('build')
  candidate.assets=compileWeb(web,frontend,cs?[runtimePassword??read(join(site,'application.secret'))]:[app.JWT_SECRET_KEY,app.MYSQL_PASSWORD],process.platform==='darwin'||(cs&&!state.shared))
  if (cs) {
    candidate.nginx=join(dir,'nginx.conf')
    copyFileSync(join(import.meta.dirname,'../csharp-javascript/nginx.conf'),candidate.nginx)
    return candidate
  }
  candidate.conf=digest([manifest(cfg),hash(read(join(dir,'app.env'))),hash(read(candidate.nginx))])
  console.log('Building Python production image',tag)
  if (state.shared) docker(['tag',state.maintenance,tag])
  else docker(['build','--pull=false','-t',tag,join(input,'backend-python')])
  candidate.image=inspect('image',tag).Id
  docker(['volume','create','--label','pw.site='+state.id,volume])
  docker(['run','--rm','--network','none','-v',volume+':/out','-v',cfg+':/in:ro',candidate.image,'sh','-ec',
    'chmod 700 /out; for f in "$@"; do cp "/in/$f" "/out/$f"; chmod 600 "/out/$f"; done; test "$(stat -c %u:%a /out)" = "0:700"','sh',...Object.keys(privateFiles)])
  // 调用真实私有文件加载器，候选未入业务网络。
  const validate = `
from pathlib import Path
from app.task.eligibility import get_profile as task
from app.equipment_observation.profile import get_profile as observation
from app.plc_facts.consumption_config import get_grants
if Path('/run/pw/task.json').exists(): task()
if Path('/run/pw/consumers.json').exists(): get_grants()
observation()
`
  docker(['run','-i','--rm','--network','none','-v',volume+':/run/pw:ro','-v',join(dir,'app.env')+':/app/.env:ro',
    candidate.image,'python','-c',validate])
  return candidate
}
