// Built SMA web assets, production Vue with the repository IPC fixture.
if (!['dev', 'qa'].includes(process.argv[2])) {
  console.log('Usage: NODE_PATH=<existing Playwright modules> node browser.cjs dev|qa');
  process.exit(0);
}
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve('.local/ARCH-PLC-004/r2',process.argv[2],'c3sma/web');
const run = eval(fs.readFileSync('automation-world/semantic-mapping-agent/tests/http-forwarding.browser.cjs','utf8'));
(async()=>{
  const browser = await require('playwright').chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route('http://127.0.0.1:15192/**',route=>{
      const name = new URL(route.request().url()).pathname;
      const file = path.resolve(root,'.'+(name==='/'?'/index.html':name));
      return file.startsWith(root+path.sep)&&fs.existsSync(file)?route.fulfill({path:file}):route.abort();
    });
    await run(page,'http://127.0.0.1:15192/');
    console.log('SMA built Vue bilingual fixture passed');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
