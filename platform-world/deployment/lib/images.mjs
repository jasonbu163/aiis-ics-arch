// 从真实 Dockerfile 读取清单摘要，允许同一内容在指定仓库间复用。
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {check} from '../windows/common.mjs'

export const library='docker.m.daocloud.io/library/'
const hub='docker.io/library/'
const fullId=/^sha256:[0-9a-f]{64}$/

export function inspectImage(run,name,stage,platform) {
  const [meta]=JSON.parse(run(['image','inspect',name],stage))
  check(meta?.Os+'/'+meta?.Architecture===platform && fullId.test(meta.Id),
    stage+' · architecture mismatch, verify the local image and engine')
  return meta
}

export function inputs(root,plan,source) {
  const pins=new Map()
  for (const [,dir,file] of plan) {
    if (dir==='backend-csharp') continue
    const text=readFileSync(join(root,dir,file),'utf8')
    for (const line of text.split(/\r?\n/)) {
      const m=line.match(/^FROM (?:\$\{PW_LIBRARY\}(python|node)|(ghcr(?:\.m\.daocloud)?\.io\/astral-sh\/uv)):[^@]+@(sha256:[0-9a-f]{64})(?: AS uv-(cn|official))?$/)
      if (!m || m[4] && m[4]!==source) continue
      const name=m[1]||'uv'
      check(!pins.has(name) || pins.get(name)===m[3],'Conflicting Dockerfile digests for '+name)
      pins.set(name,m[3])
    }
  }
  check(pins.has('node') && (!plan.some(([,dir])=>dir==='backend-python') || pins.has('python') && pins.has('uv')),
    'Check the pinned Dev Dockerfile inputs')
  return pins
}

export function baseImages(run,platform,pins,source,prefix) {
  const rows=run(['image','ls','--digests','--no-trunc','--format','{{.Repository}} {{.Digest}} {{.ID}}'],
    'Local base inventory').split('\n').map(row=>row.split(' '))
  for (const [name,digest] of pins) {
    const uv=name==='uv'
    const repos=uv?['ghcr.io/astral-sh/uv','ghcr.m.daocloud.io/astral-sh/uv']:[name,hub+name,library+name]
    const repo=uv?repos[Number(source==='cn')]:prefix+name
    const ref=repo+'@'+digest
    const stage='Base '+ref+' '+platform
    const hit=rows.find(([r,d])=>repos.includes(r) && d===digest)
    if (!hit) pull(run,platform,ref,stage)
    const meta=inspectImage(run,hit?hit[2]:ref,stage,platform)
    check((!hit || fullId.test(hit[2]) && meta.Id===hit[2]) &&
      repos.some(r=>meta.RepoDigests?.includes(r+'@'+digest)),stage+' · digest mismatch, stop and verify registry content')
    console.log(stage,hit?'local image verified':'pull completed',meta.Id)
  }
}

function pull(run,platform,ref,stage) {
  run(['pull','--platform',platform,ref],stage+' · pull '+ref)
}

export function mysqlDev(run,platform,image,prefix) {
  const stage='MySQL '+image+' '+platform
  const exists=name=>run(['image','ls','-q',name],stage)
  const local=exists(image),mirror=exists(library+image)
  const ref=local?image:mirror?library+image:prefix+image
  if (!local && !mirror) pull(run,platform,ref,stage)
  const meta=inspectImage(run,ref,stage,platform)
  const version=meta.Config?.Env?.find(v=>v.startsWith('MYSQL_VERSION='))
  check(version?.split('=')[1].split('-')[0]===image.split(':')[1],stage+' · verify managed MYSQL_VERSION')
  if (local && mirror) check(inspectImage(run,library+image,stage,platform).Id===meta.Id,stage+' · conflicting MySQL tags')
  if (ref!==image) {
    check(!exists(image),stage+' · MySQL tag appeared during preparation')
    run(['image','tag',meta.Id,image],stage)
    check(inspectImage(run,image,stage,platform).Id===meta.Id,stage+' · MySQL tag changed')
  }
  console.log(stage,local||mirror?'local image verified':'pull completed',meta.Id)
  return meta.Id
}
