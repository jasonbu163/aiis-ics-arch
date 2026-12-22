"""ARCH-BE-026 隔离验收。仅复用已登记宿主，不启停服务、建库、迁移或重放写入。"""
import argparse
import concurrent.futures as futures
import http.client
import json
import re
import secrets
import subprocess
import sys
import time
import traceback
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

PORTS = (18026, 18108)
F = '/task-field-configs'
P = '/plans'
I = '/integration'
SCOPES = {'plan': 'plan_local', 'performance': 'performance_local', 'shared': 'shared_sync'}


def event(name, **details):
    print(json.dumps(dict(event=name, elapsed=round(time.monotonic() - started, 3), **details)), flush=True)


class FailedCheck(Exception):
    pass


def check(condition, message):
    if not condition:
        raise FailedCheck(message)


def sql(statement):
    result = subprocess.run(mysql, input="SET time_zone='+08:00';" + statement, text=True, capture_output=True, timeout=15)
    check(result.returncode == 0, 'fixture_sql_failed ' + str(re.findall(r'ERROR [0-9]+', result.stderr)))
    return result.stdout.strip()


def verify():
    data = json.loads((host / 'access.json').read_text())
    check(sql('SELECT DATABASE(),@@server_uuid') == db + '\t' + data['server_uuid'], 'database_identity')
    binding = subprocess.check_output(['docker', 'port', container, '3306/tcp'], text=True).strip()
    check(binding == '127.0.0.1:' + ('3327' if phase == 'dev' else '3328'), 'mysql_port')
    for port in PORTS:
        listeners = subprocess.check_output(['lsof', '-nP', '-iTCP:' + str(port), '-sTCP:LISTEN'], text=True).splitlines()[1:]
        check(len(listeners) == 1 and f'127.0.0.1:{port} ' in listeners[0], 'http_port')
        pid = listeners[0].split()[1]
        check(int(pid) == json.loads((host / 'pids.json').read_text())['py' if port == 18026 else 'cs'], 'pid')
        cwd = subprocess.check_output(['lsof', '-a', '-p', pid, '-d', 'cwd', '-Fn'], text=True).splitlines()[-1]
        check(cwd.startswith('n' + str(host.parent) + '/'), 'http_process')
    return data


class Client:
    def __init__(self, port):
        self.port = port
        self.tickets = {}
        self.count = 0
        for role in ('admin', 'supervisor', 'operator'):
            login = self.call('/auth/login', {'username': role, 'password': credentials[role]}, role=None)
            self.tickets[role] = login.get('accessToken') or login['access_token']

    def call(self, path, body=None, status=200, role='admin', method=None):
        method = method or ('GET' if body is None else 'PUT' if path == F else 'POST')
        headers = {'Content-Type': 'application/json'}
        if role:
            headers['Authorization'] = 'Bearer ' + self.tickets.get(role, role)
        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=15)
        try:
            encoded = body if isinstance(body, bytes) else json.dumps(body).encode() if body is not None else None
            conn.request(method, '/api/v1' + path, encoded, headers)
            response = conn.getresponse()
            raw = response.read()
        finally:
            conn.close()
        self.count += 1
        label = f'{self.port} {method} {path.split("?")[0]} {response.status}'
        check(response.status in (status if isinstance(status, tuple) else (status,)), label)
        if status == 405:
            return
        obj = json.loads(raw)
        if path.startswith('/auth/'):
            return obj['data']
        check(obj.pop('code') == response.status and abs(obj.pop('timestamp') - time.time() * 1000) < 60000, label)
        if response.status == 200:
            check(set(obj) == {'message', 'data'} and obj['message'] == 'success', label)
            return obj['data']
        check(set(obj) == {'message', 'data', 'errorCode', 'details'} and obj['data'] is None and
              obj['message'] == obj['errorCode'] and obj['message'].startswith('task.'), label)
        return obj

    def fields(self, module='plan'):
        return self.call(F + '?module=' + module)

    def revision(self):
        return self.fields()['configRevision']


def both(path, *args, **kwargs):
    first, second = [c.call(path, *args, **kwargs) for c in clients]
    check(first == second, 'mismatch ' + path)
    return first


def permissions(mode):
    for c, other in pairs:
        for role in (None, 'bad-token', other.tickets['admin']):
            for path in (P, F + '?module=plan', P + '/1', P + '/by-taskno/ABC'):
                c.call(path, status=401, role=role)
            c.call(P + '/upsert', {}, 401, role)
        for role in c.tickets:
            read = 403 if mode == 'denied' and role != 'admin' else 200
            for path in (P, F + '?module=plan', F + '?module=performance'):
                c.call(path, status=read, role=role)
            c.call(P + '/upsert', {'taskNo': 'bad id'}, 403 if role == 'operator' or read == 403 else 422, role)
            c.call(F, {'module': 'plan', 'configRevision': c.revision(), 'changes': []}, 200 if role == 'admin' else 403, role)
            c.call(P + '/upsert', {'priority': 11}, 422, role)
        c.call(P, b'{}', 405)
        for role in ('operator', 'supervisor'):
            rev = c.revision()
            identity = dict(scope='shared_sync', slotNo=1, name='missing')
            c.call(F + '/delete', dict(identity, configRevision=rev), 403, role)
            c.call(F + '/batch-delete', dict(fields=[identity], configRevision=rev), 403, role)
            c.call(F + '/local/batch-delete', dict(fields=[dict(identity, scope='plan_local')],
                                                  configRevision=rev, module='plan'), 403, role)
        for path in (I + P, I + F + '?module=plan'):
            c.call(path, role=None)
            c.call(path, role='bad-token')
        c.call(I + P + '/by-taskno/NONE', status=404, role=None)
        c.call(I + P + '/upsert', {}, 422, None)
        for path in (I + P + '/dispatch/claim', I + P + '/dispatch/report', P + '/x/actions/test'):
            err = c.call(path, b'{', 410, None)
            check(err['errorCode'] == 'task.endpoint_retired' and err['details'] == {'reason': 'retired_action'}, '410')
    event('permissions', mode=mode)


def negatives():
    for path in (F, F + '?module=Plan', P + '/abc', P + '/by-taskno/A?taskNo=A', P + '?page=0',
                 P + '?pageSize=101', P + '?sortOrder=ASC', P + '?productionStatus=NEW', P + '?createdFrom=2026-01-01',
                 P + '?createdTo=2026-10-01T02:03:04.0000000Z', P + '?targetKey=bad%20key',
                 P + '?createdFrom=2026-01-02T12:00Z&createdTo=2026-01-01T12:00Z&endInclusive=true'):
        both(path, status=422)
    both(P + '/upsert', b'{', 422, None)
    for body in (b'null', b'[]', {}, {'taskNo': 1}, {'taskNo': 'a', 'TaskNo': 'b'}, {'taskNo': 'ß'},
                 {'taskNo': 'a' * 51}, {'taskNo': 'a', 'producerId': ''}, {'taskNo': 'a', 'targetKey': 'a b'}):
        both(P + '/upsert', body, 422)
    for key, values in {'priority': [0, 11, 2.0, True, None], 'items': [[], {'badName': 1}, {'1bad': False}],
                        'fieldConfigVersion': [True, -1, 0, 1.0], 'remark': ['😀' * 501], 'backfillExisting': [1, True],
                        'productionStatus': [None, 'NEW']}.items():
        for value in values:
            both(P + '/upsert', {'taskNo': 'NEG-' + sample, key: value}, 422)
    rev = clients[0].revision()
    change = field('plan', 99, 'invalidField')
    for changes in ([change] * 201, [change] * 2, [dict(change, slotNo=0)], [dict(change, name='taskNo')],
                    [dict(change, labels={'en-US': 'x'})], [dict(change, type='integer')], [dict(change, syncEnabled=True)],
                    [dict(change, enabled=1)], [dict(change, planOrder=-1)], [dict(change, scope='shared_sync')]):
        both(F, dict(module='plan', configRevision=rev, changes=changes), 422)
    for path, body in (('/delete', identity(change)), ('/batch-delete', {'fields': [identity(change)]}),
                       ('/local/batch-delete', {'module': 'plan', 'fields': []})):
        both(F + path, dict(body, configRevision=rev), 404 if path == '/delete' else 422)
    both(P + '?createdFrom=2026-01-02T12:00Z&createdTo=2026-01-01T12:00Z')
    both(I + P + '?endInclusive=invalid', role=None)
    for path in (P + '/0', P + '/by-taskno/MISSING', I + P + '/by-task/MISSING'):
        both(path, status=404, role=None if path.startswith(I) else 'admin')
    event('negative_contracts')


def field(module, n, name, kind='string', **options):
    value = dict(scope=SCOPES[module], slotNo=n, name=name, type=kind, enabled=True, isNullable=True,
                 labels={'zh-CN': '测试' + name, 'en-US': name})
    if module != 'performance':
        value.update(planEditable=True, planVisible=True)
    if module != 'plan':
        value.update(performanceOwner='automated', performanceVisible=True)
    if module == 'shared':
        value.update(syncEnabled=True)
    return value | options


def identity(change):
    return {k: change[k] for k in ('scope', 'slotNo', 'name')}


def publish(c, module, changes):
    result = c.call(F, dict(module=module, configRevision=c.revision(), changes=changes))
    for name in ('plan', 'performance'):
        config = both(F + '?module=' + name)
        check(config['configRevision'] == result['configRevision'] and config['configVersion'] == result['configVersion'], 'snapshot')
        visible = both(I + F + '?module=' + name, role=None)
        check(visible['fields'] == [f for f in config['fields'] if f['enabled']], 'enabled_only')
    return result


def definitions():
    for index, (c, other) in enumerate(pairs):
        for module in SCOPES:
            n = 81 + index * 4
            changes = [field(module, i, 'tmp' + str(i) + module) for i in range(n, n + 3)]
            prev = c.revision()
            result = publish(c, module, changes)
            check(publish(c, module, changes) == result, 'no_change')
            both(F, dict(module=module, configRevision=prev, changes=[]), 409)
            labels = {'zh-CN': '修改', 'en-US': 'Changed'}
            display = publish(c, module, [dict(identity(changes[0]), labels=labels)])
            check(result['configVersion'] == display['configVersion'] and result['configRevision'] != display['configRevision'], 'display')
            both(F, dict(module=module, configRevision=c.revision(), changes=[dict(changes[0], name='changed')]), 422)
            ids = list(map(identity, changes))
            c.call(F + '/delete', dict(ids[0], configRevision=c.revision()))
            check(c.fields() == other.fields(), 'single_delete')
            args = {} if module == 'shared' else {'module': module}
            path = F + ('/batch-delete' if not args else '/local/batch-delete')
            revision = c.revision()
            for invalid, code in (([ids[1], ids[0]], 404), ([ids[1]] * 2, 422)):
                both(path, dict(args, configRevision=revision, fields=invalid), code)
                check(c.revision() == revision, 'atomic_batch')
            result = c.call(path, dict(args, configRevision=revision, fields=ids[1:]))
            check(result['deleted'] == ids[1:], 'batch_order')
            check(c.fields('performance') == other.fields('performance') and c.fields() == other.fields(), 'batch_delete')
    publish(clients[0], 'shared', [field('shared', 71, 'mass', 'number'), field('shared', 72, 'locked', planEditable=False)])
    publish(clients[1], 'plan', [field('plan', 71, 'ok', 'boolean'), field('plan', 72, 'txt'), field('plan', 73, 'off', enabled=False)])
    both(F, dict(module='plan', configRevision=clients[0].revision(), changes=[field('plan', 74, 'mass')]), 422)
    event('field_roundtrip')


def by_number(row):
    number = row['taskNo']
    for path in (P + '/' + row['id'], P + '/by-taskno/' + number.lower()):
        check(both(path) == row, 'detail')
    for prefix in ('/by-taskno/', '/by-task/'):
        check(both(I + P + prefix + number + '?taskNo=ignored', role=None) == row, 'integration_detail')
    page = both(P + '?taskNo=' + number)
    check(page == dict(items=[row], total=1, page=1, pageSize=20, totalPages=1), 'page')
    stamp = quote(row['createdAt'], safe='')
    utc = datetime.fromisoformat(row['createdAt']).astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')
    check(both(P + '?taskNo=' + number + '&createdFrom=' + utc) == page, 'utc_bound')
    same = '?taskNo=' + number + '&createdFrom=' + stamp + '&createdTo=' + stamp
    check(both(P + same)['total'] == 0 and both(P + same + '&endInclusive=true') == page, 'inclusive')
    check(both(I + P + same + '&endInclusive=true', role=None)['total'] == 0, 'half_open')
    check(both(P + '?page=2&taskNo=' + number)['items'] == [], 'empty_page')


def readback():
    both(I + P + '?page=18446744073709551616&pageSize=1', role=None)
    both(I + P + '?page=922337203685477581', role=None)
    both(I + P + '?page=922337203685477582', status=503, role=None)
    both(I + P + '?page=9999999999999999999', status=503, role=None)
    result = both(P + '?pageSize=2&targetKey=L1&sortOrder=asc')
    check(result['pageSize'] == 2 and result['page'] == 1 and len(result['items']) == 2, 'page')
    for row in result['items']:
        by_number(row)
    event('readback', page_size=2, total=result['total'])


def plans():
    for name, bad in (('ok', 1), ('off', 'x'), ('mass', True), ('mass', 1e-13), ('mass', 1e10), ('txt', '😀' * 256)):
        both(P + '/upsert', dict(taskNo=sample, items={name: bad}), 422)
    both(P + '/upsert', dict(taskNo=sample, items={'locked': 'x'}), 403)
    version = clients[0].fields()['configVersion']
    for index, (c, _) in enumerate(pairs):
        for integration in (False, True):
            number = f'BE026-{sample}-{index}-{int(integration)}'
            path = (I if integration else '') + P + '/upsert'
            role = None if integration else 'supervisor'
            body = dict(taskNo=' ' + number.lower() + ' ', producerId='line', fieldConfigVersion=1,
                        remark='备注', items=dict(mass=0, ok=True, txt='😀' * 255))
            if integration:
                body['items']['locked'] = 'provided'
            raw = json.dumps(body).replace('"mass": 0', '"mass": 9999999999.999994999999').encode()
            result = c.call(path, raw, role=role)
            row = result['plan']
            check(result['outcome'] == 'created' and result['configVersion'] == version and row['taskNo'] == number and
                  row['priority'] == 5 and row['productionStatus'] == 'new' and row['targetKey'] is None and
                  row['createdAt'].endswith('+08:00') and row['createdAt'] == row['updatedAt'] and
                  row['items']['mass'] == 9999999999.99999 and row['items']['ok'] is True, 'create')
            by_number(row)
            update = dict(taskNo=number, targetKey='L1', priority=10, productionStatus='error',
                          items=dict(mass=-0.000005, txt=None), remark=None)
            result = c.call(path, update, role=role)
            changed = result['plan']
            check(result['outcome'] == 'updated' and
                  datetime.fromisoformat(changed['updatedAt']) > datetime.fromisoformat(row['updatedAt']) and
                  changed['items']['mass'] == -0.00001 and changed['items']['txt'] is None and changed['items']['ok'] is True and
                  changed['remark'] is None and changed['targetKey'] == 'L1', 'patch')
            by_number(changed)
            for patch in ({}, {'targetKey': None, 'items': {}}, {'items': None, 'fieldConfigVersion': None}):
                check(c.call(path, dict(taskNo=number, **patch), role=role) == dict(result, outcome='unchanged'), 'unchanged')
            both(path, dict(taskNo=number, targetKey='L2'), 409, role)
            both(path, dict(taskNo=number, backfillExisting=True), 422, role)
            check(sql(f"""SELECT field_config_version,dispatch_status,JSON_UNQUOTE(JSON_EXTRACT(sync_values,'$."71"')),
                (SELECT COUNT(*) FROM task_field_config_uses WHERE subject_key='{number}') FROM plan_main WHERE task_no='{number}'""")
                  == f'{version}\tnot_required\t-0.00001\t1', 'persisted')
        number = f'PERF-{sample}-{index}'
        sql(f"""INSERT INTO performance_main(task_no,target_key,field_config_version,production_status,sync_values)
            VALUES ('{number}','SOURCE',{version},'running',JSON_OBJECT('71','2.5','72','original'));
            INSERT INTO task_field_config_uses VALUES ({version},'performance','{number}')""")
        before = sql(f"SELECT * FROM performance_main WHERE task_no='{number}'")
        both(I + P + '/upsert', dict(taskNo=number, targetKey='OTHER'), 409, None)
        data = c.call(I + P + '/upsert', dict(taskNo=number, backfillExisting=True, items={'locked': 'override'}), role=None)
        row = data['plan']
        check(row['targetKey'] is None and row['productionStatus'] == 'running' and row['items']['mass'] == 2.5 and
              row['items']['locked'] == 'override' and before == sql(f"SELECT * FROM performance_main WHERE task_no='{number}'"), 'backfill')
        by_number(row)
    asc = both(P + '?sortOrder=asc&targetKey=L1&productionStatus=error')['items']
    desc = both(I + P + '?targetKey=L1&productionStatus=error', role=None)['items']
    check(len(asc) >= 4 and asc == desc[::-1], 'sort')
    page = both(P + '?targetKey=L1&productionStatus=error&pageSize=2&page=2')
    check(page['items'] == desc[2:4] and page['totalPages'] == (len(desc)+1)//2, 'pagination')
    both(F + '/delete', dict(scope='shared_sync', slotNo=71, name='mass', configRevision=clients[0].revision()), 409)
    check(sql('SELECT COUNT(*) FROM plan_dispatch_attempts') == '0', 'dispatch')
    check(sql('SELECT COUNT(*) FROM task_field_config_versions v WHERE v.definition_count <> '
              '(SELECT COUNT(*) FROM task_field_definitions d WHERE d.config_version=v.config_version)') == '0', 'version_counts')
    event('plan_roundtrip', version=version)


def contention():
    py, cs = clients
    revision = py.revision()
    change = field('plan', 77, 'raceSlot')
    observed = []
    # 先用夹具锁住单例，再同时放入两个 HTTP 写者。以实际数据锁等待验证两方已抵达。
    def race(lock, requests, waiters):
        with futures.ThreadPoolExecutor(max_workers=3) as pool:
            hold = pool.submit(sql, 'START TRANSACTION; ' + lock + ' FOR UPDATE; SELECT SLEEP(2); ROLLBACK;')
            time.sleep(.35)
            results = [pool.submit(client.call, *args) for client, args in requests]
            time.sleep(.5)
            waits = int(sql(f"""SELECT COUNT(DISTINCT w.REQUESTING_THREAD_ID) FROM performance_schema.data_lock_waits w
                JOIN performance_schema.data_locks l ON l.ENGINE_LOCK_ID=w.REQUESTING_ENGINE_LOCK_ID
                WHERE l.OBJECT_SCHEMA='{db}'"""))
            hold.result()
            check(waits >= waiters, 'lock_wait')
            observed.append(waits)
            return [result.result() for result in results]

    lock = "SELECT id FROM task_field_config_state WHERE id=1"
    responses = race(lock, [(c, (F, dict(module='plan', configRevision=revision,
                     changes=[dict(change, planOrder=i)]), (200, 409))) for i, c in enumerate(clients)], 2)
    check(sum('fields' in r for r in responses) == 1 and int(py.revision()) == int(revision) + 1, 'single_publish')
    number = 'RACE-' + sample
    responses = race(lock, [(py, (F + '/delete', dict(identity(change), configRevision=py.revision()), (200, 409))),
                      (cs, (P + '/upsert', dict(taskNo=number, items={'raceSlot': 'first'}), (200, 422)))], 2)
    check((responses[0].get('outcome'), responses[1].get('outcome')) in (('deleted', None), (None, 'created')), 'first_use')
    number = 'SAME-' + sample
    results = race(lock, [(c, (I + P + '/upsert', dict(taskNo=number), 200, None)) for c in clients], 2)
    check(sorted(x['outcome'] for x in results) == ['created', 'unchanged'] and results[0]['plan'] == results[1]['plan'], 'same_number')
    version = results[0]['configVersion']
    publish(cs, 'plan', [field('plan', 78, 'secondVersion')])
    check(cs.call(P + '/upsert', dict(taskNo=number))['outcome'] == 'unchanged', 'new_proof')
    check(sql(f"""SELECT field_config_version,(SELECT COUNT(*) FROM task_field_config_uses WHERE subject_key='{number}')
         FROM plan_main WHERE task_no='{number}'""") == f'{version}\t2', 'version_retained')
    number = 'LOCK-' + sample
    sql(f"""INSERT INTO performance_main(task_no,field_config_version,production_status) VALUES ('{number}',{version},'completed');
         INSERT INTO task_field_config_uses VALUES ({version},'performance','{number}')""")
    result, = race(f"SELECT id FROM performance_main WHERE task_no='{number}'",
                   [(cs, (P + '/upsert', dict(taskNo=number)))], 1)
    check(result['plan']['productionStatus'] == 'completed', 'performance_lock')
    event('contention', observed_waiters=observed)


def history():
    py, cs = clients
    field_a = field('shared', 88, 'historyA')
    version = publish(cs, 'shared', [field_a])['configVersion']
    latest = publish(py, 'shared', [field('shared', 89, 'historyB')])['configVersion']
    revision = cs.revision()
    args = dict(identity(field_a), configRevision=revision)
    def blocked(reason, prepare, restore):
        sql(prepare)
        try:
            err = both(F + '/delete', args, 409)
            check(err['details']['reason'] == reason and py.revision() == revision, 'history_guard')
        finally:
            sql(restore)
    bad = 'historical_configuration_unverifiable'
    blocked(bad, f"DELETE FROM task_field_config_versions WHERE config_version={version}",
            f"INSERT INTO task_field_config_versions SELECT {version},COUNT(*) FROM task_field_definitions WHERE config_version={version}")
    blocked(bad, f"UPDATE task_field_config_versions SET definition_count=definition_count+1 WHERE config_version={version}",
            f"UPDATE task_field_config_versions SET definition_count=definition_count-1 WHERE config_version={version}")
    where = f"WHERE config_version={version} AND name='historyA'"
    blocked('historical_field_identity_unverifiable', "UPDATE task_field_definitions SET unit='kg' " + where,
            'UPDATE task_field_definitions SET unit=NULL ' + where)
    key = 'OLD-' + sample
    blocked('historical_usage_unverifiable', f"""INSERT INTO plan_main(task_no,field_config_version,production_status,
            dispatch_status,sync_values) VALUES ('{key}',1,'new','not_required',JSON_OBJECT('88','old'))""",
            f"DELETE FROM plan_main WHERE task_no='{key}'")
    dispatch = sql('SELECT UUID()')
    check(re.fullmatch('[0-9a-f-]{36}', dispatch), 'uuid')
    blocked('historical_usage_unverifiable', f"""INSERT INTO plan_dispatch_attempts
            (dispatch_id,claim_request_id,task_no,target_key,attempt_no,field_config_version,producer_id,parameters,attempt_status)
            VALUES ('{dispatch}',UUID(),'{key}','A',1,{latest},'B',JSON_OBJECT(),'claimed')""",
            f"DELETE FROM plan_dispatch_attempts WHERE dispatch_id='{dispatch}'")
    both(F + '/batch-delete', dict(fields=[identity(field_a), dict(scope='shared_sync', slotNo=71, name='mass')],
                                     configRevision=revision), 409)
    check(cs.revision() == revision, 'partial_batch')
    cs.call(F + '/delete', args)
    event('history', version=version)


def sessions():
    check(sql("SELECT role FROM users WHERE username='supervisor'") == 'supervisor', 'role')
    sql("UPDATE users SET role='operator' WHERE username='supervisor'")
    try:
        for c in clients:
            c.call(P + '/upsert', dict(taskNo='invalid number'), 403, 'supervisor')
    finally:
        sql("UPDATE users SET role='supervisor' WHERE username='supervisor'")
    for c in clients:
        c.call('/auth/logout', {}, role='operator')
        c.call(P, status=401, role='operator')
    event('revocation_downgrade')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--isolation', required=True, choices=['dev', 'qa'])
    parser.add_argument('--case', choices=['actions', 'legacy', 'denied', 'negative', 'fields', 'plans',
                         'contention', 'history', 'sessions', 'expiry', 'readback'], required=True)
    if len(sys.argv) == 1:
        parser.print_help()
        return
    args = parser.parse_args()
    global phase, host, db, container, mysql, sample, credentials, clients, pairs
    phase = args.isolation
    host = Path.cwd() / '.local' / 'ARCH-BE-026' / phase / 'host'
    check(host.resolve() == host, 'host_root')
    db = 'be026_' + phase
    container = 'be026-' + phase
    mysql = ['docker', 'exec', '-i', container, 'mysql', '--defaults-extra-file=/tmp/fixture.cnf', '-N', '-B', db]
    sample = secrets.token_hex(4).upper()
    event('start', case=args.case, target=db, sample=sample)
    credentials = verify()
    clients = [Client(port) for port in PORTS]
    pairs = [clients, clients[::-1]]
    if args.case in ('actions', 'legacy', 'denied'):
        permissions(args.case)
    elif args.case == 'expiry':
        both(P)
        event('await_expiry')
        time.sleep(902)
        verify()
        for c in clients:
            c.call(P, status=401)
            Client(c.port).call(P)
    else:
        {'negative': negatives, 'fields': definitions, 'plans': plans, 'contention': contention,
         'history': history, 'sessions': sessions, 'readback': readback}[args.case]()
    event('complete', case=args.case, requests=[c.count for c in clients])


if __name__ == '__main__':
    started = time.monotonic()
    try:
        main()
    except Exception as exc:
        event('failed', error=type(exc).__name__, lines=[frame.lineno for frame in traceback.extract_tb(exc.__traceback__)],
              reason=str(exc) if isinstance(exc, FailedCheck) else 'check_failed')
        sys.exit(1)
