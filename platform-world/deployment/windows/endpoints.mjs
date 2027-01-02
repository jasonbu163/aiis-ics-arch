// 外置生产站点的宿主端口。容器内的反向代理、服务地址和数据库配置保持不变。
import {directories,input,select} from '../lib/component-env.mjs'
import {isIPv4} from 'node:net'
import {join} from 'node:path'
import {check,save} from './common.mjs'

export function endpoints(pair,current,base=join(import.meta.dirname,'..'),snapshot={}) {
  const previous=current?.ports
  const cs=pair==='csharp-js'
  const {front,back,pair:folder}=directories(base,cs)
  const legacy=input(join(folder,'.env.prod'))
  const env={}
  for (const [prefix,dir,prior] of [['FRONTEND',front,previous?.web],['BACKEND',back,previous?.api]]) {
    const keys=[prefix+'_BIND_IP',prefix+'_HOST_PORT']
    const values=prior?{[keys[0]]:prior.ip,[keys[1]]:String(prior.port)}:{}
    const fresh=input(join(dir,'.env.prod'))
    if (current && !prior && keys.some(k=>k in legacy && !(k in fresh) && !snapshot[k]?.owned))
      throw Error(prefix+': confirm legacy mapping in component file')
    Object.assign(env,select(keys,fresh,legacy,values,snapshot))
  }
  if (current && !previous && !Object.keys(env).length) return undefined
  function binding(prefix,port,prior) {
    const ip=env[prefix+'_BIND_IP']??prior?.ip??'127.0.0.1'
    const value=env[prefix+'_HOST_PORT']??String(prior?.port??port)
    check(isIPv4(ip),'Invalid '+prefix+'_BIND_IP in .env.prod')
    check(/^[1-9]\d{0,4}$/.test(value)&&Number(value)<=65535,'Invalid '+prefix+'_HOST_PORT in .env.prod')
    return {ip,port:Number(value)}
  }
  const web=binding('FRONTEND',cs?18082:18081,previous?.web)
  if (current && !previous?.api && !env.BACKEND_BIND_IP && !env.BACKEND_HOST_PORT) return {web}
  const api=binding('BACKEND',cs?18109:18108,previous?.api)
  check(web.port!==api.port,'Use different frontend and backend ports')
  return {web,api}
}

export function portOverlay(cmd,dir,cs,ports) {
  if (!ports) return
  const {web,api}=ports
  const file=join(dir,'ports.yml')
  save(file,`services:
  ${cs?'web':'frontend'}:
    ports: !override
      - "${web.ip}:${web.port}:80"
${api?`  backend:
    ports: !override
      - "${api.ip}:${api.port}:${cs?18108:8000}"`:''}
`)
  cmd.push('-f',file)
}

export function matchesPort(list,binding,target) {
  if (!binding) return !list?.length
  return list?.length===1 && list[0].host_ip===binding.ip && +list[0].published===binding.port &&
    list[0].target===target && list[0].protocol==='tcp'
}

export function matchesContainer(node,binding,target) {
  const map=node.HostConfig.PortBindings??{}
  if (!binding) return !Object.keys(map).length
  const ports=map[target+'/tcp']
  if (Object.keys(map).length!==1 || ports?.length!==1) return false
  const {HostIp,HostPort}=ports[0]
  // Docker Desktop 在指定网卡的容器停机时暂显回环和空端口，启动后必须复核实际映射。
  if (node.State?.Running===false && ['created','exited'].includes(node.State.Status) &&
      binding.ip!=='0.0.0.0' && !binding.ip.startsWith('127.') &&
      HostIp==='127.0.0.1' && HostPort==='') return true
  return HostIp===binding.ip && Number(HostPort)===binding.port
}

// Desktop 端口冲突时容器仍可能健康，必须核对实际发布结果。
export function matchesPublished(node,binding,target) {
  if (!binding) return matchesContainer(node,binding,target)
  const ports=node.NetworkSettings.Ports?.[target+'/tcp']
  return node.State.Running && matchesContainer(node,binding,target) &&
    ports?.length===1 && ports[0].HostIp===binding.ip && Number(ports[0].HostPort)===binding.port
}

export function addresses(ports,legacyPort) {
  const url=({ip,port})=>'http://'+ip+':'+port
  return 'Web '+url(ports?.web??{ip:'127.0.0.1',port:legacyPort})+
    (ports?.api?' API '+url(ports.api):' API via Web /api/v1/')
}
