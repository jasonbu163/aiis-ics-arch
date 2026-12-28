// 合成站点与进程替身。只加载公开模板、脚本和 Compose 文本。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { parseEnv } from 'node:util'
import { randomBytes } from 'node:crypto'
import { initialAdmin, createAdmin, clearBootstrapShell } from '../lib/bootstrap.mjs'
import { prepareSite, siteProjects, projectOptions } from '../lib/project.mjs'

const cwd = resolve(import.meta.dirname,'..')
const read = name => readFileSync(join(cwd,name),'utf8')
const source = read('init-db.mjs').split('clearBootstrapShell()\n')[1].replaceAll('import.meta.dirname',JSON.stringify(cwd))
const password = 'Qx1234$#abcdef'
const username = 'site-admin.7'
const credentials = "ADMIN_BOOTSTRAP_USERNAME="+username+"\nADMIN_BOOTSTRAP_PASSWORD='"+password+"'\n"
const uuid = '12345678-1234-1234-1234-123456789abc'
const success = name => 'target=admin_user status=created username='+name+' role=admin'

// 捕获真正 init / init-dev 发给 Docker 的参数、stdin、环境和写入，替代全部现场操作。
function simulate(dir,variant,dev,input,fail=false) {
  const files = Object.fromEntries(['app.env','db.env','compose.env'].map(k=>[k,readFileSync(join(dir,k),'utf8')]))
  if (!dev) files['compose.env'] = files['compose.env'].split('ADMIN_BOOTSTRAP_USERNAME=')[0]+input
  const {MYSQL_DATABASE:id,COMPOSE_PROJECT_NAME:project} = parseEnv(files['db.env'])
  const network = project+'_default', mysql = project+'-mysql'
  const labels = {'com.docker.compose.project':project,'com.docker.compose.network':'default','com.docker.compose.service':'mysql'}
  const node = {Id:'db',Name:'/'+mysql,Config:{Labels:labels},Image:'image',State:{Health:{Status:'healthy'}},
    Mounts:[{Type:'volume',Name:project+'_mysql_data',RW:true,Destination:'/var/lib/mysql'},
      ...dev?[{Name:id+'-tls',RW:false,Destination:'/run/mysql-tls'}]:[]],
    HostConfig:{},NetworkSettings:{Networks:{[network]:{NetworkID:'net'}}}}
  const net = {Id:'net',Internal:true,Labels:labels,Containers:{db:{}},IPAM:{Config:[{Subnet:'10.0.0.0/24'}]}}
  const logs=[], calls=[], writes={}
  const execFileSync = (cmd,args,{env,input})=>{
    if(dev) assert.equal(env.DOCKER_CONTEXT,'desktop-linux')
    calls.push({args,env,input})
    if (args[0]==='context') return 'unix:///synthetic'
    if (args[1]==='inspect') return JSON.stringify([{container:node,network:net,image:{Id:'image',Config:{Entrypoint:null}}}[args[0]]])
    if (args[0]==='ps') return mysql
    if (args.at(-1)==='schema') return '{"revision":0}\n'.repeat(40)
    if (args.at(-1)==='bootstrap-users') {
      if (fail) throw Object.assign(Error(password),{status:1,stdout:'{"stage":"'+password+'"}'})
      return success(JSON.parse(input)[0])
    }
    if (args[0]!=='exec') return ''
    if (input==='SELECT @@server_uuid') return uuid
    if (input.startsWith('SELECT @@version')) return '8.4.6\t28800\t1'
    if (input==='SHOW DATABASES') return ['mysql','sys','performance_schema','information_schema',id].join('\n')
    if (input.startsWith('SELECT CONCAT')) return 'mysql.infoschema@localhostY\nmysql.session@localhostY\nmysql.sys@localhostY\nroot@localhostN'
    if (input.startsWith('USE ')) return '0'
    if (input.startsWith('SELECT version_num')) return 'e4122104c101'
    if (input.startsWith('SELECT account_locked')) return 'Y'
    if (input.startsWith('SHOW GRANTS')) return 'GRANT USAGE ON *.* TO migrator'
    if (input.startsWith('SELECT COUNT')) return '3'
    return ''
  }
  const process={argv:['node','init-db.mjs',dev?'init-dev':'init',variant,dir,uuid],env:{}}
  runInNewContext(source,{process,console:{log:x=>logs.push(x),error:x=>logs.push(x)},Buffer,join,resolve,
    localEngine:()=>{process.env.DOCKER_CONTEXT="desktop-linux"},siteEngine:()=>assert(dev),initialAdmin,createAdmin,execFileSync,parseEnv,randomBytes,siteProjects,lstatSync,
    composePath:path=>path.endsWith('/runtime/platform-world/dev')?dir:path,
    readFileSync:path=>path===0?input:path===join(cwd,'python-typescript/app.env.example')?read('python-typescript/app.env.example'):files[path.slice(dir.length+1)],
    writeFileSync:(path,value,options)=>{writes[path.slice(dir.length+1)]={value,options}},
    registration:()=>({uuid}),validateMount:()=>{},verifyRunning:()=>{},mysqlImage:'mysql',policy:{managed:'8.4.6'}})
  const admin = calls.find(c=>c.args.at(-1)==='bootstrap-users')
  const visible = JSON.stringify([logs,writes,calls.map(c=>c===admin?{...c,input:null}:c)])
  for (const marker of [password,username]) assert(!visible.includes(marker))
  return {logs,writes,calls,admin,code:process.exitCode}
}

test('Dev pairs reject invalid file before the engine or resource creation',()=>{
  const script=read('dev.mjs')
  assert.equal(initialAdmin('ADMIN_BOOTSTRAP_PASSWORD=""',true).password,'')
  const launch=script.slice(script.indexOf('  if (!ready) {\n    const input='),script.indexOf("  check(read(file('ready'))"))
  for(const pair of ['python-ts','csharp-js']) {
    for(const ready of [true,false]) {
      const calls=[]
      const admin=initialAdmin(credentials+'DEV_FRONTEND_HOST_PORT=18111',true)
      runInNewContext(launch,{reuse:false,guard:()=>{},pair,ready,admin,cwd,site:'/synthetic',uuid,process:{execPath:'node'},file:k=>k,
        save:k=>calls.push(k),execFileSync:(_,args,{input})=>{
          assert.deepEqual([...args],['init-db.mjs','init-dev','ts','/synthetic',uuid])
          assert(input===credentials)
          calls.push('init-dev')
        }})
      assert.deepEqual(calls,ready?[]:['init-dev','ready'])
    }
    const code=script.slice(script.indexOf('const cwd='),script.indexOf('try { main()')).replace('import.meta.dirname','"/synthetic"')
    assert.throws(()=>runInNewContext(code+'\nmain()',{
      join,resolve,projectOptions,storageMode:()=>{},initialAdmin,root:'/synthetic',process:{argv:['node','dev','create',pair]},
      existsSync:()=>true,lstatSync:()=>({}),read:()=>credentials+credentials
    }),/Invalid initial admin/)
  }
})

test('Dev and both single-site templates isolate credentials and check maintenance output',t=>{
  const base=resolve(cwd,'../../.local/ARCH-PW-034')
  mkdirSync(base,{recursive:true})
  const temp=mkdtempSync(join(base,'test-'))
  t.after(()=>rmSync(temp,{recursive:true,force:true}))
  for (const kind of ['dev','typescript','javascript']) {
    const dev=kind==='dev', dir=join(temp,kind),variant=kind==='javascript'?'js':'ts'
    prepareSite(dir,kind,'aiis-ics-arch-'+(dev?'dev':'prod'))
    const template=readFileSync(join(dir,'compose.env'),'utf8')
    assert.equal(template.includes('ADMIN_BOOTSTRAP_USERNAME=\nADMIN_BOOTSTRAP_PASSWORD=\n'),!dev)
    for(const input of ['', 'ADMIN_BOOTSTRAP_USERNAME='+username, credentials]) {
      const {code,calls,admin,writes,logs}=simulate(dir,variant,dev,input)
      const explicit=input===credentials
      if(!dev && !explicit) {
        assert.equal(code,1)
        assert.equal(calls.length,0)
        assert.deepEqual(writes,{})
        continue
      }
      assert.equal(code,undefined)
      assert(admin.args.includes('-i') && admin.args.includes('--log-driver=none'))
      assert.equal(calls.filter(c=>c.args.includes('--maintenance')).length,2)
      assert.equal(calls.find(c=>c.args.at(-1)==='schema').input,undefined)
      const [name,secret]=JSON.parse(admin.input)
      assert(name===(input?username:'admin'))
      assert.equal(logs.some(line=>line.includes('initial-admin.txt')),!explicit)
      const file=writes['initial-admin.txt']
      if (explicit) assert(secret===password && !file)
      else assert(file.value===secret+'\n' && file.options.mode===0o600 && file.options.flag==='wx')
    }
    assert.equal(simulate(dir,variant,dev,credentials,true).code,1)
  }
})

test('ambiguous values and conflicting success records stop without echo',()=>{
  for(const value of [' ','abc123','123456789012','abcdefghijkl','a1'.repeat(11),password,'"'+password+'"',
    "'"+password+"\\n'","'"+password+"\t'","'"+password+"\n'","'"+password+"' # comment"]) {
    assert.throws(()=>initialAdmin('ADMIN_BOOTSTRAP_PASSWORD='+value,true),error=>!error.message.includes(password))
  }
  assert.throws(()=>initialAdmin(credentials+'OTHER=${ADMIN_BOOTSTRAP_PASSWORD}',false))
  assert.throws(()=>initialAdmin(credentials,true,{isFile:()=>true,nlink:2}))
  const row=success(username)
  for(const value of ['',row+'x',row.replace('created','exists'),row.replace('created','password_reset'),
    row+'\n'+row,row+'\n'+row.replace('created','exists')]) {
    assert.throws(()=>createAdmin({username,password},assert.fail,()=>value),/Check bootstrap/)
  }
})

test('shell, service definitions, builds and runtime settings omit initial credentials',()=>{
  const env={ADMIN_BOOTSTRAP_USERNAME:username,Admin_BOOTSTRAP_PASSWORD:password,OTHER:'kept'}
  runInNewContext(clearBootstrapShell.toString()+'\nclearBootstrapShell()',{process:{env}})
  assert.deepEqual(env,{OTHER:'kept'})
  for (const path of ['docker-compose.dev.yml','docker-compose.app-private.yml','python-typescript/docker-compose.dev.yml',
    'csharp-javascript/docker-compose.dev.yml','python-typescript/docker-compose.prod.yml','python-javascript/docker-compose.prod.yml',
    '../backend-python/Dockerfile','python-typescript/app.env.example']) {
    assert.doesNotMatch(read(path),/ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)|compose\.env|\.env\.dev\b|^ENTRYPOINT/m)
  }
  assert.match(read('python-typescript/app.env.example'),/^ADMIN_BOOTSTRAP_ENABLED=False$/m)
})
