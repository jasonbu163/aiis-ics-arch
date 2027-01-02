"""仅使用合成载荷、临时声明副本和内存 API 的 AW 验收演练。"""
from copy import deepcopy
import io
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import build
import packages as p
import release as r

ROOT = Path(__file__).resolve().parents[3]
TMP = ROOT / '.local/ARCH-REL-007/dev'
A, T, O = 'a'*40, 'b'*40, 'c'*40
TAG = 'v1.2.0'
REPO = dict(full_name=r.REPO, default_branch='main')
EVENT = dict(repository=REPO, created=True, forced=False, deleted=False,
             before='0'*40, after=A, ref='refs/tags/' + TAG)
AUTH = dict(commit=A, tools=T, object=O, previous='1.1.0', tag=TAG)
GIT = {'git/commits/'+A: dict(sha=A),
       'git/ref/tags/'+TAG: dict(object=dict(type='tag', sha=O)),
       'git/tags/'+O: dict(tag=TAG, object=dict(type='commit', sha=A)),
       'git/ref/heads/release/1.x.x': dict(object=dict(type='commit', sha=A))}
WIN = 'DAA-windows-x64'


def formal(event=EVENT, approval=AUTH, git=GIT):
    return r.source(event, 'push', EVENT['ref'], A, '123', T, approval, git.__getitem__)


def native(key):
    app, platform = p.TARGETS[key]
    _, _, product, identifier = p.APPS[app]
    meta = dict(declared='0.1.0', version='1.2.0', identifier=identifier, product=product,
                tools=dict(cargo='cargo 1.89.0 (abc)', rustc='rustc 1.89.0 (abc)', tauri=p.TAURI_CLI[app],
                           node='v22.19.0', pnpm='11.11.0'))
    if platform == 'windows-x64':
        return dict(meta, arch='AMD64', webview=True, signature='NotSigned')
    if platform == 'macos-arm64':
        return dict(meta, arch='arm64', signature='adhoc')
    return dict(meta, product=product.lower().replace(' ', '-'), arch='amd64', elf='x86-64',
                webkit=True, glibc='GLIBC_2.35', signature='unsigned')


def bundle(key, n=1, batch=None):
    batch = batch or formal()
    data = (key + str(n)).encode()
    return {p.filename(batch, key): data, 'receipt.json': p.encode(p.receipt(batch, key, n, data, native(key)))}


class Server:
    def __init__(self):
        self.info, self.archives, self.rows, self.calls = [], {}, {}, []

    def add(self, name, contents):
        aid = len(self.info) + 1
        archive = io.BytesIO()
        with zipfile.ZipFile(archive, 'w') as z:
            for file, data in contents.items():
                z.writestr(file, data)
        data = archive.getvalue()
        self.archives[f'actions/artifacts/{aid}/zip'] = data
        self.info.append(dict(id=aid, name=name, expired=False, workflow_run=dict(id=123), digest='sha256:'+p.sha(data)))

    def attempt(self, failures=None, keys=p.TARGETS):
        n = len(self.rows)+1
        jobs = self.rows[f'actions/runs/123/attempts/{n}/jobs'] = []
        for k in keys:
            reason = (failures or {}).get(k)
            state = 'cancelled' if reason == 'cancelled' else 'failure' if reason else 'success'
            jobs.append(dict(name='package-'+k, run_attempt=n, run_id=123, status='completed', conclusion=state,
                             steps=[dict(name=reason, conclusion=state)]))
            if not reason or reason == 'upload':
                self.add(f'aw-{k}-{n}', bundle(k, n))

    def get(self, path):
        path = path.split('?')[0]
        if path.endswith('/artifacts'):
            return dict(artifacts=self.info)
        if path in self.rows:
            return dict(jobs=self.rows[path])
        return self.archives[path]

    def post(self, path, data, asset=False):
        self.calls.append(path)
        if asset:
            return dict(state='uploaded', name=path.split('=')[1], size=len(data), digest='sha256:'+p.sha(data))
        body = json.loads(data)
        p.check(body['draft'] is True and path == 'releases', 'only create draft')
        self.body = body['body']
        return dict(id=1, draft=True, tag_name=TAG, assets=[])

    def collect(self, n=1, writing=False):
        with patch.object(r, 'request', self.get):
            return r.reconcile(formal(), n, writing)


class Offline(unittest.TestCase):
    def test_matrix(self):
        import yaml
        manual, template = [yaml.safe_load((ROOT / f).read_bytes()) for f in
                            ('.github/workflows/aw-packaging.yml', '.github/templates/aw-packaging.yml.in')]
        self.assertEqual(list(manual['on']), ['workflow_dispatch'])
        self.assertEqual(list(template['on']), ['push'])
        self.assertNotIn('write', str(manual))
        self.assertEqual([k for k, job in template['jobs'].items()
                          if job.get('permissions', {}).get('contents') == 'write'], ['draft'])
        self.assertIn('!cancelled()', template['jobs']['draft']['if'])
        self.assertIn('github.run_attempt', template['jobs']['draft']['if'])
        for doc in (manual, template):
            jobs = doc['jobs']
            self.assertFalse(jobs['build']['strategy']['fail-fast'])
            self.assertIn('always()', jobs['collect']['if'])
            self.assertIn('!cancelled()', jobs['collect']['if'])
            self.assertIn('github.run_attempt', str(jobs['build']))
            self.assertNotIn('platform-world', str(doc))
            for job in jobs.values():
                for step in job['steps']:
                    if 'uses' in step:
                        self.assertRegex(step['uses'], r'^[\w/-]+@[a-f0-9]{40}$')
                        if 'checkout@' in step['uses']:
                            self.assertFalse(step['with']['persist-credentials'])
        self.assertEqual(template['jobs']['draft']['permissions']['contents'], 'write')
        self.assertIn('TRUSTED_COMMIT', str(template['jobs']['draft']))
        self.assertEqual(len(set(p.TARGETS)), 9)
        for app in ['all', *p.APPS]:
            for platform in ['all', *p.PLATFORMS]:
                self.assertEqual(len(p.select(app, platform)), 3**[app, platform].count('all'))
        for args in [('DS', 'all'), ('all', 'arm')]:
            self.assertRaises(ValueError, p.select, *args)

    def test_source(self):
        self.assertEqual(formal()['commit'], A)
        for changes in [dict(created=False), dict(deleted=True), dict(forced=True), dict(before=A),
                        dict(repository=dict(REPO, full_name='fork')), dict(after=T), dict(ref='refs/heads/main')]:
            self.assertRaises(ValueError, formal, dict(EVENT, **changes))
        for changes in [dict(previous='1.2.0'), dict(object=T), dict(tools=A)]:
            self.assertRaises(ValueError, formal, EVENT, dict(AUTH, **changes))
        for path in list(GIT)[1:]:
            git = deepcopy(GIT)
            git[path]['object']['sha'] = T
            self.assertRaises(ValueError, formal, EVENT, AUTH, git)
        git = deepcopy(GIT)
        git['git/ref/tags/'+TAG]['object']['type'] = 'commit'
        self.assertRaises(ValueError, formal, EVENT, AUTH, git)
        for ref in (TAG, A):
            inputs = dict(app='DAA', platform='all', source=ref)
            event = dict(repository=REPO, inputs=inputs)
            auth = dict(AUTH, workflow=T, source=ref)
            args = (T, '123', T, auth, GIT.__getitem__)
            b = r.source(event, 'workflow_dispatch', 'refs/heads/main', *args)
            self.assertIn('TEST-', p.filename(b, WIN))
            self.assertRaises(ValueError, r.source, event, 'workflow_dispatch', 'refs/heads/dev', *args)
            self.assertRaises(ValueError, r.source, event, 'pull_request', 'refs/heads/main', *args)
            inputs['source'] = 'main'
            self.assertRaises(ValueError, r.source, event, 'workflow_dispatch', 'refs/heads/main', *args)

    def test_prepare(self):
        TMP.mkdir(exist_ok=True, parents=True)
        for app, (directory, binary, _, _) in p.APPS.items():
            with tempfile.TemporaryDirectory(dir=TMP) as d:
                root = Path(d)
                (root / 'src-tauri').mkdir()
                for file in ('package.json', 'pnpm-lock.yaml', 'src-tauri/tauri.conf.json',
                             'src-tauri/Cargo.lock', 'src-tauri/Cargo.toml'):
                    shutil.copyfile(ROOT / 'automation-world' / directory / file, root/file)
                lock = root/'pnpm-lock.yaml'
                original_lock = lock.read_bytes()
                lock.write_bytes(original_lock.replace(p.TAURI_CLI[app].encode(), b'2.99.99'))
                self.assertRaises(ValueError, build.prepare, root, app, '')
                lock.write_bytes(original_lock)
                old, snap = build.prepare(root, app, '')
                self.assertEqual(old, '0.1.0')
                original = (root/'src-tauri/Cargo.lock').read_bytes()
                _, snap = build.prepare(root, app, TAG)
                build.frozen(snap)
                self.assertEqual((root/'src-tauri/Cargo.lock').read_bytes(),
                                 original.replace(f'name = "{binary}"\nversion = "{old}"'.encode(),
                                                  f'name = "{binary}"\nversion = "1.2.0"'.encode()))
                self.assertRaises(ValueError, build.prepare, root, app, 'v1.1.0')
                for name in ('pnpm-lock.yaml', 'src-tauri/Cargo.lock'):
                    path = root/name
                    content = path.read_bytes()
                    path.write_bytes(content+b'changed')
                    self.assertRaises(ValueError, build.frozen, snap)
                    path.write_bytes(content)
                for name in ('.env', 'points.xlsx', 'history.db', 'extra.txt'):
                    (root/name).touch()
                    self.assertRaises(ValueError, build.inventory, root, [])
                    (root/name).unlink()
        for platform, (_, target, fmt, _) in p.PLATFORMS.items():
            cmd = build.command(platform)
            self.assertTrue(target in cmd and fmt in cmd and cmd[-1] == '--locked')
            self.assertEqual('--config' in cmd, fmt == 'nsis')

    def test_native(self):
        for k in p.TARGETS:
            for changes in [dict(arch='wrong'), dict(version='0.1.0'), dict(identifier='wrong'), dict(product='wrong')]:
                self.assertRaises(ValueError, p.inspect, formal(), k, dict(native(k), **changes))
        for key, changes in [(WIN, dict(webview=False)), ('FFS-linux-x64', dict(webkit=False)),
                             ('SMA-linux-x64', dict(glibc='')), ('DAA-linux-x64', dict(elf='arm64'))]:
            self.assertRaises(ValueError, p.inspect, formal(), key, dict(native(key), **changes))
        for data in (b'password=testvalue', b'API_TOKEN=sample1234', b'DB_PASSWORD=sample1234',
                     b'clientSecret=sample1234', b'-----BEGIN PRIVATE KEY-----', b'SQLite format 3\0'):
            self.assertRaises(ValueError, p.scan, data)
        p.scan(b'_placeToken=function(')
        self.assertEqual(p.filename(formal(), WIN), 'AIIS-DAA-1.2.0-windows-x64.exe')

    def test_credentials_and_cli(self):
        for field in ('DB_PASSWORD', 'clientSecret', 'API_TOKEN', 'api_key'):
            for mark in ('_', '!', '@', '#', '.', '$', ':', '+', '%'):
                for quote in ('"', "'", ''):
                    data = (field + '=' + quote + 'QA' + mark + 'Only_123456' + quote).encode()
                    self.assertRaises(ValueError, p.receipt, formal(), WIN, 1, data, native(WIN))
        p.receipt(formal(), WIN, 1, b'_placeToken=function(', native(WIN))
        for key in p.TARGETS:
            meta = native(key)
            meta['tools']['tauri'] = '2.99.99'
            self.assertRaises(ValueError, p.receipt, formal(), key, 1, b'payload', meta)
            archive = bundle(key)
            record = json.loads(archive['receipt.json'])
            record['native'] = meta
            archive['receipt.json'] = p.encode(record)
            self.assertRaises(ValueError, p.collect, formal(), [{key: ('success', 'success')}],
                              {'aw-'+key+'-1': ('url', archive)})

    def test_unconfirmed_jobs(self):
        for status, result in [('in_progress', None), ('completed', 'unknown'), ('completed', None),
                               ('queued', 'failure'), (None, 'failure'), ('completed', 'skipped')]:
            s = Server()
            s.attempt({WIN: 'compile'})
            m, files, reports = s.collect()
            self.assertEqual(len(files), 8)
            s.add('summary-1', reports)
            job = next(j for j in next(iter(s.rows.values())) if j['name'] == 'package-'+WIN)
            job.update(status=status, conclusion=result, steps=[])
            self.assertRaises(ValueError, s.collect)
            with patch.dict(r.ENV, MANIFEST=p.sha(reports['manifest.json'])):
                with self.assertRaises(ValueError):
                    checked = s.collect(writing=True)
                    r.draft(formal(), 1, *checked, [], s.post)
            self.assertFalse(s.calls)
            self.assertEqual(len([a for a in s.info if a['name'].startswith('aw-')]), 8)

    def test_delivery(self):
        for cause in (None, 'compile', 'inspect', 'upload', 'cancelled'):
            s = Server()
            s.attempt({WIN: cause})
            m, files, reports = s.collect()
            count = 8 if cause else 9
            self.assertEqual((m['succeeded'], m['failed']), (count, 9-count))
            self.assertEqual(m['results'][WIN]['state'], 'cancelled' if cause == 'cancelled' else 'failed' if cause else 'success')
            for name, data in files.items():
                self.assertIn(f'{p.sha(data)}  {name}\n'.encode(), reports['SHA256SUMS.txt'])
            s.add('summary-1', reports)
            with patch.dict(r.ENV, MANIFEST=p.sha(reports['manifest.json'])):
                checked = s.collect(writing=True)
            r.draft(formal(), 1, *checked, [], s.post)
            self.assertEqual(len(s.calls), count+3)
            self.assertIn(WIN, s.body)
            self.assertEqual(len(set(s.calls)), len(s.calls))

    def test_stops(self):
        s = Server()
        s.attempt(dict.fromkeys(p.TARGETS, 'compile'))
        self.assertRaises(ValueError, r.draft, formal(), 1, *s.collect(), [], s.post)
        self.assertFalse(s.calls)
        s = Server()
        s.attempt({WIN: 'Trusted source'})
        self.assertRaises(ValueError, s.collect)
        self.assertEqual(len(s.info), 8)
        s = Server()
        s.attempt()
        s.info.pop()
        m, files, reports = s.collect()
        self.assertEqual(m['failed'], 1)
        self.assertRaises(ValueError, r.draft, formal(), 1, m, files, reports, [], s.post)
        self.assertRaises(ValueError, s.collect, 1, True)
        self.assertEqual(len(s.info), 8)
        self.assertFalse(s.calls)

    def test_workflow_outputs(self):
        TMP.mkdir(exist_ok=True, parents=True)
        s = Server()
        s.attempt({WIN: 'inspect'})
        with tempfile.TemporaryDirectory(dir=TMP) as folder, patch.object(r, 'verify', formal), patch.object(r, 'request', s.get):
            out = Path(folder)/'outputs'
            with patch.dict(r.ENV, GITHUB_RUN_ATTEMPT='1', GITHUB_OUTPUT=str(out)):
                r.main('gate')
                values = {k: json.loads(v) for k, v in (line.split('=', 1) for line in out.read_text().splitlines())}
                self.assertEqual(values['batch'], formal())
                self.assertEqual([row['key'] for row in values['matrix']['include']], list(p.TARGETS))
            with patch.dict(r.ENV, GITHUB_RUN_ATTEMPT='2', KEY=WIN):
                r.main('retry')
                with patch.dict(r.ENV, KEY='FFS-linux-x64'):
                    self.assertRaises(ValueError, r.main, 'retry')
        manifest, files, reports = s.collect()
        self.assertEqual(manifest['results'][WIN]['history'][0]['reason'], 'inspect')
        s.add('summary-1', dict(reports, **{'SHA256SUMS.txt': b'tampered'}))
        with patch.dict(r.ENV, MANIFEST=p.sha(reports['manifest.json'])):
            self.assertRaises(ValueError, s.collect, 1, True)
        self.assertEqual(len(files), 8)
        self.assertFalse(s.calls)

    def test_retry(self):
        s = Server()
        s.attempt({WIN: 'upload'})
        before, first, reports = s.collect()
        s.add('summary-1', reports)
        s.attempt(keys=[WIN])
        m, files, reports = s.collect(2)
        self.assertEqual(len(files), 9)
        self.assertEqual(m['results'][WIN]['record']['attempt'], 2)
        for k, row in before['results'].items():
            if k != WIN:
                self.assertEqual(row, m['results'][k])
        self.assertRaises(ValueError, r.draft, formal(), 2, m, files, reports, [], s.post)
        s.attempt(keys=[WIN])
        self.assertRaises(ValueError, s.collect, 3)

    def test_conflicts(self):
        for changes in [dict(commit=T), dict(run='124'), dict(mode='workflow_dispatch'), dict(tag='v2.0.0')]:
            data = bundle(WIN)
            rec = json.loads(data['receipt.json'])
            rec['batch'].update(changes)
            data['receipt.json'] = p.encode(rec)
            self.assertRaises(ValueError, p.collect, formal(), [{WIN: ('success','')}], {'aw-'+WIN+'-1': ('url', data)})
        s = Server()
        s.attempt()
        s.info.append(s.info[0])
        self.assertRaises(ValueError, s.collect)
        s.info.pop()
        s.info[0]['digest'] = 'sha256:'+'0'*64
        self.assertRaises(ValueError, s.collect)
        for changes in [{'unknown': b'bytes'}, {p.filename(formal(), WIN): b'wrong'}]:
            self.assertRaises(ValueError, p.collect, formal(), [{WIN: ('success','')}],
                              {'aw-'+WIN+'-1': ('url', {**bundle(WIN), **changes})})

    def test_no_rewrite(self):
        s = Server()
        s.attempt()
        args = (formal(), 1, *s.collect())
        for status in (True, False):
            self.assertRaises(ValueError, r.draft, *args, [dict(tag_name=TAG, draft=status)], s.post)
        self.assertFalse(s.calls)
        _, _, manifest, files, reports = args
        self.assertRaises(ValueError, r.draft, formal(), 1, manifest, files, dict(reports, extra=b''), [], s.post)
        self.assertRaises(ValueError, r.draft, formal(), 1, manifest, dict.fromkeys(files, b'wrong'), reports, [], s.post)
        self.assertFalse(s.calls)
        for limit in (1, 3):
            calls = []
            def interrupted(*args):
                calls.append(args[0])
                if len(calls) == limit:
                    raise TimeoutError()
                return s.post(*args)
            self.assertRaises(TimeoutError, r.draft, *args, [], interrupted)
            self.assertEqual(len(calls), limit)


if __name__ == '__main__':
    if len(sys.argv) == 1:
        print('usage: test_offline.py test')
    elif sys.argv[1:] == ['test']:
        unittest.main(argv=[sys.argv[0]], verbosity=2)
    else:
        sys.exit(2)
