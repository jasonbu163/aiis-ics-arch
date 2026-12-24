"""只使用合成样本和内存请求桩，不调用 Git、Docker、网络或构建程序。"""
import hashlib
import io
import json
import re
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import build

from packages import APP, INNER, WEB, collect, inspect, scan
from release import ACTIONS, REPOSITORY, TARGETS, TEMPLATE, WORKFLOW, check_manual, filename, gate, manual, pinned, publish

SHA = 'a' * 40
OBJ = 'b' * 40
ENV = dict(GITHUB_EVENT_NAME='push', GITHUB_REPOSITORY=REPOSITORY, GITHUB_SHA=SHA,
           GITHUB_REF='refs/tags/v1.2.3', GITHUB_RUN_ID='100', GITHUB_RUN_ATTEMPT='1',
           ENABLED='true', REPO=REPOSITORY, TAG='v1.2.3', COMMIT=SHA, LINE='release/1.x.x', PREVIOUS='1.2.2')
EVENT = dict(repository=dict(full_name=ENV['REPO'], default_branch='main'), ref=ENV['GITHUB_REF'],
             created=True, deleted=False, forced=False, before='0'*40, after=OBJ)
REFS = {'/git/ref/tags/v1.2.3': dict(object=dict(type='tag', sha=OBJ)),
        '/git/tags/' + OBJ: dict(tag='v1.2.3', object=dict(type='commit', sha=SHA)),
        '/git/ref/heads/release/1.x.x': dict(object=dict(sha=SHA))}
TRIAL = dict(ENV, GITHUB_EVENT_NAME='workflow_dispatch', GITHUB_REF='refs/heads/main')
INPUT = dict(repository=EVENT['repository'], ref='main', inputs=dict(expected_sha=SHA))
DIST = {'index.html': b'<script src="/assets/app.js"></script>', 'assets/app.js': b'/api/v1'}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def pack(files, tar=False):
    buf = io.BytesIO()
    if tar:
        with tarfile.open(fileobj=buf, mode='w') as archive:
            for name, data in files.items():
                item = tarfile.TarInfo(name)
                item.size = len(data)
                archive.addfile(item, io.BytesIO(data))
    else:
        with zipfile.ZipFile(buf, 'w') as archive:
            for name, data in files.items():
                archive.writestr(name, data)
    return buf.getvalue()


def envelope():
    files = {'wwwroot/' + k: v for k, v in DIST.items()}
    files.update({k: b'example' for k in ['windows-csharp.md', 'windows-csharp.zh-CN.md',
                                          'AIIS.Backend.Api.exe', 'coreclr.dll']})
    csv = 'Path,Size,SHA256\n' + ''.join(f'{k},{len(v)},{sha(v)}\n' for k, v in files.items())
    inner = pack(files)
    return {INNER: inner, INNER + '.sha256': sha(inner).encode(), 'manifest.csv': csv.encode(),
            'runtime.example.json': Path('platform-world/deployment/windows-csharp/runtime.example.json').read_bytes()}


def image(key, batch, file='app/example'):
    label = batch['tag'] or batch['batch']
    conf = dict(Cmd=['python', 'main.py'], WorkingDir='/app') if key == 'python' else dict(
        Entrypoint=['dotnet', 'AIIS.Backend.Api.dll', '--aiis-container'], User='app',
        Healthcheck=dict(Test=['CMD', 'dotnet', 'AIIS.Backend.Api.dll', '--aiis-ready']),
        Env=['SSL_CERT_FILE=/run/pw/ca.pem', 'SSL_CERT_DIR=/etc/aiis-empty-certs'])
    conf['Labels'] = {'org.opencontainers.image.' + k: v for k, v in
                      dict(revision=SHA, version=label, source='https://github.com/' + batch['repo']).items()}
    layer = pack({file: b'example'}, True)
    raw = json.dumps(dict(config=conf, os='linux', architecture='amd64',
                          rootfs=dict(diff_ids=['sha256:' + sha(layer)]))).encode()
    record = dict(Config='config', RepoTags=[f'aiis-{key}:{label}'], Layers=['layer'])
    return pack({'config': raw, 'manifest.json': json.dumps([record]).encode(), 'layer': layer}, True)


def samples(batch, root):
    folders = {}
    for key in TARGETS:
        folder = root / ('part-' + batch['batch'] + '-' + key)
        folders[key] = folder
        folder.mkdir(parents=True)
        path = folder / filename(batch, key)
        meta = dict(tools='fixture', signature='unsigned', license='review', declared='0.1.0')
        if key in ('windows', 'js', 'ts'):
            path.write_bytes(pack(envelope() if key == 'windows' else DIST))
            meta.update(frontend='typescript' if key == 'ts' else 'javascript', web=WEB, modules=['example'])
        elif key in ('python', 'csharp'):
            path.write_bytes(image(key, batch))
            meta.update(localId=inspect(path, key, batch)['imageId'], bases=['base@sha256:' + '1'*64]*2)
        else:
            path.write_bytes(key.encode())
            v = batch['tag'][1:] or '0.1.0'
            meta.update(display=v, installer=v, identifier=APP, checks='synthetic only')
        receipt = dict(batch=batch, facts=inspect(path, key, batch), metadata=meta)
        (folder / 'receipt.json').write_text(json.dumps(receipt))
    return folders


class Plan:
    def __init__(self, stop=''):
        self.stop = stop
        self.writes = []
        self.assets = []
        self.digests = {}

    def __call__(self, path, data=None, binary=False):
        if path.startswith('/releases?'):
            return [dict(tag_name=ENV['TAG'], draft=self.stop == 'draft')] if self.stop in ('public', 'draft') else []
        if binary:
            return self.digests[int(path.split('/')[-1])]
        if data is not None:
            self.writes.append(path)
            if path == '/releases':
                self.draft = dict(data, id=42, assets=self.assets)
                return self.draft
            if self.stop == 'interrupt':
                raise TimeoutError()
            n = len(self.assets)
            self.assets.append(dict(id=n, name=data.name))
            self.digests[n] = sha(data.read_bytes())
            return
        return self.draft


class Offline(unittest.TestCase):
    def setUp(self):
        root = Path('.local/ARCH-REL-006')
        root.mkdir(parents=True, exist_ok=True)
        temp = tempfile.TemporaryDirectory(dir=root)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.batch = gate(ENV, EVENT, REFS.__getitem__)

    def test_python_scan(self):
        for code in (b'password = quote_plus(value)', b'token = create_access_token(data)',
                     b'secret = settings.secret', b'token = current_token'):
            scan('app/example.py', io.BytesIO(code))
        for name, data in [('app/example.py', b'password = "synthetic-secret"'),
                           ('app/example.py', b'url = "server=demo;password=syntheticValue"'),
                           ('config.ini', b'token=syntheticValue'), ('app/.env', b'')]:
            self.assertRaises(ValueError, scan, name, io.BytesIO(data))
        root = Path('platform-world/backend-python')
        for rel in ('settings.py', 'app/user/api/v1/auth.py', 'app/control_agent/api/routes.py',
                    'app/control_agent/services/async_authorization.py', 'app/user/services/async_user.py'):
            with (root / rel).open('rb') as source:
                scan('app/' + rel, source)

    def test_template(self):
        text = Path('.github/templates/unified-packaging.yml.in').read_text()
        self.assertRaises(ValueError, pinned, text)
        actions = re.sub(r'@UNPINNED_\w+', '@' + SHA, text)
        fixed = actions.replace('UNPINNED_TRUSTED', OBJ)
        pinned(fixed)
        for ref in ('main', 'HEAD', OBJ[:12]):
            self.assertRaises(ValueError, pinned, actions.replace('UNPINNED_TRUSTED', ref))
        for count in (1, 2, 3):
            self.assertRaises(ValueError, pinned, fixed.replace(OBJ, SHA, count))
        self.assertEqual(set(re.findall(r'- \{ key: (\w+),', text)), set(TARGETS))
        self.assertEqual(text.count('contents: write'), 1)
        self.assertIn('contents: write', text.split('  draft:\n')[1])
        self.assertEqual(text.count('persist-credentials: false'), 4)
        self.assertIn("  push:\n    tags: ['v*']", text)
        self.assertIn("    needs: [gate, collect]", text)
        self.assertIn("    needs: [gate, build]", text)
        self.assertEqual(text.count("vars.RELEASE_ENABLED == 'true'"), 2)
        self.assertEqual(set(re.findall(r'uses: ([\w/-]+)@', text)), {'actions/checkout', 'actions/setup-node',
                         'actions/setup-python', 'actions/setup-dotnet', 'pnpm/action-setup',
                         'actions/download-artifact', 'actions/upload-artifact'})

    def test_manual(self):
        template = TEMPLATE.read_text()
        path = self.root / WORKFLOW.name
        preview = manual(template)
        self.assertEqual(preview.count('UNPINNED_TRUSTED'), 2)
        self.assertRaises(ValueError, check_manual, template, SHA, self.root)
        self.assertRaises(ValueError, manual, template, 'main')
        path.write_text(preview)
        self.assertRaises(ValueError, check_manual, template, None, self.root)
        self.assertRaises(ValueError, check_manual, template, SHA, self.root)
        rendered = manual(template, OBJ)
        self.assertEqual(rendered.count('workflow_dispatch:'), 1)
        self.assertEqual(rendered.count('retention-days: 1'), 2)
        self.assertIn('fail-fast: true', rendered)
        self.assertEqual(rendered.count('if: success() && !cancelled()\n        uses: actions/upload-artifact@'), 2)
        self.assertIn('dpkg-deb -e native/package.deb inspect-control', rendered)
        self.assertEqual(rendered.count('persist-credentials: false'), 3)
        self.assertEqual(rendered.count('contents: read'), 1)
        self.assertEqual(rendered.count('ref: ${{ github.sha }}'), 2)
        self.assertEqual(rendered.count(OBJ), 2)
        self.assertEqual(set(re.findall(r'uses: (\S+)', rendered)),
                         {f'{name}@{ref}' for name, ref in ACTIONS.items()})
        self.assertEqual(set(re.findall(r'- \{ key: (\w+),', rendered)), set(TARGETS))
        for value in ('push:', 'draft:', 'write', 'GH_TOKEN', 'vars.', 'UNPINNED', 'secrets.'):
            self.assertNotIn(value, rendered)
        for src, dest in [('contents: read', 'contents: write'), ('workflow_dispatch:', 'push:'),
                          (OBJ, SHA), ('actions/checkout', 'other/checkout'),
                          (ACTIONS['actions/checkout'], 'main'), (ACTIONS['actions/checkout'], SHA)]:
            path.write_bytes(rendered.replace(src, dest, 1).encode())
            self.assertRaises(ValueError, check_manual, template, OBJ, self.root)
        path.write_bytes(rendered.encode())
        check_manual(template, OBJ, self.root)
        (self.root / 'sma-manual-build.yml').touch()
        self.assertRaises(ValueError, check_manual, template, OBJ, self.root)
        wrong = dict(TRIAL, GITHUB_REPOSITORY='other/repo')
        self.assertRaises(ValueError, gate, wrong, dict(INPUT, repository=dict(
            full_name='other/repo', default_branch='main')), self.fail)

    def test_part_before_upload(self):
        for key in ('python', 'windows', 'js', 'deb'):
            folder = self.root / key
            folder.mkdir()
            out = folder / filename(self.batch, key)
            if key == 'python':
                data = image(key, self.batch, 'app/.env')
            elif key == 'windows':
                files = envelope()
                files[INNER] = pack({'app/.env': b'x'})
                files[INNER + '.sha256'] = sha(files[INNER]).encode()
                data = pack(files)
            elif key == 'js':
                data = pack(dict(DIST, **{'assets/site.js': b'/Users/example/private'}))
            else:
                data = b'fake password=syntheticValue'
            out.write_bytes(data)
            self.assertRaisesRegex(ValueError, 'unsafe file|sensitive content', build.seal_part,
                                   folder, key, self.batch, {})
            self.assertFalse((folder / 'receipt.json').exists())
        out.write_bytes(b'package')
        self.assertRaisesRegex(ValueError, 'sensitive content', build.seal_part, folder, key,
                               self.batch, {'example': 'token=syntheticValue'})

    def test_native_before_upload(self):
        root, control = self.root / 'inspect', self.root / 'inspect-control'
        app = root / 'AIIS Semantic Mapping Agent.app' / 'Contents'
        app.mkdir(parents=True)
        (app / 'Info.plist').write_bytes(b'example')
        outside = self.root / 'external'
        outside.mkdir()
        (outside / '.env').touch()
        (root / 'Applications').symlink_to(outside, target_is_directory=True)
        build.scan_native('dmg', root, control)
        (root / '.env').touch()
        self.assertRaisesRegex(ValueError, 'unsafe file', build.scan_native, 'dmg', root, control)
        (root / '.env').unlink()
        self.assertRaisesRegex(ValueError, 'native extraction', build.scan_native, 'deb', root, control)
        control.mkdir()
        (control / 'control').write_bytes(b'Package: demo')
        build.scan_native('deb', root, control)
        (control / 'postinst').write_bytes(b'password=syntheticValue')
        self.assertRaisesRegex(ValueError, 'sensitive content', build.scan_native, 'deb', root, control)

    def test_windows_input(self):
        empty = self.root / 'backend-csharp/Maintenance'
        empty.parent.mkdir()
        def fake_run(*args):
            self.assertTrue(empty.is_dir())
            self.assertEqual(list(empty.iterdir()), [])
            raise RuntimeError('synthetic stop')
        with patch.object(build, 'PW', self.root), patch.object(build, 'run', fake_run):
            self.assertRaises(RuntimeError, build.windows_package, 'trial')
            self.assertFalse(empty.exists())
            empty.mkdir()
            self.assertRaises(FileExistsError, build.windows_package, 'trial')
            self.assertTrue(empty.exists())

    def test_events(self):
        for ref in ('main', 'refs/heads/main'):
            self.assertEqual(gate(TRIAL, dict(INPUT, ref=ref), self.fail)['tag'], '')
        for ref in ('other', 'refs/heads/other', ENV['GITHUB_REF'], None):
            self.assertRaises(ValueError, gate, TRIAL, dict(INPUT, ref=ref), self.fail)
        for value in ('', 'false', None):
            env = dict(ENV, ENABLED=value)
            if value is None:
                del env['ENABLED']
            self.assertIsNone(gate(env, EVENT, self.fail))
        for change in [dict(COMMIT=''), dict(LINE='release/2.x.x'), dict(PREVIOUS='1.2.3'),
                       dict(PREVIOUS='1.3.0'), dict(REPO='other'), dict(GITHUB_SHA=OBJ)]:
            self.assertRaises(ValueError, gate, dict(ENV, **change), EVENT, REFS.__getitem__)
        for change in [dict(created=False), dict(forced=True), dict(deleted=True), dict(after='0'*40)]:
            self.assertRaises(ValueError, gate, ENV, dict(EVENT, **change), REFS.__getitem__)
        for tag in ('v1.02.3', 'v1.2', 'v1.2.3-beta', 'v1.2.65536'):
            ref = 'refs/tags/' + tag
            self.assertRaises(ValueError, gate, dict(ENV, GITHUB_REF=ref, TAG=tag), dict(EVENT, ref=ref), self.fail)
        for path in REFS:
            refs = dict(REFS)
            refs[path] = dict(tag=ENV['TAG'], object=dict(sha=OBJ, type='commit'))
            self.assertRaises(ValueError, gate, ENV, EVENT, refs.__getitem__)
        self.assertRaises(ValueError, gate, dict(TRIAL, GITHUB_REF=ENV['GITHUB_REF']), INPUT, self.fail)
        for inputs in [dict(expected_sha=OBJ), dict(expected_sha=SHA, path='other')]:
            self.assertRaises(ValueError, gate, TRIAL, dict(INPUT, inputs=inputs), self.fail)

    def test_delivery(self):
        for batch in (self.batch, gate(TRIAL, INPUT, self.fail)):
            folder = self.root / batch['tag']
            incoming, out = folder / 'in', folder / 'out'
            samples(batch, incoming)
            hashes = json.dumps(collect(batch, incoming, out), sort_keys=True)
            manifest = json.loads((out / 'manifest.json').read_bytes())
            self.assertEqual(len(manifest['packages']), 8)
            self.assertEqual(len((out / 'SHA256SUMS.txt').read_text().splitlines()), 8)
            self.assertNotEqual(manifest['pwImages']['maintenance'], manifest['pwImages']['csharp'])
            for stop, count in [('', 11), ('public', 0), ('draft', 0), ('interrupt', 2), ('drift', 0)]:
                plan = Plan(stop)
                args = (batch, out, hashes, plan, lambda: None if stop == 'drift' else batch)
                if not batch['tag'] or stop:
                    self.assertRaises((ValueError, TimeoutError), publish, *args)
                else:
                    publish(*args)
                    self.assertTrue(plan.draft['draft'])
                    self.assertEqual(len(set(plan.writes)), 11)
                self.assertEqual(len(plan.writes), count if batch['tag'] else 0)

    def test_corruption(self):
        for case in ('missing', 'extra', 'duplicate', 'tamper', 'batch', 'source', 'version', 'inner', 'layer'):
            with self.subTest(case=case):
                root = self.root / case
                dirs = samples(self.batch, root / 'in')
                pkg = dirs['deb'] / filename(self.batch, 'deb')
                receipt = dirs['deb'] / 'receipt.json'
                if case == 'missing':
                    pkg.unlink()
                elif case == 'extra':
                    (dirs['deb'] / 'extra').touch()
                elif case == 'duplicate':
                    (root / 'in' / 'duplicate').mkdir()
                elif case == 'tamper':
                    pkg.write_bytes(b'changed')
                elif case == 'inner':
                    data = envelope()
                    data[INNER + '.sha256'] = b'bad'
                    (dirs['windows'] / filename(self.batch, 'windows')).write_bytes(pack(data))
                elif case == 'layer':
                    path = dirs['python'] / filename(self.batch, 'python')
                    path.write_bytes(image('python', self.batch, 'app/.env'))
                    self.assertRaisesRegex(ValueError, 'unsafe file', inspect, path, 'python', self.batch)
                else:
                    data = json.loads(receipt.read_bytes())
                    if case == 'version':
                        data['metadata']['display'] = '1.0.0'
                    else:
                        data['batch']['batch' if case == 'batch' else 'commit'] = OBJ
                    receipt.write_text(json.dumps(data))
                self.assertRaises(ValueError, collect, self.batch, root / 'in', root / 'out')
        for name in ('.env', 'app/a.log', 'app/points.xlsx', 'app/a.sqlite', 'app/js.map', 'private.key'):
            self.assertRaises(ValueError, scan, name, io.BytesIO())
        for content in (b'mysql://demo:example@localhost', b'C:\\Users\\example\\test', b'-----BEGIN PRIVATE KEY-----', b'http://192.168.1.1', b'password=pretend-secret', b'SQLite format 3\x00'):
            self.assertRaises(ValueError, scan, 'asset', io.BytesIO(content))


if __name__ == '__main__':
    unittest.main()
