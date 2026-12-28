// PW 新建站点的 Compose 项目名与资源冲突检查。业务库身份仍使用随机 ID。
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {check,docker,hex,read,vacant} from '../windows/common.mjs'

export function projectOptions(kind,args,pair) {
  const options=new Map()
  let reuse=false
  for(let i=0;i<args.length;) {
    const key=args[i++]
    if (key==='--use-prepared') {
      check(kind==='dev' && pair==='python-ts' && !reuse,'Only create python-ts accepts --use-prepared once')
      reuse=true
      continue
    }
    const value=args[i++]
    check(value && !options.has(key) && (key==='--task'||key==='--round'||kind==='dev' && key==='--storage'),
      'Missing, duplicate or unknown project option')
    options.set(key,value)
  }
  const task=options.get('--task'),round=options.get('--round')
  check(!task || /^ARCH-PW-(?!000)[0-9]{3}$/.test(task),'Expected --task ARCH-PW-NNN (001-999)')
  check(!round || task && /^(?!00)[0-9]{2}$/.test(round),'Expected --round 01-99 with --task')
  const project='aiis-ics-arch-'+kind+(task?'-pw'+task.slice(-3):'')+(round?'-'+round:'')
  return {project,...(reuse?{reuse}:{}),storage:options.has('--storage')?['--storage',options.get('--storage')]:[]}
}

export function siteProjects(id,db,app,dev) {
  const legacy=db===id+'db'
  check(/^pw[a-f0-9]{12}$/.test(id) && (legacy ? app===id+'app' :
    /^aiis-ics-arch-(dev|prod)(-pw(?!000)[0-9]{3}(-(?!00)[0-9]{2})?)?$/.test(app) &&
    app.startsWith(dev?'aiis-ics-arch-dev':'aiis-ics-arch-prod') && db===(dev?app:app+'-db')),
    'Invalid site projects')
}

// localEngine 已确认当前 context。标签检查覆盖已停资源，名称检查也覆盖无标签资源。
export function unusedProject(project,id,query=docker,absent=vacant) {
  const label='label=com.docker.compose.project='+project
  const message='Project occupied. Use the original site or a separate isolated round.'
  for(const command of [['ps','-aq'],['network','ls','-q'],['volume','ls','-q']])
    check(!query([...command,'--filter',label]),message)
  absent('container',project+'-mysql')
  absent('network',project+'_default')
  absent('volume',project+'_mysql_data')
  if(!id) return
  for(const role of ['backend','frontend']) absent('container',project+'-'+role+'-1')
  absent('network',project+'_web')
  for(const name of [project+'_cs_private',project+'_cs_logs',project+'_backend_logs',id+'-tls',id+'-profiles',id+'-evidence'])
    absent('volume',name)
  for(const role of ['python','typescript','csharp','javascript'])
    check(!query(['image','ls','-q',project+'-'+role+':dev']),message)
  check(!query(['image','ls','-q',id+'-backend:initial']),message)
}

export function prepareSite(site,frontend,project,id='pw'+hex(6)) {
  check(!/['\r\n$]/.test(site),'Choose a plain site path')
  const db=frontend==='dev'?project:project+'-db'
  const dev=frontend==='dev'
  if(dev) frontend='typescript'
  const save = (name, value) => writeFileSync(join(site, name), value, { flag: 'wx', mode: 0o600 })
  mkdirSync(site, { mode: 0o700 })
  mkdirSync(join(site, 'logs'), { mode: 0o700 })
  mkdirSync(join(site, 'profiles'), { mode: 0o700 })
  save('db.env', `COMPOSE_PROJECT_NAME=${db}
COMPOSE_PATH_SEPARATOR=|
COMPOSE_FILE=docker-compose.database-only.yml|docker-compose.database-only.private.yml
MYSQL_DATABASE=${id}
MYSQL_ROOT_PASSWORD=${hex(32)}
PW_TRUST_CREATORS=OFF
`)
  save('compose.env', `COMPOSE_PROJECT_NAME=${project}
COMPOSE_PATH_SEPARATOR=|
COMPOSE_FILE=python-${frontend}/docker-compose.prod.yml|docker-compose.app-private.yml
PW_DB_NETWORK=${db}_default
PW_BACKEND_IMAGE=${id}-backend:initial
PW_ENV_FILE='${site}/app.env'
PW_LOG_DIR='${site}/logs'
PW_PRIVATE_VOLUME=${id}-profiles
FRONTEND_BIND_IP=127.0.0.1
FRONTEND_HOST_PORT=18081
${dev?'':'ADMIN_BOOTSTRAP_USERNAME=\nADMIN_BOOTSTRAP_PASSWORD=\n'}`)
  save('app.env', read(join(import.meta.dirname,'../python-typescript/app.env.example')).replace(/^MYSQL_DATABASE=.*$/m, 'MYSQL_DATABASE=' + id)
    .replace(/^MYSQL_PASSWORD=.*$/m, 'MYSQL_PASSWORD=' + hex(24))
    .replace(/^JWT_SECRET_KEY=.*$/m, 'JWT_SECRET_KEY=' + hex(32)))
  console.log(`Prepared ${id} (${frontend}). Review db.env before starting MySQL.`)
}
