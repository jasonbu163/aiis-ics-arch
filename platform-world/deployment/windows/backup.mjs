// 限停写窗口，逻辑备份加密校验后才发布。恢复密钥与包分别保管。
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {check,docker,hash,hex,manifest,read} from './common.mjs'
import {quiet,revoke,sql} from './database.mjs'
export function counts(s) {
  const tables=sql(s,'SHOW TABLES FROM '+s.id).split('\n')
  check(tables.every(t=>/^[a-zA-Z0-9_]+$/.test(t)),'Unexpected table')
  return sql(s,'USE '+s.id+';'+tables.map(t=>"SELECT '"+t+"', COUNT(*) FROM `"+t+"`;").join(''))
}
// 排除 AUTO_INCREMENT 计数、动态索引基数及实例相关的 DEFINER 主机，另验实际授权。
export function reconciliation(s) {
  const query=`USE ${s.id};
    SELECT table_name,ordinal_position,column_name,column_type,is_nullable,column_default,extra,character_set_name,collation_name
      FROM information_schema.columns WHERE table_schema=DATABASE() ORDER BY table_name,ordinal_position;
    SELECT table_name,index_name,non_unique,seq_in_index,column_name,sub_part,index_type
      FROM information_schema.statistics WHERE table_schema=DATABASE() ORDER BY table_name,index_name,seq_in_index;
    SELECT table_name,constraint_name,constraint_type,enforced FROM information_schema.table_constraints
      WHERE table_schema=DATABASE() ORDER BY table_name,constraint_name;
    SELECT trigger_name,event_object_table,event_manipulation,action_timing,action_statement
      FROM information_schema.triggers WHERE trigger_schema=DATABASE() ORDER BY trigger_name;
    SELECT HEX(task_no),production_status FROM plan_main ORDER BY id;
    SELECT HEX(task_no),production_status FROM performance_main ORDER BY id;
    SELECT HEX(username),role,is_active FROM users ORDER BY id`
  const maintenance=s.backend==='csharp'?';SELECT id,HEX(task_no),HEX(equipment_code),HEX(content),status FROM maintenance_logs ORDER BY id':''
  return hash(sql(s,query+maintenance))
}
export function decrypt(data,key) {
  const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),data.subarray(0,12))
  cipher.setAuthTag(data.subarray(12,28))
  const body=gunzipSync(Buffer.concat([cipher.update(data.subarray(28)),cipher.final()]))
  const value=JSON.parse(body)
  check(value.sql?.includes('CREATE TABLE') && value.sql.includes('TRIGGER') &&
    value.sql.includes('INSERT INTO `users`') && value.sha===hash(value.sql),'Invalid backup')
  return value
}
export function recoveryInput(input) {
  const lines=input.replace(/\r?\n$/,'').split(/\r?\n/)
  check(lines.length===2 && lines.every(line=>line && !/[\r\x00]/.test(line)),'Expected key and password on separate lines')
  return lines
}
export function backup(s,site,key,closed) {
  quiet(s)
  const c=s.current
  const dir=join(site,c.version)
  const cfg=join(dir,'settings')
  const pwd=hex(24)
  const account="'backup'@'localhost'"
  let dump
  sql(s,`DROP USER IF EXISTS ${account}; CREATE USER ${account} IDENTIFIED BY '${pwd}' ACCOUNT LOCK`)
  try {
    sql(s,`GRANT SELECT,SHOW VIEW,TRIGGER ON ${s.id}.* TO ${account}; ALTER USER ${account} ACCOUNT UNLOCK`)
    dump=docker(['exec','-e','MYSQL_PWD',s.db,'mysqldump','-ubackup','--protocol=socket','--default-character-set=utf8mb4',
      '--single-transaction','--hex-blob','--triggers','--no-tablespaces','--set-gtid-purged=OFF',s.id],
      {env:{...process.env,MYSQL_PWD:pwd}})
  } finally {
    revoke(s,'backup',pwd)
    closed()
  }
  const time=new Date(Date.now()+28800000).toISOString().replace('Z','+08:00')
  const cs=s.backend==='csharp'
  const payload={time,backend:s.backend,mode:s.mode,sql:dump,sha:hash(dump),database:s.id,uuid:s.uuid,host:s.host,layout:s.layout,counts:counts(s),reconciliation:reconciliation(s),
    version:c,frontend:s.frontend,app:read(join(dir,cs?'runtime.json':'app.env')),
    tls:cs?{server:'mysql',trust:'VerifyFull',ca:read(join(site,'ca.pem')),source:s.source}:undefined,nginx:read(c.nginx),source:read(join(dir,'source.json')),
    settings:Object.fromEntries(Object.keys(manifest(cfg)).map(n=>[n,read(join(cfg,n))])),
    grants:sql(s,`SHOW GRANTS FOR 'migrator'@'${s.host}'; SHOW GRANTS FOR 'pwapp'@'${s.source??s.host}'`)}
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv)
  const encrypted=Buffer.concat([cipher.update(gzipSync(JSON.stringify(payload))),cipher.final()])
  const folder=join(site,'backups')
  mkdirSync(folder,{recursive:true})
  const file=join(folder,time.replaceAll(':','-')+'-'+hex(5)+'.pw')
  const temp=file+'.part'
  writeFileSync(temp,Buffer.concat([iv,cipher.getAuthTag(),encrypted]),{flag:'wx',mode:0o600})
  const data=readFileSync(temp)
  check(decrypt(data,key).sha===payload.sha,'Backup validation failed')
  renameSync(temp,file)
  console.log('Backup',file,time,c.version,hash(data))
}
