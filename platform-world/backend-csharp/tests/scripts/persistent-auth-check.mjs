// 仅在专属 B 环境执行，合成 operator 口令来自私有管道，绝不持久化响应。
import { createRequire } from 'node:module'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
const {chromium} = createRequire(import.meta.url)(process.env.AUTH_PLAYWRIGHT)
const api = 'http://127.0.0.1:18108'
const ui = 'http://127.0.0.1:5192'
const prefix = '/api/v1/auth/'
const password = readFileSync(0, 'utf8').trim()
const check = valid => { if (!valid) throw Error('assertion') }
const credentials = {username:'operator',password}
let step = 'environment'
const chrome = await chromium.launch({executablePath:process.env.AUTH_CHROME, headless:true,
  args:['--disable-sync','--disable-save-password-bubble','--disable-features=PasswordManagerOnboarding,PasswordManagerEnableService']})
async function run(origin, verify) {
  const context = await chrome.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'})
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    const events = []
    page.on('response', r => {
      const path = new URL(r.url()).pathname
      if (!path.startsWith('/api/')) return
      events.push(r.url())
      console.log(r.request().method(),path,r.status())
    })
    async function action(name,status,execute) {
      step = name+' '+status
      const [r] = await Promise.all([page.waitForResponse(r=>r.url()===origin+prefix+name), execute()])
      check(r.status()===status)
      return r
    }
    await verify(page,action)
    check(events.every(url=>url.startsWith(origin+'/api/') && url!==origin+prefix+'refresh'))
  } finally { await context.close() }
}
async function js(page,action) {
  await page.goto(ui+'/login')
  async function login(wrong=false) {
    await page.locator('input[autocomplete=username]').fill(credentials.username)
    await page.locator('input[autocomplete=current-password]').fill(wrong?randomBytes(10).toString('hex'):password)
    const r = await action('login',wrong?401:200,()=>page.locator('.login-btn').click())
    if (wrong) return
    await page.waitForURL(ui+'/monitor/temperature')
    await page.locator('.user-info').waitFor()
    return (await r.json()).data.accessToken
  }
  async function cleared() {
    await page.waitForURL(ui+'/login')
    check(await page.evaluate(()=>!localStorage.token && !localStorage.userInfo))
  }
  await login(true)
  const access = await login()
  const me = await action('me',200,()=>page.reload())
  check((await me.json()).data.username===credentials.username)
  await page.locator('.user-info').hover()
  await page.locator('.user-menu-action').last().click()
  const out = await action('logout',200,()=>page.locator('.ant-modal-confirm button').last().click())
  check(!out.request().postData() && (await out.json()).data===null)
  await cleared()
  const call = (name,token) => fetch(api+prefix+name,{method:name==='me'?'GET':'POST',headers:{Authorization:'Bearer '+token}})
  check((await call('me',access)).status===401)
  check((await call('logout',await login())).status===200)
  await action('me',401,()=>page.reload())
  await cleared()
}
async function swagger(page,action) {
  step = 'docs'
  await page.goto(api+'/docs')
  async function expand(name) {
    const block = page.locator('.opblock').filter({has:page.locator('[data-path="'+prefix+name+'"]')})
    await block.locator('.opblock-summary-control').click()
    await block.locator('.try-out__btn').click()
    return block
  }
  const login = await expand('login')
  await login.locator('textarea').fill(JSON.stringify(credentials))
  const result = await action('login',200,()=>login.locator('button.execute').click())
  const access = (await result.json()).data.accessToken
  step = 'Authorize'
  await page.locator('.auth-wrapper button.authorize').click()
  const dialog = page.locator('.dialog-ux')
  await dialog.locator('input').fill(access)
  await dialog.locator('button.authorize').click()
  await dialog.locator('button.btn-done').click()
  const profile = await expand('me')
  const get = () => profile.locator('button.execute').click()
  const me = await action('me',200,get)
  check((await me.json()).data.username===credentials.username)
  const logout = await expand('logout')
  await logout.locator('textarea').fill('')
  const out = await action('logout',200,()=>logout.locator('button.execute').click())
  check(!out.request().postData())
  const denied = await action('me',401,get)
  check(denied.request().headers().authorization==='Bearer '+access)
  await page.locator('.auth-wrapper button.authorize').click()
  step = 'clear authorization'
  await dialog.locator('button.auth:not(.btn-done)').click()
  await page.locator('.auth-wrapper button.unlocked').waitFor()
}
try {
  check(password && ['dev','qa'].includes(process.env.AUTH_CHECK_ROUND))
  await run(ui,js)
  await run(api,swagger)
  console.log('browser OK')
} catch { console.error('failed',step); process.exitCode=1 }
finally { await chrome.close() }
