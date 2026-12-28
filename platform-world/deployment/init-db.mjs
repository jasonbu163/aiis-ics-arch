// 全新独占生产实例用 prepare / init，ts、js 分别选择对应的 Python 生产 Compose。
// 统一 Dev 的两套组合由 dev.mjs 准备文件，内部调用 init-dev ts。已有库不走此入口。
import {guardPrepared} from './lib/prepared.mjs'
import {localEngine,siteEngine} from './lib/engine.mjs'
import { clearBootstrapShell, createAdmin, initialAdmin } from './lib/bootstrap.mjs'
import { image as mysqlImage, policy, registration, validateMount } from './lib/storage.mjs'
import { composePath, verifyRunning } from './lib/bind.mjs'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { prepareSite, projectOptions, siteProjects } from './lib/project.mjs'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseEnv } from 'node:util'

clearBootstrapShell()
const [action, variant, dir, uuid] = process.argv.slice(2)
const frontend = { ts: 'typescript', js: 'javascript' }[variant]
const site = composePath(resolve(dir || '.'))
const hex = bytes => randomBytes(bytes).toString('hex')
const read = path => readFileSync(path, 'utf8')
const save = (name, value) => writeFileSync(join(site, name), value, { flag: 'wx', mode: 0o600 })
const template = () => read(join(import.meta.dirname, 'python-typescript/app.env.example'))
function check(condition, message) {
  if (!condition) throw new Error(message)
}

function docker(args, input, env = {}) {
  try {
    const output = execFileSync('docker', args, {
      input, env: { ...process.env, ...env }, stdio: 'pipe', encoding: 'utf8', timeout: 1200000
    })
    return args.includes('bootstrap-users') ? output : output.trim()
  } catch (error) {
    // 不回显子进程命令、SQL 或含凭据的配置。
    const failure = args.includes('bootstrap-users') ? '' : error.stdout?.split('\n').findLast(line => line.startsWith('{"stage":'))
    throw new Error(`docker ${args[0]} failed (${error.status ?? error.code}). ${failure || ''}`)
  }
}

function init() {
  check(/^[a-f0-9-]{36}$/.test(uuid),'Expected server UUID')
  const dbSource = read(join(site, 'db.env'))
  const db = parseEnv(dbSource)
  const compose = join(site, 'compose.env')
  const source = read(compose)
  const config = parseEnv(source)
  const appSource = read(join(site, 'app.env'))
  const app = parseEnv(appSource)
  check(app.ADMIN_BOOTSTRAP_ENABLED === 'False' &&
    !/\$\{?ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)/i.test(dbSource + '\n' + appSource) &&
    ![db,app].some(config => Object.keys(config).some(key => /^ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)$/i.test(key))),
    'Keep runtime bootstrap disabled and initial credentials out of app.env and db.env')
  const id = db.MYSQL_DATABASE
  const project = db.COMPOSE_PROJECT_NAME
  const dev = action === 'init-dev'
  check(!dev || variant === 'ts' && site === composePath(resolve(import.meta.dirname, '../../runtime/platform-world/dev')),
    'Expected registered Dev location')
  siteProjects(id, project, config.COMPOSE_PROJECT_NAME, dev)
  const pinned = dev && process.env.PW_INIT_IMAGES ? JSON.parse(process.env.PW_INIT_IMAGES) : null
  const guard = () => { if (pinned) guardPrepared(pinned, project, id) }
  const admin = dev ? initialAdmin(read(0), true) : initialAdmin(source, false, lstatSync(compose))
  const network = project + '_default'
  const image = id + '-backend:initial'
  const profiles = id + '-profiles'
  const evidence = id + '-evidence'
  check(db.COMPOSE_FILE === 'docker-compose.database-only.yml|docker-compose.database-only.private.yml' &&
    db.COMPOSE_PATH_SEPARATOR === '|' && config.COMPOSE_PATH_SEPARATOR === '|' &&
    config.PW_DB_NETWORK === network &&
    config.PW_PRIVATE_VOLUME === profiles && config.PW_BACKEND_IMAGE === image &&
    config.PW_ENV_FILE === site + '/app.env' &&
    config.COMPOSE_FILE === `python-${frontend}/docker-compose.prod.yml|docker-compose.app-private.yml` &&
    app.MYSQL_DATABASE === id && app.MYSQL_HOST === 'mysql' && app.MYSQL_PORT === '3306' &&
    app.MYSQL_USER === 'pwapp' && /^[0-9a-f]{48}$/.test(app.MYSQL_PASSWORD), 'Unexpected site settings')
  if (dev) {
    localEngine(action)
    siteEngine(site)
    guard()
  } else check(!process.env.DOCKER_HOST && /^(unix|npipe):\/\//.test(
    docker(['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'])), 'Local Docker only')
  const inspect = (...args) => JSON.parse(docker(args))[0]
  const node = inspect('container', 'inspect', project + '-mysql')
  check(!pinned || pinned.mysqlContainer && node.Id === pinned.mysqlContainer && node.Image === pinned.mysql,
    'Unexpected prepared MySQL target')
  const net = inspect('network', 'inspect', network)
  const data = project + '_mysql_data'
  if (dev) {
    const state = registration(site, project)
    check(state.uuid === uuid, 'Expected the verified Dev registration before initialization')
    validateMount(site, project, node)
    verifyRunning(state, node)
  }
  check(node.Name === '/' + project + '-mysql' && node.Config.Labels['com.docker.compose.service'] === 'mysql' &&
    net.Labels['com.docker.compose.project'] === project && net.Labels['com.docker.compose.network'] === 'default' &&
    node.NetworkSettings.Networks[network]?.NetworkID === net.Id &&
    docker(['ps','-a','--filter','label=com.docker.compose.project='+project,'--format','{{.Names}}']) === project+'-mysql' &&
    node.State.Health?.Status === 'healthy' && node.Image === inspect('image', 'inspect', mysqlImage).Id &&
    node.Config.Labels['com.docker.compose.project'] === project &&
    (dev || node.Mounts.some(m => m.Type === 'volume' && m.RW && m.Name === data && m.Destination === '/var/lib/mysql')) &&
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
  check(sql('SELECT @@server_uuid') === uuid, 'Wrong server UUID')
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
  const backend = inspect('image', 'inspect', image)
  check(!backend.Config.Entrypoint?.length, 'Expected the Python maintenance image without an entrypoint')
  const runner = backend.Id
  check(!pinned || runner === pinned.maintenance && node.Image === pinned.mysql, 'Prepared initialization images changed')
  guard()
  for (const volume of [profiles, evidence]) {
    docker(['volume', 'create', volume])
    docker(['run', '--rm', ...(pinned ? ['--pull=never'] : []), '--network', 'none', '-v', volume + ':/out', runner, 'chmod', '700', '/out'])
  }
  const maintain = (overrides, command, input) => {
    guard()
    const env = { ...parseEnv(template()), MYSQL_DATABASE: id, JWT_SECRET_KEY: app.JWT_SECRET_KEY, ...overrides }
    return docker(['run', '--rm', ...(pinned ? ['--pull=never'] : []), '--network', network, ...Object.keys(env).flatMap(k => ['-e', k]),
      ...(input ? ['-i', '--log-driver=none'] : ['-v', evidence + ':/evidence']),
      runner, ...command], input, env)
  }
  const secret = hex(24)
  guard()
  save('identity.txt', `${id} ${uuid} ${appHost} ${runner}\n`)
  sql(`CREATE USER ${account} IDENTIFIED BY '${secret}' ACCOUNT LOCK`)
  try {
    sql(`GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON ${id}.* TO ${account};
        GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON ${id}.* TO ${account};
        ALTER USER ${account} ACCOUNT UNLOCK`)
    const output = maintain({
      MYSQL_USER: 'migrator', MYSQL_PASSWORD: secret, PW_EXPECTED_ACCOUNT: 'migrator@' + host,
      PW_EXPECTED_HOST: 'mysql', PW_EXPECTED_PORT: '3306', PW_EXPECTED_DATABASE: id,
      PW_EXPECTED_SERVER_UUID: uuid, PW_WRITES_PAUSED: '1', PW_OPERATION_ID: id,
      ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE: '/evidence/energy.json'
    }, ['python', 'main.py', '--maintenance', 'schema'])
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
  guard()
  check(sql(`SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema='${id}'
    AND event_object_table='acq_plc_facts_history' AND definer='migrator@${host}'`) === '3', 'Unexpected triggers')
  // 锁定的触发器定义者仍需以下表级权限。
  const user = `'pwapp'@'${appHost}'`
  guard()
  sql(`GRANT SELECT,TRIGGER ON ${id}.acq_plc_facts_history TO ${account};
      GRANT SELECT ON ${id}.acq_consumption_activation TO ${account};
      GRANT SELECT ON ${id}.acq_consumption_streams TO ${account};
      GRANT INSERT ON ${id}.acq_consumption_events TO ${account};
      CREATE USER ${user} IDENTIFIED BY '${app.MYSQL_PASSWORD}';
      GRANT SELECT,INSERT,UPDATE,DELETE ON ${id}.* TO ${user}`)
  createAdmin(admin, save, (command, input) => maintain({
    MYSQL_USER: 'pwapp', MYSQL_PASSWORD: app.MYSQL_PASSWORD
  }, command, input))
  guard()
  if (!admin.password) console.log('Protect the site password file initial-admin.txt.')
  console.log('40 migrations completed. Admin created. Clear any initial password in the input file before app startup and change it at first login.')
}

if (!['prepare','init','init-dev'].includes(action) || !['js','ts'].includes(variant) || !dir ||
    dir.startsWith('--') || (action !== 'prepare' && process.argv.length !== 6)) {
  console.log('node init-db.mjs prepare ts|js SITE [--task ARCH-PW-NNN [--round NN]]\nnode init-db.mjs init ts|js SITE SERVER_UUID')
  if (action) process.exitCode = 2
} else {
  try {
    check(!/['\r\n$]/.test(site), 'Choose a plain site path')
    if (action === 'prepare') prepareSite(site, frontend, projectOptions('prod', process.argv.slice(5)).project)
    else init()
  } catch (error) {
    console.error(error.message)
    if (action !== 'prepare') console.error('Stop. Keep isolated. Check the migration account and evidence before recovery.')
    process.exitCode = 1
  }
}

