// 从仓根启动。NODE_PATH 指向外置 playwright，输入为本轮隔离联调 live.json。
const args = process.argv.slice(2)
if (args.length !== 1 || !['dev','qa'].includes(args[0])) {
  console.log('Usage: node browser.cjs dev|qa')
  process.exit(!args.length || (args.length === 1 && args[0] === '--help') ? 0 : 2)
}
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const root = path.resolve('platform-world/frontend-javascript')
const roleRoot = path.resolve('.local/ARCH-PLC-004/r2',args[0])
const local = path.join(roleRoot,'c3pw')
const chain = path.join(roleRoot,'c3chain')
const live = path.join(chain,'live.json')
assert.equal(fs.realpathSync(live),live)
const {baseUrl, samples} = JSON.parse(fs.readFileSync(live))
assert.deepEqual(samples.map(s=>s.kind).sort(),['compact','original','precision','pressure'])
for (const sample of samples) {
  assert.ok(fs.realpathSync(path.join(sample.dir,'sample.json')).startsWith(chain+path.sep))
}
assert.match(baseUrl, /^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/)
assert.ok(Number(new URL(baseUrl).port) >= 1024)
for(const dir of [local,local+'/cache',local+'/tmp']){
  fs.mkdirSync(dir,{recursive:true})
  assert.equal(fs.realpathSync(dir),dir)
}
process.env.TMPDIR = local+'/tmp'
delete process.env.VITE_API_BASE_URL
const { chromium } = require('playwright')
const dep = require('node:module').createRequire(root+'/package.json')
const entry = `
import {createApp} from 'vue'
import Ant from 'ant-design-vue'
import i18n from '@/locales'
import '@/styles/theme.css'
import History from '@/app/acquisition-data/views/history/index.vue'
import Realtime from '@/app/acquisition-data/views/realtime/index.vue'
createApp(location.search.includes('history') ? History : Realtime).use(Ant).use(i18n).mount('#app')
`
async function main(){
  const server = await dep('vite').createServer({root, envFile:false, configFile:false, cacheDir:local+'/cache',
    resolve:{alias:{'@':root+'/src'}},plugins:[dep('@vitejs/plugin-vue')(),{
      name:'fixture',resolveId(id){if(id==='/fixture.js')return root+'/fixture.js'},
      load(id){if(id===root+'/fixture.js')return entry},
      configureServer(s){s.middlewares.use((req,res,next)=>{
        if(!req.url.startsWith('/?'))return next()
        res.setHeader('Content-Type','text/html;charset=utf-8')
        res.end('<div id="app"></div><script type="module" src="/fixture.js"></script>')
      })}
    }],server:{host:'127.0.0.1',port:0,proxy:{'/api/v1':new URL(baseUrl).origin}}})
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({channel:'chrome',headless:true})
    const results=[]
    for (const locale of ['zh-CN','en-US']){
      const page=await browser.newPage({viewport:{width:1600,height:960}})
      await page.addInitScript(lang=>localStorage.setItem('locale',lang),locale)
      page.on('pageerror',e=>console.error(e.message))
      page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
      const url=server.resolvedUrls.local[0]
      await page.goto(url+'?history')
      for(const sample of samples){
        const expected=JSON.parse(fs.readFileSync(sample.dir+'/sample.json'))
        const response=page.waitForResponse(r=>r.url().endsWith('/history/'+sample.historyId+'?fullSample=true'))
        await page.locator('tr.ant-table-row').filter({hasText:sample.sampleId}).locator('button').first().click()
        const data=(await (await response).json()).data
        assert.equal(data.ingestContract,expected.contractVersion)
        assert.equal(data.pointCount,expected.points.length)
        const modal=page.locator('.ant-modal-content')
        const labels=JSON.parse(fs.readFileSync(root+'/src/app/acquisition-data/locales/'+locale+'.json'))
        assert.equal(data.instanceId,expected.instanceId)
        assert.equal(data.sourceGeneration,expected.sourceGeneration)
        assert.equal(data.sampleId,expected.sampleId)
        await modal.getByText(labels.contract+':',{exact:true}).waitFor()
        const seen=[]
        for(let i=0;i<data.pointCount;i+=100){
          if(i)await modal.locator('.ant-pagination-next').click()
          await modal.locator('[data-row-key="'+data.points[i].pointId+'"]').first().waitFor()
          const rows=await modal.locator('tr.ant-table-row').evaluateAll(rs=>rs.map(r=>[r.dataset.rowKey,...Array.from(r.cells,c=>c.textContent)]))
          for(const [id,name,point,type,value,quality,reason,time] of rows){
            const p=expected.points[seen.length]
            assert.equal(id,p.pointId)
            assert.equal(point,id)
            assert.equal(type,p.dataType)
            assert.equal(quality,labels.quality[p.reason==='missing'?'missing':p.quality])
            assert.equal(reason,p.reason??'—')
            assert.equal(value,Object.is(p.value,-0)?'-0':JSON.stringify(p.value))
            assert.equal(time,p.observedAt.slice(0,19).replace('T',' '))
            seen.push(id)
          }
        }
        assert.equal(seen.length,data.pointCount)
        results.push({locale,kind:sample.kind,sampleId:sample.sampleId,contract:data.ingestContract,count:seen.length,last:seen.at(-1)})
        await modal.locator('.ant-modal-footer button').last().click()
        await modal.waitFor({state:'hidden'})
      }
      await page.goto(url+'?realtime')
      await page.locator('tr.ant-table-row').first().waitFor()
      const second=page.waitForResponse(r=>r.url().includes('/latest/browse?') && new URL(r.url()).searchParams.get('page')==='2')
      await page.locator('.ant-pagination-next').click()
      const {items,total}=(await (await second).json()).data
      assert.equal(items.length,50)
      await page.locator('tr.ant-table-row').filter({hasText:items.at(-1).pointId}).first().waitFor()
      results.push({locale,browsePage:2,total,pageSize:items.length})
      await page.locator('.ant-pagination-item-2.ant-pagination-item-active').waitFor()
      await page.close()
    }
    const output = JSON.stringify(results,null,2)+'\n'
    const file = local+'/results.json'
    fs.writeFileSync(file,output,{flag:fs.constants.O_NOFOLLOW|fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_TRUNC})
    process.stdout.write(output)
  }finally{await browser?.close();await server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
