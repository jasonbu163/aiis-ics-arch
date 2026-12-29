// 仅 Dev 在校验后锁定当前进程及其子进程。其他部署保留原上下文。
import {spawnSync} from 'node:child_process'
import {homedir,userInfo} from 'node:os'
import {isDeepStrictEqual} from 'node:util'
import {join} from 'node:path'
import {lstatSync,readFileSync} from 'node:fs'

export let context=process.platform==='linux'?'default':'desktop-linux'
let identity
export let accelerated=false
export let linuxDesktop=false
function requireLocal(ok,message) {
  if (!ok) throw Error(message)
}

export function platformOf(host,selected,endpoint,info,dev=false) {
  const native=host==='linux' && selected==='default'
  const socket=native?'unix:///var/run/docker.sock':{
    darwin:'unix://'+homedir()+'/.docker/run/docker.sock',
    win32:'npipe:////./pipe/dockerdesktoplinuxengine',
    linux:dev && 'unix://'+userInfo().homedir+'/.docker/desktop/docker.sock'
  }[host]
  requireLocal(socket && (native || selected==='desktop-linux') &&
    (host==='win32'?endpoint.toLowerCase():endpoint)===socket,'Select the supported local Docker context and socket')
  if (!info) return
  const arch={x86_64:'amd64',amd64:'amd64',aarch64:'arm64',arm64:'arm64'}[info.Architecture]
  const desktop=host==='linux' && !native?/^Docker Desktop$/i:/Docker Desktop/i
  requireLocal(info.OSType==='linux' && arch && info.OperatingSystem &&
    desktop.test(info.OperatingSystem)!==native,'Use a supported local Linux engine and architecture')
  return 'linux/'+arch
}

function cli(...args) {
  const r=spawnSync('docker',args,{encoding:'utf8',timeout:30000})
  requireLocal(r.status===0,'Start the selected local Docker engine and check Docker CLI, Compose and Buildx support')
  return r.stdout.trim()
}

export function localEngine(request,call=cli,host=process.platform,env=process.env) {
  const {action,pair,reuse}=typeof request==='object'?request:{action:request}
  requireLocal(!env.DOCKER_HOST,'Unset DOCKER_HOST and select the local Docker context')
  const selected=call('context','show')
  requireLocal(selected==='default' || selected==='desktop-linux','Select a supported local Docker context')
  const endpoint=call('context','inspect',selected,'--format','{{.Endpoints.docker.Host}}')
  platformOf(host,selected,endpoint,null,!!action)
  const target=(...args)=>call('--context',selected,...args)
  const info=JSON.parse(target('info','--format',
    '{"OSType":{{json .OSType}},"Architecture":{{json .Architecture}},"OperatingSystem":{{json .OperatingSystem}},"ID":{{json .ID}},"Mirrors":{{json .RegistryConfig.Mirrors}}}'))
  const platform=platformOf(host,selected,endpoint,info,!!action)
  requireLocal(!env.DOCKER_DEFAULT_PLATFORM || env.DOCKER_DEFAULT_PLATFORM===platform,
    'Remove the conflicting DOCKER_DEFAULT_PLATFORM override')
  if (action) {
    requireLocal(typeof info.ID==='string' && info.ID.trim(),'Verify the local Docker engine ID')
    if (!['status','logs','stop','recover'].includes(action))
      requireLocal(!env.BUILDKIT_HOST && (!env.BUILDX_BUILDER || env.BUILDX_BUILDER===selected),
        'Remove conflicting builder overrides')
    if (['create','up','switch','rebuild'].includes(action)) {
      const up=['up','--wait','--no-build','--no-recreate']
      const required=[['config','--format'],up]
      if (action==='create') up.push('--pull')
      else required.push(['start','--wait'])
      if (reuse) required.push(['create','--no-build','--no-recreate','--pull'],['start','--wait'])
      if (pair==='csharp-js') required.push(['create','--no-build','--no-recreate'])
      for (const [cmd,...flags] of required) {
        const help=target('compose',cmd,'--help')
        for (const flag of flags) requireLocal(new RegExp(flag+'(?=\\s|=|$)').test(help),
          'Install compatible Compose with '+cmd+' '+flag+' before changing Dev')
      }
    }
    identity={context:selected,endpoint,platform,id:info.ID}
    accelerated=!!info.Mirrors?.length
    linuxDesktop=host==='linux' && selected==='desktop-linux'
    context=env.DOCKER_CONTEXT=selected
  }
  return platform
}

// 引擎重启可能只改变 ID。日常操作仍须用实际容器、挂载和站点登记确认归属。
export function sameDevEndpoint(saved,current) {
  return typeof saved?.id==='string' && !!saved.id.trim() &&
    isDeepStrictEqual(saved,{...current,id:saved.id})
}

export function stoppedDev(state) {
  return state.Status==='exited' && !state.Running && !state.OOMKilled && !state.Error &&
    !state.Dead && !state.Paused && !state.Restarting &&
    (state.ExitCode===0 || state.ExitCode===255 && state.OOMKilled===false && state.Error==='')
}

export function siteEngine(site,create=false,allowRestart=false) {
  if (create) return identity
  const path=join(site,'engine.json')
  const st=lstatSync(path,{throwIfNoEntry:false})
  if (!st) {
    requireLocal(!linuxDesktop,'Restore the original Dev engine registration')
    return
  }
  requireLocal(st.isFile() && st.nlink===1,'Restore the original Dev engine registration')
  const saved=JSON.parse(readFileSync(path,'utf8'))
  requireLocal(sameDevEndpoint(saved,identity) && (allowRestart || saved.id===identity.id),
    'Restore the original Dev engine and context')
}

export function builder(platform,run) {
  const selected=context
  const bx=(...args)=>run(['buildx',...args],'Check local Buildx '+args[0]+' support for '+selected)
  const data=bx('inspect',selected)
  const fields=key=>[...data.matchAll(new RegExp('^ *'+key+': *(.+)$','gm'))].map(m=>m[1].trim())
  requireLocal(fields('Driver').join()==='docker' && fields('Endpoint').join()===selected &&
    fields('Status').join()==='running' && fields('Platforms').join().replaceAll('*','').split(/, */)
      .some(p=>p===platform || p===platform+'/v8'),
    'Check the running local docker driver, endpoint and native BuildKit platform for '+selected)
  let help=bx('build','--help')
  if (!help.includes('--builder')) help+='\n'+bx('--help')
  for (const flag of ['--builder','--load','--platform','--progress'])
    requireLocal(new RegExp(flag+'(?=\\s|=|$)').test(help),'Install compatible Buildx with '+flag+' for the selected engine')
}

// 恢复只读取候选，写回登记前另行核验。
export function recoveryEngine(call) {
  localEngine('recover',call)
  requireLocal(linuxDesktop,'Select Linux Docker Desktop')
  return identity
}
