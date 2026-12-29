// 登录项只传站点标识。禁止 shell 展开，登记内容逐字核对后才可删除。
import {accessSync,constants,linkSync,lstatSync,mkdirSync,realpathSync,unlinkSync,writeFileSync} from 'node:fs'
import {dirname,isAbsolute,join} from 'node:path'
import {check,hash,hex,read} from '../windows/common.mjs'

function executable(path) {
  check(isAbsolute(path) && !/[\r\n\0]/.test(path),'Check absolute executable paths')
  const resolved=realpathSync.native(path)
  const st=lstatSync(resolved)
  check(st.isFile() && [0,process.getuid()].includes(st.uid) && !(st.mode&0o022),'Check executable ownership')
  accessSync(resolved,constants.X_OK)
  return resolved
}

export function paths(site,home) {
  const config=process.env.XDG_CONFIG_HOME||join(home,'.config')
  check(isAbsolute(config) && !/[\r\n]/.test(config),'Check XDG_CONFIG_HOME')
  const key=hash(site+'\n'+process.getuid())
  const entry=join(config,'autostart','pw-dev-'+key+'.desktop')
  const script=join(import.meta.dirname,'../dev.mjs')
  for (const dir of (process.env.PATH||'').split(':').filter(isAbsolute)) {
    const docker=join(dir,'docker')
    if (lstatSync(docker,{throwIfNoEntry:false}))
      return {entry,key,script,node:executable(process.execPath),docker:executable(docker)}
  }
  throw Error('Check Docker PATH')
}

export function desktop({node,script,key}) {
  const quote=value=>'"'+value.replaceAll('%','%%').replace(/["$`\\]/g,'\\$&').replaceAll('\\','\\\\')+'"'
  return '[Desktop Entry]\nType=Application\nName=PW Dev recovery\nTerminal=false\nExec='+
    [node,script,'recovery','login',key].map(quote).join(' ')+'\n'
}

function ownedDirectory(dir) {
  const st=lstatSync(dir)
  check(st.isDirectory() && st.uid===process.getuid() && !(st.mode&0o022) && realpathSync.native(dir)===dir,
    'Check the private XDG directory')
}

export function entryStatus(p) {
  try {
    if (!lstatSync(p.entry,{throwIfNoEntry:false})) return 'absent'
    ownedDirectory(dirname(p.entry))
    const st=lstatSync(p.entry)
    check(st.isFile() && st.uid===process.getuid() && st.nlink===1 && !(st.mode&0o077) &&
      read(p.entry)===desktop(p),'Foreign login item')
    return 'owned'
  } catch { return 'conflict' }
}

export function validPaths(p) {
  try {
    return executable(p.node)===p.node && executable(p.docker)===p.docker &&
      realpathSync.native(p.script)===join(import.meta.dirname,'../dev.mjs')
  } catch { return false }
}

export function setEntry(p,on) {
  const state=entryStatus(p)
  check(state!=='conflict','Check conflicting XDG login item')
  if (!on && state==='owned') unlinkSync(p.entry)
  if (on && state==='absent') {
    const dir=dirname(p.entry)
    mkdirSync(dirname(dir),{recursive:true,mode:0o700})
    ownedDirectory(dirname(dir))
    if (!lstatSync(dir,{throwIfNoEntry:false})) mkdirSync(dir,{mode:0o700})
    ownedDirectory(dir)
    // 完整写入后原子发布，目标已存在时 link 失败，不覆盖他人的项。
    const temp=p.entry+'.'+hex(8)
    writeFileSync(temp,desktop(p),{flag:'wx',mode:0o600})
    try { linkSync(temp,p.entry) } finally { unlinkSync(temp) }
  }
}
