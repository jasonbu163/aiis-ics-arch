// 仅初始化全新、独占的本机 database-only 实例。日常运维直接使用 Compose。
import { image as mysqlImage, policy, registration, validateMount } from './storage.mjs'
import { composePath, verifyRunning } from './bind.mjs'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseEnv } from 'node:util'

const [action, variant, dir, uuid] = process.argv.slice(2)
const frontend = { ts: 'typescript', js: 'javascript' }[variant]
const site = composePath(resolve(dir || '.'))
const hex = bytes => randomBytes(bytes).toString('hex')
const read = path => readFileSync(path, 'utf8')
const save = (name, value) => writeFileSync(join(site, name), value, { flag: 'wx', mode: 0o600 })
const template = () => read(join(import.meta.dirname, '../backend-python/.env.docker.prod.example'))
function check(condition, message) {
  if (!condition) throw new Error(message)
}

function prepare() {
  const id = 'pw' + hex(6)
  mkdirSync(site, { mode: 0o700 })
  mkdirSync(join(site, 'logs'), { mode: 0o700 })
  mkdirSync(join(site, 'profiles'), { mode: 0o700 })
  save('db.env', `COMPOSE_PROJECT_NAME=${id}db
COMPOSE_PATH_SEPARATOR=|
COMPOSE_FILE=docker-compose.database-only.yml|docker-compose.database-only.private.yml
MYSQL_DATABASE=${id}
MYSQL_ROOT_PASSWORD=${hex(32)}
PW_TRUST_CREATORS=OFF
`)
  save('compose.env', `COMPOSE_PROJECT_NAME=${id}app
COMPOSE_PATH_SEPARATOR=|
COMPOSE_FILE=python-${frontend}/docker-compose.prod.yml|docker-compose.app-private.yml
PW_DB_NETWORK=${id}db_default
PW_BACKEND_IMAGE=${id}-backend:initial
PW_ENV_FILE='${site}/app.env'
PW_LOG_DIR='${site}/logs'
PW_PRIVATE_VOLUME=${id}-profiles
FRONTEND_BIND_IP=127.0.0.1
FRONTEND_HOST_PORT=18081
`)
  save('app.env', template().replace(/^MYSQL_DATABASE=.*$/m, 'MYSQL_DATABASE=' + id)
    .replace(/^MYSQL_PASSWORD=.*$/m, 'MYSQL_PASSWORD=' + hex(24))
    .replace(/^JWT_SECRET_KEY=.*$/m, 'JWT_SECRET_KEY=' + hex(32))
    .replace(/^API_PERMISSION_MODE=.*$/m, 'API_PERMISSION_MODE=actions'))
  console.log(`Prepared ${id} (${frontend}). Review db.env before starting MySQL.`)
}

function docker(args, input, env = {}) {
  try {
    return execFileSync('docker', args, {
      input, env: { ...process.env, ...env }, stdio: 'pipe', encoding: 'utf8', timeout: 1200000
    }).trim()
  } catch (error) {
    // 不回显子进程命令、SQL 或含凭据的配置。
    const failure = error.stdout?.split('\n').findLast(line => line.startsWith('{"stage":'))
    throw new Error(`docker ${args[0]} failed (${error.status ?? error.code}). ${failure || ''}`)
  }
}

function init() {
  const db = parseEnv(read(join(site, 'db.env')))
  const config = parseEnv(read(join(site, 'compose.env')))
  const app = parseEnv(read(join(site, 'app.env')))
  const id = db.MYSQL_DATABASE
  const network = id + 'db_default'
  const image = id + '-backend:initial'
  const profiles = id + '-profiles'
  const evidence = id + '-evidence'
  check(/^pw[a-f0-9]{12}$/.test(id) && db.COMPOSE_PROJECT_NAME === id + 'db' &&
    config.COMPOSE_PROJECT_NAME === id + 'app' && config.PW_DB_NETWORK === network &&
    config.PW_PRIVATE_VOLUME === profiles && config.PW_BACKEND_IMAGE === image &&
    config.PW_ENV_FILE === site + '/app.env' &&
    config.COMPOSE_FILE === `python-${frontend}/docker-compose.prod.yml|docker-compose.app-private.yml` &&
    app.MYSQL_DATABASE === id && app.MYSQL_HOST === 'mysql' && app.MYSQL_PORT === '3306' &&
    app.MYSQL_USER === 'pwapp' && /^[0-9a-f]{48}$/.test(app.MYSQL_PASSWORD), 'Unexpected site settings')
  check(!process.env.DOCKER_HOST && /^(unix|npipe):\/\//.test(
    docker(['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'])), 'Local Docker only')
  const inspect = (...args) => JSON.parse(docker(args))[0]
  const node = inspect('container', 'inspect', id + 'db-mysql')
  const net = inspect('network', 'inspect', network)
  const data = id + 'db_mysql_data'
  const devBind = action === 'init-dev' && site === composePath(resolve(import.meta.dirname, '../../runtime/platform-world/dev'))
  if (devBind) {
    const state = registration(site, id + 'db')
    check(state.uuid === uuid, 'Expected the verified Dev registration before initialization')
    validateMount(site, id + 'db', node)
    verifyRunning(state, node)
  }
  check(node.State.Health?.Status === 'healthy' && node.Image === inspect('image', 'inspect', mysqlImage).Id &&
    node.Config.Labels['com.docker.compose.project'] === id + 'db' &&
    (devBind || node.Mounts.some(m => m.Name === data && m.Destination === '/var/lib/mysql')) &&
    (action === 'init-dev'
      ? node.Mounts.length === 2 && node.Mounts.some(m => m.Name === id + '-tls' && m.Destination === '/run/mysql-tls' && !m.RW)
      : node.Mounts.length === 1) &&
    !Object.keys(node.HostConfig.PortBindings || {}).length && net.Internal &&
    Object.keys(node.NetworkSettings.Networks).join() === network &&
    Object.keys(net.Containers).join() === node.Id, 'Expected a healthy, isolated database-only container')
  const [address, bits] = net.IPAM.Config[0].Subnet.split('/')
  check(/^\d+(\.\d+){3}$/.test(address) && +bits >= 8 && +bits <= 30, 'Expected private IPv4 subnet')
  const mask = Buffer.alloc(4)
  mask.writeUInt32BE((0xffffffff << (32 - bits)) >>> 0)
  const host = address + '/' + mask.join('.')
  // C# 的运行时账号使用 CIDR。迁移账号沿用独立的点分掩码。
  const appHost = action === 'init-dev' ? address + '/' + bits : host
  const account = `'migrator'@'${host}'`
  const sql = query => docker(['exec', '-i', node.Id, 'sh', '-ec',
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NB'], query)
  check(/^[a-f0-9-]{36}$/.test(uuid) && sql('SELECT @@server_uuid') === uuid, 'Wrong server UUID')
  check(sql('SELECT @@version,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),@@log_bin=0 OR @@log_bin_trust_function_creators=1')
    === policy.managed + '\t28800\t1', 'Check MySQL version, time zone and trigger policy')
  check(sql('SHOW DATABASES').split('\n').sort().join() ===
    ['mysql','sys','performance_schema','information_schema',id].sort().join() &&
    sql("SELECT CONCAT(user,'@',host,account_locked) FROM mysql.user ORDER BY user") ===
    'mysql.infoschema@localhostY\nmysql.session@localhostY\nmysql.sys@localhostY\nroot@localhostN' &&
    sql(`USE ${id}; SELECT (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE())
      + (SELECT COUNT(*) FROM information_schema.routines WHERE routine_schema=DATABASE())
      + (SELECT COUNT(*) FROM information_schema.events WHERE event_schema=DATABASE())
      + (SELECT COUNT(*) FROM information_schema.processlist WHERE id<>connection_id()
          AND NOT (user='event_scheduler' AND command='Daemon'))`) === '0', 'Not a new exclusive empty instance')
  for (const name of [profiles, evidence]) {
    check(!docker(['volume','ls','--filter','name=^'+name+'$','--format','{{.Name}}']), 'Site volume already exists')
  }
  const runner = inspect('image', 'inspect', image).Id
  for (const volume of [profiles, evidence]) {
    docker(['volume', 'create', volume])
    docker(['run', '--rm', '--network', 'none', '-v', volume + ':/out', runner, 'chmod', '700', '/out'])
  }
  const maintain = (action, overrides) => {
    const env = { ...parseEnv(template()), MYSQL_DATABASE: id, JWT_SECRET_KEY: app.JWT_SECRET_KEY, ...overrides }
    return docker(['run', '--rm', '--network', network, ...Object.keys(env).flatMap(k => ['-e', k]),
      ...(action === 'schema' ? ['-v', evidence + ':/evidence'] : []),
      runner, 'python', 'main.py', '--maintenance', action], undefined, env)
  }
  const secret = hex(24)
  save('identity.txt', `${id} ${uuid} ${appHost} ${runner}\n`)
  sql(`CREATE USER ${account} IDENTIFIED BY '${secret}' ACCOUNT LOCK`)
  try {
    sql(`GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON ${id}.* TO ${account};
        GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON ${id}.* TO ${account};
        ALTER USER ${account} ACCOUNT UNLOCK`)
    const output = maintain('schema', {
      MYSQL_USER: 'migrator', MYSQL_PASSWORD: secret, PW_EXPECTED_ACCOUNT: 'migrator@' + host,
      PW_EXPECTED_HOST: 'mysql', PW_EXPECTED_PORT: '3306', PW_EXPECTED_DATABASE: id,
      PW_EXPECTED_SERVER_UUID: uuid, PW_WRITES_PAUSED: '1', PW_OPERATION_ID: id,
      ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE: '/evidence/energy.json'
    })
    const steps = output.split('\n').filter(line => line.startsWith('{"revision":'))
    save('migration.jsonl', steps.join('\n') + '\n')
    check(steps.length === 40 && sql(`SELECT version_num FROM ${id}.alembic_version`) === 'e4122104c101',
      'Check migration evidence')
  } finally {
    check(sql('SELECT @@server_uuid') === uuid, 'Isolate instance and verify DBA access immediately')
    sql(`ALTER USER ${account} ACCOUNT LOCK; REVOKE ALL PRIVILEGES, GRANT OPTION FROM ${account}`)
    const sessions = "SELECT ID FROM information_schema.processlist WHERE user='migrator'"
    for (const connection of sql(sessions).split('\n').filter(Boolean)) {
      try { sql('KILL CONNECTION ' + Number(connection)) } catch { /* 连接可能已退出，随后复核。 */ }
    }
    check(!sql(sessions) && sql("SELECT account_locked FROM mysql.user WHERE user='migrator'") === 'Y' &&
      sql(`SHOW GRANTS FOR ${account}`).split(' TO ')[0] === 'GRANT USAGE ON *.*', 'Verify revocation immediately')
    console.log('Migrator locked. Temporary grants revoked.')
  }
  check(sql(`SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema='${id}'
    AND event_object_table='acq_plc_facts_history' AND definer='migrator@${host}'`) === '3', 'Unexpected triggers')
  // 锁定的触发器定义者仍需以下表级权限。
  const user = `'pwapp'@'${appHost}'`
  sql(`GRANT SELECT,TRIGGER ON ${id}.acq_plc_facts_history TO ${account};
      GRANT SELECT ON ${id}.acq_consumption_activation TO ${account};
      GRANT SELECT ON ${id}.acq_consumption_streams TO ${account};
      GRANT INSERT ON ${id}.acq_consumption_events TO ${account};
      CREATE USER ${user} IDENTIFIED BY '${app.MYSQL_PASSWORD}';
      GRANT SELECT,INSERT,UPDATE,DELETE ON ${id}.* TO ${user}`)
  const password = 'Aa1!' + hex(8)
  save('initial-admin.txt', password + '\n')
  const result = maintain('bootstrap-users', {
    MYSQL_USER: 'pwapp', MYSQL_PASSWORD: app.MYSQL_PASSWORD,
    ADMIN_BOOTSTRAP_ENABLED: 'True', ADMIN_BOOTSTRAP_PASSWORD: password
  })
  check(result.includes('status=created username=admin'), 'Check bootstrap result')
  console.log('40 migrations completed. Admin created. Protect initial-admin.txt and rotate the password.')
}

if (!['prepare','init','init-dev'].includes(action) || !['js','ts'].includes(variant) || !dir ||
    process.argv.length !== (action === 'prepare' ? 5 : 6)) {
  console.log('node init-db.mjs prepare ts|js SITE\nnode init-db.mjs init ts|js SITE SERVER_UUID')
  if (action) process.exitCode = 2
} else {
  try {
    check(!/['\r\n$]/.test(site), 'Choose a plain site path')
    if (action === 'prepare') prepare()
    else init()
  } catch (error) {
    console.error(error.message)
    if (action !== 'prepare') console.error('Stop. Keep isolated. Check the migration account and evidence before recovery.')
    process.exitCode = 1
  }
}

