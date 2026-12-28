// 仅全新实例允许进入迁移。沿用 init-db 与 verify_empty_mysql 的独占检查和迁移合同。
import { image as mysqlImage, policy } from '../lib/storage.mjs'
import { certificates } from './csharp.mjs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { check,docker,hash,healthy,hex,inspect,read,save,vacant } from './common.mjs'
export function sql(s,input) {
  return docker(['exec','-i',s.db,'sh','-ec','MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --default-character-set=utf8mb4 --protocol=socket -uroot -NB'],{input})
}
export function identity(s) {
  const node=inspect('container',s.db)
  const net=inspect('network',s.network)
  check(node.Id===s.db && node.Image===s.mysql && node.Config.Labels['com.docker.compose.project']===s.project &&
    node.Mounts.length===(s.tls?2:1) && node.Mounts.some(m=>m.Name===s.volume && m.Destination==='/var/lib/mysql') &&
    (!s.tls || node.Mounts.some(m=>m.Name===s.tls && m.Destination==='/run/mysql-tls' && !m.RW)) &&
    !Object.keys(node.HostConfig.PortBindings??{}).length && net.Id===s.netId && net.Internal &&
    Object.keys(node.NetworkSettings.Networks).join()===s.network &&
    Object.keys(net.Containers??{}).every(id=>[s.db,s.current?.api,s.candidate?.api,s.python?.api].includes(id)),'Database identity or network mismatch')
  return node.State.Running
}
export function checkServer(uuid,row) {
  check(row===[uuid,policy.managed,28800,1].join('\t'),'UUID, version, clock or trigger policy mismatch')
}
export function checkSchemas(id,schemas) {
  check(schemas.split('\n').sort().join()===['mysql','sys','performance_schema','information_schema',id].sort().join(),'Unexpected database')
}
export function checkRights(id,host,rights) {
  const suffix=' TO `migrator`@`'+host+'`'
  const lines=rights.split('\n'),target=' ON `'+id+'`.*'+suffix
  const grant=lines.find(line=>line.startsWith('GRANT ') && line.endsWith(target))
  const required=['SELECT','INSERT','UPDATE','DELETE','CREATE','DROP','REFERENCES','INDEX','ALTER','LOCK TABLES','SHOW VIEW','EVENT','TRIGGER']
  check(lines.length===2 && lines.includes('GRANT USAGE ON *.*'+suffix) && grant &&
    grant.slice(6,-target.length).split(', ').sort().join()===required.sort().join(),'Unexpected migration grants')
}
export function online(s) {
  if (!identity(s)) docker(['start',s.db])
  healthy(s.db)
  checkServer(s.uuid,sql(s,'SELECT @@server_uuid,@@version,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),@@log_bin_trust_function_creators'))
}
export function quiet(s) {
  check(!sql(s,"SELECT ID FROM information_schema.processlist WHERE id<>connection_id() AND NOT (user='event_scheduler' AND command='Daemon')"),'Unexpected database sessions')
}
export function provision(s,site,record) {
  const {project,network,volume,id}=s
  const name=project+'-mysql'
  for (const [kind,resource] of [['container',name],['network',network],['volume',volume],['volume',s.evidence]]) vacant(kind,resource)
  const base=join(import.meta.dirname,'..')
  const env=join(site,'db.env')
  save(env,'MYSQL_DATABASE='+id+'\nMYSQL_ROOT_PASSWORD='+hex(32)+'\nMYSQL_PORT=3306\nMYSQL_HOST_PORT=3306\nMYSQL_USER=unused\nMYSQL_PASSWORD=unused\n'+(s.tls?'PW_TLS_VOLUME='+s.tls+'\n':''))
  const compose=['compose','-p',project,'--env-file',env,'-f',join(base,'docker-compose.database-only.yml'),
    '-f',join(base,'docker-compose.database-only.prod.yml'),'-f',join(import.meta.dirname,'database.yml')]
  if (s.tls) compose.push('-f',join(import.meta.dirname,'database-tls.yml'))
  const cfg=JSON.parse(docker([...compose,'config','--format','json']))
  const db=cfg.services.mysql
  check(Object.keys(cfg.services).join()==='mysql' && db.container_name===name && db.image===mysqlImage &&
    !db.ports?.length && !db.extra_hosts && cfg.networks.default.internal && cfg.networks.default.name===network &&
    cfg.volumes.mysql_data.name===volume && db.volumes.length===(s.tls?2:1) && db.volumes.some(v=>v.source==='mysql_data' && v.target==='/var/lib/mysql') &&
    db.environment.MYSQL_ROOT_HOST==='localhost' && !db.environment.MYSQL_USER && !db.environment.MYSQL_PASSWORD &&
    db.environment.MYSQL_DATABASE===id && db.command[0]==='--log-bin-trust-function-creators=ON','Unsafe MySQL compose model')
  s.mysql=inspect('image',db.image).Id
  if (s.tls) {
    check(cfg.volumes.tls.name===s.tls && db.volumes.some(v=>v.source==='tls'&&v.read_only&&v.target==='/run/mysql-tls') &&
      db.command.slice(1).join()==='--ssl-ca=/run/mysql-tls/ca.pem,--ssl-cert=/run/mysql-tls/server.pem,--ssl-key=/run/mysql-tls/server.key','TLS configuration mismatch')
    record('create-tls')
    certificates(s)
  }
  record('create-database')
  docker([...compose,'up','--pull','never','--wait','--wait-timeout','180','-d','mysql'])
  s.db=inspect('container',name).Id
  const net=inspect('network',network)
  s.netId=net.Id
  const [address,bits]=net.IPAM.Config[0].Subnet.split('/')
  check(/^\d+(\.\d+){3}$/.test(address) && +bits>=8 && +bits<=30,'Private IPv4 required')
  const mask=Buffer.alloc(4)
  mask.writeUInt32BE((0xffffffff << (32-bits))>>>0)
  s.host=address+'/'+mask.join('.')
  if (s.tls) s.source=address+'/'+bits
  check(identity(s) && Object.keys(net.Containers).join()===s.db,'Not exclusive')
  s.uuid=sql(s,'SELECT @@server_uuid')
  check(/^[a-f0-9-]{36}$/.test(s.uuid),'Unknown server UUID')
  record('verify-empty')
  online(s)
  quiet(s)
  checkSchemas(id,sql(s,'SHOW DATABASES'))
  check(sql(s,"SELECT CONCAT(user,'@',host,account_locked) FROM mysql.user ORDER BY user")==='mysql.infoschema@localhostY\nmysql.session@localhostY\nmysql.sys@localhostY\nroot@localhostN' &&
    sql(s,`USE ${id}; SELECT (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE())
      + (SELECT COUNT(*) FROM information_schema.routines WHERE routine_schema=DATABASE())
      + (SELECT COUNT(*) FROM information_schema.events WHERE event_schema=DATABASE())`)==='0','Unexpected database, account or object')
}
export function revoke(s,user,password) {
  check(['migrator','backup','bootstrap'].includes(user) && sql(s,'SELECT @@server_uuid')===s.uuid,'Isolate and verify DBA access')
  const account=user==='backup' ? "'backup'@'localhost'" : "'"+user+"'@'"+s.host+"'"
  check(sql(s,`SELECT user FROM mysql.user WHERE user='${user}'`)===user,'Missing or ambiguous temporary account; isolate')
  sql(s,`ALTER USER ${account} ACCOUNT LOCK`)
  const sessions=`SELECT ID FROM information_schema.processlist WHERE user='${user}'`
  for (const conn of sql(s,sessions).split('\n').filter(Boolean)) {
    try { sql(s,'KILL CONNECTION '+Number(conn)) } catch { /* 连接可能刚退出，以下复核。 */ }
  }
  sql(s,`REVOKE ALL PRIVILEGES, GRANT OPTION FROM ${account}`)
  check(!sql(s,sessions) && sql(s,`SELECT account_locked FROM mysql.user WHERE user='${user}'`)==='Y' &&
    sql(s,`SHOW GRANTS FOR ${account}`)==='GRANT USAGE ON *.* TO '+account.replaceAll("'","`"),'Revocation unverified; isolate')
  // 中断时原随机口令已丢失。只在核验撤权和锁户后重设临时账号口令，全程不解锁。
  if (!password) {
    password=hex(24)
    sql(s,`ALTER USER ${account} IDENTIFIED BY '${password}' ACCOUNT LOCK`)
  }
  if (user==='backup') {
    const result=docker(['exec','-e','MYSQL_PWD',s.db,'sh','-ec',
      'if result=$(mysql --protocol=socket -ubackup -NB -e "SELECT 1" 2>&1); then exit 1; fi; echo "$result"'],
      {env:{...process.env,MYSQL_PWD:password}})
    check(/^ERROR 3118 /.test(result),'Backup login denial unverified')
  } else {
    const image=s.maintenance??s.candidate?.image??s.image
    check(/^sha256:[a-f0-9]{64}$/.test(image),'Missing maintenance identity; isolate')
    deniedLogin(s,image,user,password)
  }
  console.log(user,'locked, no sessions, USAGE only, login denied 3118')
}
export function grants(s,app) {
  const {id,host}=s
  const account="'migrator'@'"+host+"'"
  const user="'pwapp'@'"+(s.source??host)+"'"
  const rights=s.backend==='csharp' && s.mode==='ReadOnly'?'SELECT':'SELECT,INSERT,UPDATE,DELETE'
  check(/^[a-f0-9]{48}$/.test(app.MYSQL_PASSWORD) && sql(s,`SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema='${id}'
    AND event_object_table='acq_plc_facts_history' AND definer='migrator@${host}'`)==='3','Unexpected trigger definer')
  sql(s,`GRANT SELECT,TRIGGER ON ${id}.acq_plc_facts_history TO ${account};
    GRANT SELECT ON ${id}.acq_consumption_activation TO ${account};
    GRANT SELECT ON ${id}.acq_consumption_streams TO ${account};
    GRANT INSERT ON ${id}.acq_consumption_events TO ${account};
    CREATE USER ${user} IDENTIFIED BY '${app.MYSQL_PASSWORD}' ${s.tls?'REQUIRE SSL':''};
    GRANT ${rights} ON ${id}.* TO ${user}`)
}
export function checkAccess(s) {
  const account="'pwapp'@'"+s.source+"'"
  const grants=sql(s,'SHOW GRANTS FOR '+account).split('\n')
  const rights=s.mode==='ReadOnly'?'SELECT':'SELECT, INSERT, UPDATE, DELETE'
  check(grants.length===2 && grants.some(g=>g.startsWith('GRANT USAGE ON *.* TO ')) &&
    grants.some(g=>g.startsWith('GRANT '+rights+' ON `'+s.id+'`.* TO ')) &&
    grants.every(g=>!g.includes('WITH GRANT OPTION')) &&
    sql(s,"SELECT ssl_type,account_locked FROM mysql.user WHERE user='pwapp' AND host='"+s.source+"'")==='ANY\tN','C# privileges changed')
}
export function layout(s) {
  const names=sql(s,'SHOW TABLES FROM '+s.id).split('\n')
  check(names.length>=77 && names.every(name=>/^[a-zA-Z0-9_]+$/.test(name)),'Missing or unknown table')
  return hash(sql(s,'USE '+s.id+';'+names.map(name=>'SHOW CREATE TABLE `'+name+'`;').join('')+
    'SELECT trigger_name,action_statement,definer FROM information_schema.triggers WHERE trigger_schema=DATABASE() ORDER BY trigger_name')
    .replace(/ AUTO_INCREMENT=\d+/g,''))
}
export function checkTrigger(s,app,image) {
  const code=`
import os,pymysql
c=pymysql.connect(host='mysql',user='pwapp',password=os.environ['MYSQL_PASSWORD'],database=os.environ['MYSQL_DATABASE'])
with c.cursor() as q:
 q.execute("SET @acq006_append_seq=1,@acq006_append_hash=UNHEX(SHA2(UUID(),256)),@k=UUID()")
 q.execute("INSERT INTO acq_consumption_streams VALUES (@k,1,1,1)")
 q.execute("INSERT INTO acq_plc_facts_history(instance_id,sample_id,plc_id,db_number,source_generation,source_seq,points_json,content_hash,sampled_at,stored_at,expires_at) VALUES (@k,@k,@k,1,@k,1,JSON_ARRAY(),@acq006_append_hash,NOW(),NOW(),NOW()+INTERVAL 1 DAY)")
 q.execute("SELECT COUNT(*) FROM acq_consumption_events WHERE plc_id=@k")
 assert q.fetchone()[0]==1
 for stmt in ['UPDATE acq_plc_facts_history SET source_seq=2 WHERE plc_id=@k','DELETE FROM acq_plc_facts_history WHERE plc_id=@k']:
  try: q.execute(stmt)
  except pymysql.MySQLError as e: assert e.args[0]==1644
  else: raise RuntimeError('missing guard')
c.rollback()
`
  docker(['run','--rm','--network',s.network,'-e','MYSQL_PASSWORD','-e','MYSQL_DATABASE',image,'python','-c',code],{env:{...process.env,MYSQL_PASSWORD:app.MYSQL_PASSWORD,MYSQL_DATABASE:s.id}})
}
export function initialize(s,site,password,record) {
  const {id,host,uuid,network,evidence}=s
  const image=s.maintenance??s.candidate.image
  const app=parseEnv(read(join(site,s.maintenance?'maintenance.env':'base.env')))
  const account="'migrator'@'"+host+"'"
  const secret=hex(24)
  docker(['volume','create','--label','pw.site='+id,evidence])
  docker(['run','--rm','--network','none','-v',evidence+':/out',image,'chmod','700','/out'])
  const maintain=(action,extra)=>{
    const vars={...app,...extra}
    return docker(['run','--rm','--name',id+'-'+action,'--network',network,...Object.keys(vars).flatMap(k=>['-e',k]),
      ...(action==='schema'?['-v',evidence+':/evidence']:[]),image,'python','main.py','--maintenance',action],
      {env:{...process.env,...vars},timeout:240000})
  }
  record('migration')
  sql(s,`CREATE USER ${account} IDENTIFIED BY '${secret}' ACCOUNT LOCK`)
  try {
    // 独立管理侧超时保护，主进程被杀也能锁户与撤权。正常结束后锁户标记避免误撤 DEFINER。
    docker(['exec','-d',s.db,'sh','-ec',`sleep 270; export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
      if [ "$(mysql -uroot -NB -e "SELECT account_locked FROM mysql.user WHERE user='migrator'")" = N ]; then
        mysql -uroot -e "ALTER USER ${account} ACCOUNT LOCK; REVOKE ALL PRIVILEGES, GRANT OPTION FROM ${account}"
        mysql -uroot -NB -e "SELECT CONCAT('KILL ',id,';') FROM information_schema.processlist WHERE user='migrator'" | mysql -uroot
      fi`])
    quiet(s)
    sql(s,`GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON ${id}.* TO ${account};
      GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON ${id}.* TO ${account}; ALTER USER ${account} ACCOUNT UNLOCK`)
    const rights=sql(s,`SHOW GRANTS FOR ${account}`)
    save(join(site,'migration-grants.txt'),rights)
    checkRights(id,host,rights)
    const output=maintain('schema',{MYSQL_USER:'migrator',MYSQL_PASSWORD:secret,PW_EXPECTED_ACCOUNT:'migrator@'+host,
      PW_EXPECTED_HOST:'mysql',PW_EXPECTED_PORT:'3306',PW_EXPECTED_DATABASE:id,PW_EXPECTED_SERVER_UUID:uuid,
      PW_WRITES_PAUSED:'1',PW_OPERATION_ID:id,ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE:'/evidence/energy.json'})
    const steps=output.split('\n').filter(line=>line.startsWith('{"revision":'))
    save(join(site,'migration.jsonl'),steps.join('\n')+'\n')
    check(steps.length===40 && steps.every(line=>JSON.parse(line).status==='completed') &&
      sql(s,'SELECT version_num FROM '+id+'.alembic_version')==='e4122104c101','Incomplete migration')
  } catch (error) {
    if (error.steps?.length) save(join(site,'partial-migration.jsonl'),error.steps.join('\n')+'\n')
    throw error
  } finally {
    revoke(s,'migrator',secret)
  }
  if (s.backend==='csharp') {
    record('bootstrap-csharp')
    const boot="'bootstrap'@'"+host+"'"
    const pwd=hex(24)
    sql(s,`CREATE USER ${boot} IDENTIFIED BY '${pwd}' ACCOUNT LOCK`)
    try {
      sql(s,`GRANT SELECT,INSERT ON ${id}.users TO ${boot}; ALTER USER ${boot} ACCOUNT UNLOCK`)
      const fixture=process.platform==='darwin'?{OPERATOR_BOOTSTRAP_ENABLED:'True',OPERATOR_BOOTSTRAP_PASSWORD:read(join(site,'operator.test'))}:{}
      const result=maintain('bootstrap-users',{MYSQL_USER:'bootstrap',MYSQL_PASSWORD:pwd,
        ADMIN_BOOTSTRAP_ENABLED:'True',ADMIN_BOOTSTRAP_PASSWORD:password,ADMIN_BOOTSTRAP_RESET_PASSWORD:'False',...fixture})
      check(result.includes('status=created username=admin'),'Administrator bootstrap failed')
    } finally {
      revoke(s,'bootstrap',pwd)
    }
    grants(s,{MYSQL_PASSWORD:read(join(site,'application.secret'))})
    checkAccess(s)
    if (s.shared) {
      const python=parseEnv(read(join(site,'base.env')))
      check(python.MYSQL_USER==='pwpython' && python.MYSQL_DATABASE===id &&
        /^[a-f0-9]{48}$/.test(python.MYSQL_PASSWORD),'Invalid Python account')
      const user="'pwpython'@'"+host+"'"
      sql(s,`CREATE USER ${user} IDENTIFIED BY '${python.MYSQL_PASSWORD}';
        GRANT SELECT,INSERT,UPDATE,DELETE ON ${id}.* TO ${user}`)
    }
    s.layout=layout(s)
    return
  }
  record('bootstrap')
  grants(s,app)
  checkTrigger(s,app,image)
  s.layout=layout(s)
  check(maintain('bootstrap-users',{ADMIN_BOOTSTRAP_ENABLED:'True',ADMIN_BOOTSTRAP_PASSWORD:password}).includes('status=created username=admin'),'Bootstrap failed')
  if (process.platform==='darwin') {
    const before=sql(s,'SELECT SHA2(password,256) FROM '+id+'.users')
    check(maintain('bootstrap-users',{ADMIN_BOOTSTRAP_ENABLED:'True',ADMIN_BOOTSTRAP_PASSWORD:hex(10)}).includes('status=exists username=admin') &&
      before===sql(s,'SELECT SHA2(password,256) FROM '+id+'.users'),'Bootstrap reset')
  }
}

function deniedLogin(s,image,user,password) {
  docker(['run','--pull=never','--rm','--network',s.network,'-e','MYSQL_PASSWORD','-e','MYSQL_USER',image,'python','-c',`
import os,pymysql
try: pymysql.connect(host='mysql',user=os.environ['MYSQL_USER'],password=os.environ['MYSQL_PASSWORD'])
except pymysql.MySQLError as e:
 if e.args[0]!=3118: raise
else: raise RuntimeError()
`],{env:{...process.env,MYSQL_USER:user,MYSQL_PASSWORD:password}})
}
