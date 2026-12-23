// 在隔离的 backend-csharp 副本运行。一次一宿主，随机凭据只经过匿名管道。
import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { createInterface } from 'node:readline'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
const roles = ['admin', 'supervisor', 'operator', 'disabled']
const secret = () => randomBytes(15).toString('base64')
const forbidden = [5190, 5191, 8000, 18108]
const check = (ok, label) => { if (!ok) throw Error(label) }
async function port() {
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const value = server.address().port
  await new Promise(done => server.close(done))
  return forbidden.includes(value) ? port() : value
}
const local = p => 'http://127.0.0.1:' + p
const base = '/api/v1/auth/'
const probe = '/__test/user-read'
function listener(p) {
  const lines = execFileSync('/usr/sbin/lsof', ['-nP', '-iTCP:' + p, '-sTCP:LISTEN'], {encoding: 'utf8'}).trim().split('\n').slice(1)
  check(lines.length === 1 && lines[0].includes('127.0.0.1:' + p + ' '), 'loopback only')
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode) return
  const exited = once(child, 'exit')
  process.kill(-child.pid, 'SIGTERM')
  await exited
}
async function host(mode, supervisor, operator, work) {
  const p = await port()
  const keys = roles.map(secret)
  const child = spawn('dotnet', ['tests/AIIS.Backend.AuthHost/bin/Debug/net10.0/AIIS.Backend.AuthHost.dll', String(p)], {
    detached: true, env: {...process.env, API_PERMISSION_MODE: mode,
      SUPERVISOR_API_PERMISSIONS_JSON: JSON.stringify(supervisor), OPERATOR_API_PERMISSIONS_JSON: JSON.stringify(operator)}
  })
  child.stdin.on('error', () => {})
  child.stdin.end(keys.join('\n') + '\n')
  const logs = []
  const lines = createInterface({input: child.stdout})
  const exited = once(child, 'exit')
  try {
    if (!work) { check((await exited)[0] === 2, 'rejected configuration'); return }
    const ready = new Promise(done => lines.on('line', line => {
      if (line === 'READY') done(true)
      else logs.push(line)
    }))
    check(await Promise.race([ready, exited.then(() => false)]), 'host startup')
    listener(p)
    console.log('host', local(p), mode)
    const call = async (name, status, data, token, method = ['me', probe].includes(name) ? 'GET' : 'POST') => {
      const url = local(p) + (name.startsWith('/') ? name : base + name)
      const headers = {}
      if (token) headers.Authorization = 'Bearer ' + token
      if (data !== undefined) headers['Content-Type'] = 'application/json'
      const res = await fetch(url, {method, headers, body: JSON.stringify(data), redirect:'error'})
      check(res.status === status, name + ' status ' + res.status)
      if ([204,404,405].includes(status)) return
      const json = await res.json()
      if (status === 401 || status === 403) {
        check(typeof json.detail === 'string' && !('code' in json), 'error shape')
        if (status === 401 && !['login','refresh'].includes(name)) check(res.headers.get('www-authenticate') === 'Bearer', 'challenge')
      } else if (status === 422) {
        check(Array.isArray(json.detail) && json.detail[0].loc[0] === 'body' && json.detail[0].msg && !JSON.stringify(json).includes('SECRET'), 'validation')
      } else if (name.startsWith('/')) return json
      else check(json.code === 200 && typeof json.message === 'string' && Math.abs(Date.now()-json.timestamp) < 30000, 'envelope')
      return json.data
    }
    const login = (i, status=200) => call('login',status,{username:roles[i],password:keys[i],role:'admin'},'stale')
    await work({call,login,keys,p,logs})
    check(logs.every(line => /^(GET|POST) [a-zA-Z0-9_\-/.{}]+ \d{3}$/.test(line)), 'sanitized host logs')
  } finally { await stop(child) }
}
async function matrix({login,call}, allowed) {
  await call(probe,401)
  for (const i of [0,1,2]) {
    const {accessToken, user} = await login(i)
    const caps = i < 2 ? ['user.read','user.write'] : allowed ? ['user.read'] : []
    check(Number.isInteger(user.id) && user.role === roles[i] && JSON.stringify(user.capabilities) === JSON.stringify(caps),'identity')
    const me = await call('me',200,undefined,accessToken)
    check(me.id === user.id && me.status === 'active' && me.isActive && me.phone === null && me.email === null &&
      (i === 0 ? me.createdAt === null : me.createdAt.endsWith('+08:00')) &&
      JSON.stringify(me.capabilities) === JSON.stringify(caps),'profile')
    await call(probe,i < 2 || allowed ? 204 : 403,undefined,accessToken)
    await call('me',200,undefined,accessToken)
  }
  console.log('matrix 401/204/operator', allowed ? 204 : 403, 'me 200')
}
async function contracts({login,call}) {
  const doc = await call('/openapi/v1.json',200,undefined,undefined,'GET')
  check(Object.keys(doc.paths).length === 4,'openapi count')
  for (const op of ['login','refresh','me','logout']) {
    const item = doc.paths[base+op][op === 'me' ? 'get':'post']
    console.log(op,item.tags,item.operationId,Object.keys(item.security?.[0] || {}))
    check(item.tags.join() === 'User - Authentication' && Boolean(item.security?.length) === ['me','logout'].includes(op),'openapi '+op)
  }
  await call('/api/v1/plans',404,undefined,undefined,'GET')
  await call('me',401)
  await call('logout',401)
  await login(3,401)
  for (const username of ['missing','operator']) await call('login',401,{username,password:secret()})
  for (const body of [{},{username:0,password:'SECRET'},{username:'operator',password:['SECRET']},[]]) await call('login',422,body)
  for (const body of [{},{refreshToken:9},undefined]) await call('refresh',422,body)
  const a = await login(2), b = await login(1)
  const access = a.accessToken, refresh = a.refreshToken
  const renew = (raw,status=200) => call('refresh',status,{refreshToken:raw})
  check(a.expiresIn === 900 && a.tokenType === 'Bearer' && !a.refresh_token,'tokens')
  const corrupt = token => token.slice(0,token.lastIndexOf('.')+1) + (token.split('.')[2][0] === 'A'?'B':'A') + token.split('.')[2].slice(1)
  await call('me',401,undefined,corrupt(access))
  await call('me',401,undefined,refresh)
  await renew(access,401)
  await renew(corrupt(refresh),401)
  const next = await call('refresh',200,{refresh_token:refresh})
  check(!('user' in next) && next.accessToken !== access && next.refreshToken !== refresh,'rotation')
  await renew(refresh)
  await call('logout',422,{refreshToken:0},access)
  await call('logout',200,undefined,access)
  await call('me',401,undefined,access)
  await renew(refresh)
  await call('logout',401,{refreshToken:b.refreshToken},next.accessToken)
  await call('me',401,undefined,next.accessToken)
  await renew(b.refreshToken)
  await call('me',200,undefined,b.accessToken)
  const other = await renew(refresh)
  await call('logout',401,{refreshToken:'invalid'},other.accessToken)
  await call('me',401,undefined,other.accessToken)
  const empty = await renew(refresh)
  check(await call('logout',200,{},empty.accessToken) === null,'logout null')
  await renew(empty.refreshToken)
  for (const field of ['refresh_token','refreshToken']) {
    const session = await renew(refresh)
    await call('logout',200,{[field]:session.refreshToken},session.accessToken)
    await Promise.all(Array.from({length:8},()=>renew(session.refreshToken,401)))
    await call('me',401,undefined,session.accessToken)
  }
  const concurrent = await Promise.all(Array.from({length:8},()=>renew(refresh)))
  await Promise.all(concurrent.map(s=>call('logout',200,{refreshToken:s.refreshToken},s.accessToken)))
  await Promise.all(concurrent.flatMap(s=>[call('me',401,undefined,s.accessToken),renew(s.refreshToken,401)]))
  console.log('HTTP contracts, signature, reuse, logout, cross-user and replay OK')
}
async function main() {
  if (process.argv[2] === "formal") return formal()
  if (process.argv[2] === 'browser') return host('actions',['user.write'],['user.read'],browser)
  for (const args of [['bad',[],[]],['actions',{},[]],['actions',['unknown'],[]],['actions',['user.read'],['user.write']],['legacy',[],['other']]]) await host(...args)
  for (const mode of ['legacy','actions']) {
    const supervisor = [mode === 'legacy' ? 'system' : 'user.write']
    for (const allow of [false,true]) {
      const operator = allow ? [mode === 'legacy' ? 'system' : 'user.read'] : []
      await host(mode,supervisor,operator,async ctx => {
        await matrix(ctx,allow)
        if (mode === 'actions' && allow) await contracts(ctx)
      })
    }
  }
}
main().catch(e => { console.error('check failed:',e.message.split('\n')[0].slice(0,100)); process.exitCode=1 })

async function browser({p,keys,call,logs}) {
  const {chromium} = createRequire(import.meta.url)(process.env.AUTH_PLAYWRIGHT)
  const vitePort = await port()
  const url = local(vitePort)
  const pageGrant = '["monitor.temperature"]'
  const vite = spawn('pnpm',['--config.verify-deps-before-run=false','dev','--host','127.0.0.1','--strictPort'],{
    cwd:resolve(process.env.AUTH_JS),detached:true,env:{...process.env,
      VITE_APP_PORT:String(vitePort),VITE_PROXY_TARGET:local(p),VITE_API_BASE_URL:'/api/v1',
      VITE_FRONTEND_MOCK_ENABLED:'false',VITE_LOGIN_DEMO_ACCOUNTS_ENABLED:'false',
      VITE_SUPERVISOR_PAGE_ACCESS_JSON:pageGrant,VITE_OPERATOR_PAGE_ACCESS_JSON:pageGrant}
  })
  let chrome, ctx
  try {
    const ready = new Promise(done=>vite.stdout.on('data',chunk=>{
      if (chunk.toString().includes('Local:')) done(true)
    }))
    const timeout = new Promise(done=>setTimeout(()=>done(false),30000).unref())
    check(await Promise.race([ready,once(vite,'exit').then(()=>false),timeout]), 'vite startup')
    listener(vitePort)
    console.log('Vite',url,'proxy',local(p))
    chrome = await chromium.launch({executablePath:process.env.AUTH_CHROME,headless:true,
      args:['--disable-sync','--disable-save-password-bubble','--disable-features=PasswordManagerOnboarding,PasswordManagerEnableService']})
    ctx = await chrome.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'})
    const page = await ctx.newPage()
    page.setDefaultTimeout(18000)
    const events = []
    page.on('response',r=>{
      const target = new URL(r.url())
      if (target.pathname.startsWith('/api/')) { events.push([target.origin,r.request().method(),target.pathname,r.status()]); console.log("JS",r.request().method(),target.pathname,r.status()) }
    })
    const response = (name,status) => page.waitForResponse(r=>r.url()===url+base+name && r.status()===status)
      .catch(()=>{throw Error('response '+name+' '+status)})
    const login = async (wrong=false)=>{
      await page.locator('input[autocomplete=username]').fill('operator')
      await page.locator('input[autocomplete=current-password]').fill(wrong ? secret() : keys[2])
      const [r] = await Promise.all([response('login',wrong?401:200),page.locator('.login-btn').click()])
      if (wrong) { check(page.url()===url+'/login','wrong login'); return }
      await page.waitForURL(url+'/monitor/temperature')
      await page.locator('.user-info').waitFor()
      return (await r.json()).data.accessToken
    }
    const cleared = async ()=>{
      await page.waitForURL(url+'/login')
      await page.locator('.login-btn').waitFor()
      check(await page.evaluate(()=>!localStorage.token && !localStorage.userInfo),'cleared')
    }
    await page.goto(url+'/login')
    await login(true)
    const token = await login()
    await page.locator('.nav-menu .ant-menu-item').first().waitFor()
    check(await page.locator('.nav-menu .ant-menu-item').count()===1,'single page')
    console.log('login, menu',await page.locator('.nav-menu .ant-menu-item').first().innerText())
    await page.evaluate(()=>{
      const cached = JSON.parse(localStorage.userInfo)
      cached.capabilities = ['user.write']
      localStorage.userInfo = JSON.stringify(cached)
    })
    await Promise.all([response('me',200), page.reload()])
    await page.waitForFunction(()=>JSON.parse(localStorage.userInfo).capabilities.join() === 'user.read')
    await Promise.all([response('me',200), page.goto(url+'/auxiliary/shift')])
    await page.waitForURL(url+'/monitor/temperature')
    await page.locator('.user-info').hover()
    await Promise.all([response('me',200),page.locator('.user-menu-action').first().click()])
    await page.locator('.ant-modal input').first().waitFor()
    console.log('profile open')
    await page.locator('.ant-modal .core-dialog-footer button').first().click()
    await page.locator('.user-info').hover()
    await page.locator('.user-menu-action').last().click()
    await page.locator('.ant-modal-confirm').waitFor()
    console.log('confirm',await page.locator('.ant-modal-confirm button').allTextContents())
    const [out] = await Promise.all([response('logout',200),page.locator('.ant-modal-confirm button').last().click()])
    check(!out.request().postData() && (await out.json()).data===null,'logout response')
    await cleared()
    await call('me',401,undefined,token)
    const second = await login()
    await call('logout',200,undefined,second)
    await Promise.all([response('me',401),page.reload()])
    await cleared()
    for (const [origin,method,path,status] of events) {

      check(origin===url && path!==base+'refresh' && (path.startsWith(base) || [404,405].includes(status)),'network')
    }
    console.log('host requests', logs)
    for (const [,method,path,status] of events.filter(e=>e[2].startsWith(base))) {
      const i = logs.indexOf(method+' '+path+' '+status)
      check(i>=0,'match server')
      logs.splice(i,1)
    }
    console.log('browser OK')
  } finally { await ctx?.close(); await chrome?.close(); await stop(vite) }
}

async function formal() {
  // 仅检查明确指定的专属共享测试配置，不生成或读取业务账号。
  const mode = process.argv[3]
  check(['dev','qa'].includes(mode) && process.env.APPDATA, 'formal dev|qa requires isolated APPDATA')
  const p = mode === 'dev' ? 18128 : 18129
  const guard = createServer().listen(p,'127.0.0.1')
  await once(guard,'listening')
  await new Promise(done=>guard.close(done))
  const child = spawn('dotnet',['bin/Release/net10.0/AIIS.Backend.Api.dll'],{
    detached:true,env:{...process.env, DOTNET_ENVIRONMENT:'Development', URLS:local(p),
      Modules__User__Enabled:'true', Modules__User__Store:'SharedDev'}
  })
  try {
    for (let i=0; i<100; i++) {
      const res = await fetch(local(p)+'/health').catch(()=>null)
      if (res?.status === 200) break
      await new Promise(done=>setTimeout(done,100))
    }
    check(child.exitCode === null, "formal process")
    listener(p)
    const get = async path => (await fetch(local(p)+path)).json()
    const doc = await get('/openapi.json')
    check(JSON.stringify(doc)===JSON.stringify(await get('/openapi/v1.json')), 'openapi alias')
    check(Object.keys(doc.paths).length===5 && doc.paths[base+'me'].get && doc.paths['/health'].get &&
      doc.components.securitySchemes && !doc.paths['/api/v1/plans'],'formal paths')
    check((await fetch(local(p)+'/docs/index.html')).status===200,'docs')
    check((await fetch(local(p)+base+'me')).status===401,'formal me')
    check((await fetch(local(p)+probe)).status===404,'formal probe')
    check((await fetch(local(p)+'/api/v1/plans',{method:'POST'})).status===404,'formal anonymous plan')
    console.log('formal',local(p),'health, docs, auth OpenAPI aliases, no Plan/probe OK')
  } finally { await stop(child) }
}
