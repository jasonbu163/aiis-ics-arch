// 仅临时 XDG，验证转义、所有权与冲突，绝不访问真实登录项。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import * as fs from 'node:fs'
import {desktop,entryStatus,setEntry} from '../lib/autostart.mjs'

test('XDG literal Exec, idempotence, foreign files and linked entries',t=>{
  const base=resolve(import.meta.dirname,'../../../.local/ARCH-PW-035')
  fs.mkdirSync(base,{recursive:true})
  const home=fs.mkdtempSync(join(base,'xdg-'))
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
  const p={node:'/node bin/%f',script:'/dev "test"$`\\.mjs',entry:join(home,'cfg/autostart/pw.desktop'),key:'a'.repeat(64)}
  assert(desktop(p).includes('"/node bin/%%f"'))
  assert(desktop(p).includes('\\\\$'))
  assert(!desktop(p).includes('sh -c'))
  setEntry(p,true)
  setEntry(p,true)
  assert.equal(entryStatus(p),'owned')
  setEntry(p,false)
  setEntry(p,false)
  fs.writeFileSync(p.entry,'foreign',{mode:0o600})
  for (const on of [false,true]) assert.throws(()=>setEntry(p,on))
  assert.equal(fs.readFileSync(p.entry,'utf8'),'foreign')
  fs.unlinkSync(p.entry)
  fs.symlinkSync('missing',p.entry)
  assert.throws(()=>setEntry(p,true))
  assert.throws(()=>setEntry(p,false))
})
