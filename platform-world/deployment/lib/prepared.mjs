// 只复用操作者明确选定的本机成品。标签定位候选，不承担来源证明。
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {buildSource,check,docker,hash,inspect,run} from '../windows/common.mjs'
import {candidate} from './prepare.mjs'
import {localEngine,siteEngine} from './engine.mjs'
import {inspectImage,mysqlDev} from './images.mjs'
import {image} from './storage.mjs'

const root=resolve(import.meta.dirname,'../..')
const roles=['maintenance','python','typescript']
const py=['pyproject.toml','uv.lock']
const ts=['package.json','pnpm-lock.yaml','pnpm-workspace.yaml']
const copied=['alembic','app','common','config','core','database','projection','scripts/maintenance','alembic.ini','main.py','settings.py']
const commands=[
  ['python','main.py'],['uv','run','--no-sync','python','run.py'],['pnpm','run','dev','--host','0.0.0.0']
]
// 每对仅允许已审阅的旧版和加入下载参数的新版。COPY、基础摘要、入口等其他变化需重新评估。
const recipes={
  'backend-python/Dockerfile':['7b7e28e9017c253779babd3e5088876798e6a8b0d476eed33ea6dcc3bcba940b','05185d68b4118c6dfae87992955623371ece99d667c34a9b60c583c297fe4640'],
  'backend-python/Dockerfile.dev':['5d4f9ff30c947183ca28375ffe94599d2573e84aab23534085d9c91cf51a740b','eb229bcdfea3a9578b0752e75f3151a7ec8e37e4129de0466f0992c1a1e13a67'],
  'frontend-typescript/Dockerfile.dev':['45470fe1907f2cca28df1c4b02742fe2851ee8d170793c228be38bf2993fd725','2fd95cf58899bab511e9ea4b618144533c5317e9057cadc339cd9b934ae6dd18']
}

export function receipt(env=process.env) {
  const keys=['COMMIT',...roles.map(r=>r.toUpperCase())].map(k=>'PW_PREPARED_'+k)
  const missing=keys.filter(k=>!env[k])
  check(!missing.length,'Missing '+missing.join(', ')+'. Compare the original trusted build record with git rev-parse HEAD and docker image inspect (full Id).')
  const [commit,...ids]=keys.map(k=>env[k])
  check(/^[a-f0-9]{40}$/.test(commit) && ids.every(id=>/^sha256:[a-f0-9]{64}$/.test(id)) &&
    new Set(ids).size===3,'Expected original full commit and three distinct full image IDs')
  return {commit,ids}
}

function included(path) {
  if (path==='app/dashboard/mocks/dashboard.py' ||
      /(^|\/)(plans|logs|data|storage|uploads|exports|__pycache__)(\/|$)/.test(path)) return false
  const name=path.split('/').at(-1)
  return !/^(README|README.*\.md)$|\.(sql|db|sqlite.*|py[cod])$/.test(name) &&
    (!/^\.env($|\.)/.test(name) || /^\.env(\..*)?\.example$/.test(name))
}

export function manifests(commit,dir=root) {
  const git=(...args)=>run('git',['-C',dir,...args],{env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1'}})
  try {
    check(git('rev-parse','--verify',commit+'^{commit}')===commit,'commit')
    git('merge-base','--is-ancestor',commit,'HEAD')
  } catch { throw Error('Verify PW_PREPARED_COMMIT locally and its ancestry to HEAD') }
  const read=path=>readFileSync(join(dir,path))
  for (const [path,allowed] of Object.entries(recipes)) {
    for (const value of [git('show',commit+':platform-world/'+path),git('show',':platform-world/'+path),read(path).toString()]) {
      check(allowed.includes(hash(value.replaceAll('\r\n','\n').trim()+'\n')),'Incompatible build recipe '+path)
    }
  }
  check(!lstatSync(join(dir,'backend-python/Dockerfile.dockerignore'),{throwIfNoEntry:false}),'Unexpected maintenance COPY override')
  const sets=Object.fromEntries(roles.map(role=>[role,Object.create(null)]))
  for (const [base,files] of [['backend-python',[...copied,...py]],['frontend-typescript',ts]]) {
    const backend=base==='backend-python'
    const controls=['Dockerfile.dev.dockerignore',...(backend?['.dockerignore','Dockerfile.dockerignore']:[])]
    const paths=[...files,...controls].map(f=>base+'/'+f)
    const tracked=new Map()
    for (const row of git('ls-tree','-rz',commit,'--',...paths).split('\0').filter(Boolean)) {
      const [meta,path]=row.split('\t'),name=path.slice(base.length+1)
      if (included(name)) tracked.set(name,meta.split(' ')[2])
    }
    for (const path of git('diff','--relative','--cached','--no-ext-diff','--no-renames','--name-only','-z',commit,'--',...paths).split('\0').filter(Boolean))
      check(!included(path.slice(base.length+1)),'Changed staged image input')
    function visit(name) {
      if (!included(name)) return
      const path=join(dir,base,name),st=lstatSync(path)
      if (st.isDirectory()) {
        for (const child of readdirSync(path)) visit(name+'/'+child)
        return
      }
      check(st.isFile() && tracked.has(name),'Unexpected file or link in image inputs')
      const data=readFileSync(path)
      check(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')===tracked.get(name),
        'Changed image input '+name)
      tracked.delete(name)
      if (controls.includes(name)) {
        if (name==='.dockerignore') check(hash(data)==='97cda929b1d83ca7e9d0c59bc90e441bbba076baab6044a2d9464ca3356cd467','Check maintenance COPY exclusions')
        return
      }
      const valid=[hash(data)]
      if (backend && py.includes(name)) {
        valid.push(hash(data.toString().replaceAll('https://mirrors.aliyun.com/pypi/simple/','https://pypi.org/simple/')
          .replaceAll('https://mirrors.aliyun.com/pypi/packages/','https://files.pythonhosted.org/packages/')))
        sets.python[name]=valid
      }
      sets[backend?'maintenance':'typescript'][name]=valid
    }
    for (const name of files) visit(name)
    for (const name of controls) if (lstatSync(join(dir,base,name),{throwIfNoEntry:false})) visit(name)
    check(!tracked.size,'Missing image inputs')
  }
  return sets
}

// 同一条 POSIX ERE 同时约束镜像元数据和解释器，满足 22-alpine 及项目的 >=22.19.0。
const nodeVersion=/^22\.(19|[2-9][0-9]|[1-9][0-9]{2,})\.(0|[1-9][0-9]*)$/
const nodeProbe=`v=$(node --version); case "$v" in *[!v0-9.]*) exit 1 ;; esac; printf '%s\\n' "$v" | grep -Eq '^v${nodeVersion.source.slice(1)}'`
// 读取 npm 全局安装包和实际命令指向，避免 pnpm 启动时按 packageManager 自动下载其他版本。
const pnpmProbe=`node -e '
  const fs=require("node:fs"),path=require("node:path")
  const command=process.argv[1],dir=path.resolve(path.dirname(command),"../lib/node_modules/pnpm")
  const pkg=require(dir+"/package.json")
  if (pkg.name!=="pnpm" || pkg.version!=="11.11.0" ||
      fs.realpathSync(command)!==fs.realpathSync(path.join(dir,pkg.bin.pnpm))) process.exit(1)
' "$(command -v pnpm)"`
const uvProbe='v=$(UV_OFFLINE=1 uv --version); case "$v" in "uv 0.7.8"|"uv 0.7.8 "*) ;; *) exit 1 ;; esac'

function probe(role,id,expected,call) {
  const roots=role==='typescript'?ts:role==='python'?py:[...py,...copied]
  const tools=role==='typescript'?
    nodeProbe+'; test -x node_modules/.bin/vite; '+pnpmProbe:
    uvProbe+'; .venv/bin/python -I -S -c "import sys; sys.exit(sys.version_info[:2] != (3, 11))"'
  const output=call(['run','--rm','--pull=never','--network','none','--read-only','--cap-drop=ALL',
    '--security-opt=no-new-privileges','--entrypoint','sh',id,'-ec',
    tools+'; test -z "$(find "$@" ! -type d ! -type f -print)"; find "$@" -type f -exec sha256sum {} \\;','sh',...roots])
  const remaining=new Set(Object.keys(expected))
  for (const line of output.split('\n')) {
    const name=line.slice(66)
    check(remaining.delete(name) && expected[name].includes(line.slice(0,64)),'Unexpected '+role+' image content')
  }
  check(!remaining.size,'Incomplete '+role+' image content')
}

export function reuseImages(platform,record,call=docker,dir=root) {
  const sets=manifests(record.commit,dir)
  const prefix=candidate(dir,buildSource(),platform)
  const result={}
  for (const [i,role] of roles.entries()) {
    const {Id,Config:c}=inspectImage(args=>call(args),prefix+':'+role,'Prepared '+role,platform)
    check(Id===record.ids[i] && c.WorkingDir==='/app' && !c.User && !c.Volumes &&
      JSON.stringify(c.Cmd)===JSON.stringify(commands[i]) &&
      (role==='typescript'?JSON.stringify(c.Entrypoint)==='["docker-entrypoint.sh"]':!c.Entrypoint?.length),
      'Verify original '+role+' ID and image configuration')
    const node=role==='typescript',key=node?'NODE_VERSION=':'PYTHON_VERSION='
    const version=node?nodeVersion:/^3\.11\.(0|[1-9][0-9]*)$/
    check((c.Env||[]).filter(v=>v.startsWith(key)).every(v=>version.test(v.slice(key.length))),
      'Incompatible prepared '+role+' base version')
    result[role]=Id
  }
  const local=args=>{
    check(args[0]==='image','Missing local managed MySQL. Verify local tags before reuse.')
    return call(args)
  }
  for (const role of roles) {
    probe(role,result[role],sets[role],call)
    console.log('Prepared image verified',role,result[role])
  }
  result.mysql=mysqlDev(local,platform,image,'')
  return result
}

// 重新确认当前进程锁定的本机引擎和候选/项目标签。初始化子进程也核对登记。
export function guardPrepared(ids,project,id,tagged=true,host=process.platform) {
  const engine=siteEngine(null,true)
  localEngine('verify',undefined,host)
  check(JSON.stringify(siteEngine(null,true))===JSON.stringify(engine),'Prepared engine changed')
  if (ids.mysqlContainer) {
    const node=inspect('container',project+'-mysql')
    check(node.Id===ids.mysqlContainer && node.Image===ids.mysql && node.State.Running &&
      node.State.Health?.Status==='healthy','Unexpected prepared MySQL container or image')
  }
  const prefix=candidate(root,buildSource(),engine.platform)
  check(inspect('image',image).Id===ids.mysql,'Prepared MySQL changed')
  for (const role of roles) {
    const tag=role==='maintenance'?id+'-backend:initial':project+'-'+role+':dev'
    check(inspect('image',prefix+':'+role).Id===ids[role] && (!tagged || inspect('image',tag).Id===ids[role]),
      'Prepared '+role+' changed')
  }
}
