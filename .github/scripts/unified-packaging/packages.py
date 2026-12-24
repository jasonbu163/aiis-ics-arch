"""只读作业的包检查和汇总。镜像逐层读取，不解包到工作树。"""
import csv
import gzip
import hashlib
import io
import json
import os
import re
import shutil
import tarfile
import zipfile
from pathlib import Path

from release import TARGETS, digest, exact, filename, inventory, require, version

INNER = 'AIIS-PW-csharp-js-win-x64.zip'
FOUR = [INNER, INNER + '.sha256', 'manifest.csv', 'runtime.example.json']
WEB = dict(VITE_API_BASE_URL='/api/v1', VITE_FRONTEND_MOCK_ENABLED='false',
           VITE_LOGIN_DEMO_ACCOUNTS_ENABLED='false', VITE_REQUEST_TIMEOUT='10000',
           VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]', VITE_OPERATOR_PAGE_ACCESS_JSON='[]',
           VITE_SCHEDULING_ADOPTED='false', VITE_SYSTEM_NAME_ZH_CN='AIIS', VITE_SYSTEM_NAME_EN_US='AIIS',
           VITE_BRAND_LOGO_FILE='demo-organization-logo.svg', VITE_BRAND_LOGO_ALIGN='center',
           VITE_BRAND_GLOW_LEFT='light', VITE_BRAND_GLOW_CENTER='accent', VITE_BRAND_GLOW_RIGHT='accent')
APP = 'com.aiis.aw.semanticmappingagent'
# Python 赋值右侧的裸标识符通常是变量或函数。配置与连接串仍检查裸值。
BARE = re.compile(rb'(?i:(?:password|api[_-]?key|secret|token)\s*=\s*([\w+/=-]{8,}))')
DANGER = re.compile(rb'BEGIN [ A-Z]*PRIVATE KEY|github_pat_[A-Za-z0-9_]{20,}|ghp_\w{30,}|'
                    rb'(?:/Users/|[a-zA-Z]:[\\/]+Users[\\/]+)[^/\\\s]+[/\\]|'
                    rb'(?i:(?:https?|(?:mysql|postgresql|mssql)(?:\+\w+)?)://'
                    rb'(?!\{self\.\w+\}:\{password\}@)[^/\s:@]+:[^/\s@]+@|'
                    rb'(?:password|api[_-]?key|secret|token)["\x27 ]*[:=]\s*["\x27][\w+/=-]{8,}|'
                    rb'(?:https?://|host[=: ]+)(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.))')


def scan(name, stream):
    require(not re.search(r'(^|/)(\.env(?:\..*)?|id_rsa|[^/]*(?:point[-_]?table|点表)[^/]*)$|'
                          r'\.(?:key|pfx|p12|sqlite3?|db|log|map|xlsx?)$', name, re.I), 'unsafe file')
    tail = b''
    for block in iter(lambda: stream.read(1024 * 1024), b''):
        data = tail + block
        for match in BARE.finditer(data):
            require(name.endswith('.py') and re.fullmatch(rb'[A-Za-z_]\w*', match[1])
                    and not re.search(rb"""[;'"?&]\s*$""", data[max(0, match.start()-32):match.start()]),
                    'sensitive content')
        require(not DANGER.search(data) and not block.startswith(b'SQLite format 3\x00'), 'sensitive content')
        tail = block[-256:]


def zipped(archive):
    names = {}
    for z in archive.infolist():
        name = z.filename
        require(not z.is_dir() and '\\' not in name and not name.startswith('/')
                and '..' not in name.split('/') and name.casefold() not in names
                and z.external_attr >> 28 != 10, 'invalid zip entry')
        names[name.casefold()] = name
        with archive.open(z) as stream:
            scan(name, stream)
    return set(names.values())


def web(archive, names, prefix=''):
    files = sorted(n for n in names if n.startswith(prefix))
    require(prefix + 'index.html' in files and any(n.endswith('.js') for n in files), 'dist')
    api = False
    hashes = {}
    for name in files:
        require(re.fullmatch(r'index\.html|(?:icons|favicon)\.svg|assets/[\w.-]+\.(?:js|css|svg|woff2?)',
                             name[len(prefix):]), 'unexpected static asset')
        raw = archive.read(name)
        hashes[name] = hashlib.sha256(raw).hexdigest()
        require(not re.search(rb'https?://(?:localhost[:/]|127\.0\.0\.1|backend:|[^/\s"]+/api/v1)|'
                              rb'VITE_PROXY_TARGET|sourceMappingURL=', raw), 'unsafe web target')
        api |= name.endswith('.js') and b'/api/v1' in raw
    refs = re.findall(r'(?:src|href)="(/?assets/[^"]+)"', archive.read(prefix + 'index.html').decode())
    require(api and refs and all(prefix + r.lstrip('/') in files for r in refs), 'API or assets')
    return hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()


def windows(outer):
    require(zipped(outer) == set(FOUR), 'Windows envelope')
    data = outer.read(INNER)
    require(hashlib.sha256(data).hexdigest() == outer.read(INNER + '.sha256').decode().strip().lower(),
            'inner checksum')
    require(outer.read('runtime.example.json') ==
            Path('platform-world/deployment/windows-csharp/runtime.example.json').read_bytes(), 'example')
    rows = list(csv.DictReader(io.StringIO(outer.read('manifest.csv').decode('utf-8-sig'))))
    with zipfile.ZipFile(io.BytesIO(data)) as inner:
        names = zipped(inner)
        require({'windows-csharp.md', 'windows-csharp.zh-CN.md', 'AIIS.Backend.Api.exe', 'coreclr.dll'} <= names
                and len(rows) == len(names) and {r['Path'] for r in rows} == names, 'inner inventory')
        for row in rows:
            with inner.open(row['Path']) as stream:
                require(int(row['Size']) == inner.getinfo(row['Path']).file_size
                        and row['SHA256'].lower() == digest(stream), 'inner file')
        return web(inner, names, 'wwwroot/')


def image(path, key, batch):
    with tarfile.open(path) as archive:
        require(len(archive.getnames()) == len(set(archive.getnames())), 'duplicate tar entry')
        record, = json.load(archive.extractfile('manifest.json'))
        raw = archive.extractfile(record['Config']).read()
        config = json.loads(raw)
        cid = 'sha256:' + hashlib.sha256(raw).hexdigest()
        scan('config', io.BytesIO(raw))
        conf = config['config']
        labels = conf['Labels']
        label = batch['tag'] or batch['batch']
        require(record['RepoTags'] == [f'aiis-{key}:{label}']
                and config['os'] == 'linux' and config['architecture'] == 'amd64'
                and labels['org.opencontainers.image.revision'] == batch['commit']
                and labels['org.opencontainers.image.source'] == 'https://github.com/' + batch['repo']
                and labels['org.opencontainers.image.version'] == label, 'image origin')
        if key == 'python':
            require(not conf.get('Entrypoint') and conf['Cmd'] == ['python', 'main.py']
                    and conf['WorkingDir'] == '/app', 'Python production')
        else:
            require(conf['Entrypoint'] == ['dotnet', 'AIIS.Backend.Api.dll', '--aiis-container']
                    and conf['User'] == 'app' and conf['Healthcheck']['Test'] ==
                    ['CMD', 'dotnet', 'AIIS.Backend.Api.dll', '--aiis-ready']
                    and {'SSL_CERT_FILE=/run/pw/ca.pem', 'SSL_CERT_DIR=/etc/aiis-empty-certs'}
                    <= set(conf['Env']), 'C# production')
        layers = record['Layers']
        require(layers and len(layers) == len(config['rootfs']['diff_ids']), 'layers')
        for member in archive:
            if member.isdir() or member.name in layers or member.name == record['Config']:
                continue
            require(member.isfile(), 'unexpected image link')
            if re.fullmatch(r'blobs/sha256/[0-9a-f]{64}', member.name):
                require(member.size < 1024 * 1024, 'unexpected image blob')
                json.load(archive.extractfile(member))
            with archive.extractfile(member) as stream:
                scan(member.name, stream)
        for name, expected in zip(layers, config['rootfs']['diff_ids']):
            with archive.extractfile(name) as raw_layer:
                compressed = raw_layer.read(2) == b'\x1f\x8b'
                raw_layer.seek(0)
                content = gzip.GzipFile(fileobj=raw_layer) if compressed else raw_layer
                require('sha256:' + digest(content) == expected, 'layer digest')
            with tarfile.open(fileobj=archive.extractfile(name), mode='r|*') as layer:
                for member in layer:
                    if member.isfile():
                        # Debian 安装历史仍扫内容。应用日志、其他日志一律拦截。
                        system = re.fullmatch(r'(?:\./)?var/log/(?:dpkg|alternatives|apt/history|apt/term)\.log', member.name)
                        scan('system-history' if system else member.name, layer.extractfile(member))
        return dict(imageId=cid, entry=conf.get('Entrypoint') or conf['Cmd'], image=record['RepoTags'][0])


def inspect(path, key, batch):
    with path.open('rb') as stream:
        checksum = digest(stream)
    facts = dict(file=filename(batch, key), bytes=path.stat().st_size, sha256=checksum,
                 component=TARGETS[key][0], target=TARGETS[key][1], format=TARGETS[key][2])
    if key in ('js', 'ts', 'windows'):
        with zipfile.ZipFile(path) as archive:
            facts['staticDigest'] = windows(archive) if key == 'windows' else web(archive, zipped(archive))
    elif key in ('csharp', 'python'):
        facts.update(image(path, key, batch))
    else:
        with path.open('rb') as stream:
            scan(path.name, stream)
    return facts


def collect(batch, incoming, out):
    prefix = 'part-' + batch['batch'] + '-'
    exact(incoming, [prefix + k for k in TARGETS])
    rows = []
    images = dict(commit=batch['commit'], platform='linux/amd64')
    out.mkdir()
    for key in TARGETS:
        folder = incoming / (prefix + key)
        name = filename(batch, key)
        exact(folder, [name, 'receipt.json'])
        receipt = json.loads((folder / 'receipt.json').read_bytes())
        with (folder / 'receipt.json').open('rb') as stream:
            scan('receipt', stream)
        facts = inspect(folder / name, key, batch)
        require(receipt['batch'] == batch and receipt['facts'] == facts, 'batch or bytes')
        meta = receipt['metadata']
        require(all(meta[k] for k in ('tools', 'signature', 'license', 'declared')), 'metadata')
        if key in ('python', 'csharp'):
            require(meta['localId'] == facts['imageId'] and len(meta['bases']) == 2
                    and all(re.fullmatch(r'.+@sha256:[a-f0-9]{64}', b) for b in meta['bases']), 'image ID or bases')
            images['maintenance' if key == 'python' else key] = facts['imageId']
        elif key in ('nsis', 'deb', 'dmg'):
            v = batch['tag'][1:] or meta['declared']
            require(meta['identifier'] == APP and meta['display'] == meta['installer'] == v
                    and meta['checks'] and version(v) >= version(meta['declared'])
                    and (not batch['tag'] or version(v) > version(batch['previous'])), 'SMA version')
        else:
            require(meta['web'] == WEB and meta['modules'] and meta['frontend'] ==
                    ('typescript' if key == 'ts' else 'javascript'), 'web provenance')
        rows.append(dict(facts, metadata=meta))
        shutil.copyfile(folder / name, out / name)
    require(images['maintenance'] != images['csharp'], 'distinct images')
    manifest = dict(batch, packages=rows, pwImages=images)
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    (out / 'SHA256SUMS.txt').write_text(''.join(f"{r['sha256']}  {r['file']}\n" for r in rows))
    hashes = inventory(batch, out)
    require(all(hashes[r['file']] == r['sha256'] for r in rows), 'final bytes')
    return hashes


if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['collect']:
        hashes = collect(json.loads(os.environ['IDENTITY']), Path('incoming'), Path('delivery'))
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            print('hashes=' + json.dumps(hashes, sort_keys=True), file=output)
    else:
        print('Usage: python packages.py collect')
        sys.exit(int(len(sys.argv) > 1))
