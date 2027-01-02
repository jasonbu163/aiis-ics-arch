"""AW 九项固定矩阵、原生核验记录和逐项交付清单。"""
import hashlib
import json
import re

# 源码目录、可执行文件、产品名、Tauri 标识
APPS = {
    'SMA': ('semantic-mapping-agent', 'aiis-semantic-mapping-agent',
            'AIIS Semantic Mapping Agent', 'com.aiis.aw.semanticmappingagent'),
    'DAA': ('data-acquisition-agent', 'aiis-data-acquisition-agent',
            'AIIS Data Acquisition Agent', 'com.aiis.aw.dataacquisitionagent'),
    'FFS': ('field-flow-studio', 'aiis-ics-control-agent',
            'Field Flow Studio', 'com.aiis.ics.controlagent'),
}
# 可信工具按应用固定已审查的 importer 版本，草稿作业无需执行或检出应用。
TAURI_CLI = {'SMA': '2.11.2', 'DAA': '2.11.3', 'FFS': '2.11.3'}
PLATFORMS = {
    'windows-x64': ('windows-2022', 'x86_64-pc-windows-msvc', 'nsis', 'exe'),
    'macos-arm64': ('macos-15', 'aarch64-apple-darwin', 'dmg', 'dmg'),
    'linux-x64': ('ubuntu-22.04', 'x86_64-unknown-linux-gnu', 'deb', 'deb'),
}
TARGETS = {a + '-' + p: (a, p) for a in APPS for p in PLATFORMS}


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def version(v):
    check(re.fullmatch(r'(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2}', v), 'version')
    parts = tuple(map(int, v.split('.')))
    check(max(parts) <= 65535, 'installer range')
    return parts


def select(app, platform):
    keys = [k for k, (a, p) in TARGETS.items() if app in ('all', a) and platform in ('all', p)]
    check(keys, 'selection')
    return keys


def sha(data):
    return hashlib.sha256(data).hexdigest()


def filename(batch, key):
    a, p = TARGETS[key]
    v = batch['tag'][1:] or f"TEST-{batch['commit']}-{batch['run']}"
    return f'AIIS-{a}-{v}-{p}.{PLATFORMS[p][3]}'


def scan(data):
    check(not re.search(rb'(?i)BEGIN [ A-Z]*PRIVATE KEY|github_pat_\w{20,}|gh[pousr]_\w{30,}|'
                        rb'SQLite format 3\x00|(?:password|api[_-]?key|secret|token)["\x27 ]*[:=]\s*'
                        rb'(?:"[^"\r\n\x00]+"|\x27[^\x27\r\n\x00]+\x27|(?!function\s*\()[^\s"\x27;\x00]{8,})|'
                        rb'(?:https?|mysql|postgresql)://[^/\s:@]+:[^/\s@]+@|'
                        rb'(?:https?://|host[=: ]+)(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)', data),
          'sensitive content')


def inspect(batch, key, meta):
    a, p = TARGETS[key]
    _, _, product, identifier = APPS[a]
    old = meta['declared']
    v = batch['tag'][1:] or old
    check(version(v) >= version(old) and meta['version'] == v and meta['identifier'] == identifier,
          'identity or version')
    check(meta['tools'].keys() == {'node', 'pnpm', 'rustc', 'cargo', 'tauri'}
          and all(re.fullmatch(r'[\w .()+-]{1,100}', s) for s in meta['tools'].values())
          and meta['tools']['node'] == 'v22.19.0' and meta['tools']['pnpm'] == '11.11.0'
          and all(meta['tools'][name].startswith(name + ' 1.89.0 ') for name in ('cargo', 'rustc'))
          and meta['tools']['tauri'] == TAURI_CLI[a], 'tools')
    fields = {'declared', 'version', 'identifier', 'tools', 'signature', 'arch', 'product'}
    if p == 'windows-x64':
        fields.add('webview')
        check(meta['arch'] == 'AMD64' and meta['product'] == product and meta['webview'] is True
              and meta['signature'] in ('Valid', 'NotSigned'), 'Windows')
    elif p == 'macos-arm64':
        check(meta['arch'] == 'arm64' and meta['product'] == product
              and meta['signature'] in ('unsigned', 'adhoc', 'signed'), 'macOS')
    else:
        fields.update(('glibc', 'webkit', 'elf'))
        check(meta['arch'] == 'amd64' and meta['product'] == product.lower().replace(' ', '-')
              and re.fullmatch(r'GLIBC_[0-9.]+', meta['glibc']) and meta['webkit'] is True
              and meta['elf'] == 'x86-64' and meta['signature'] == 'unsigned', 'Linux')
    check(meta.keys() == fields, 'unexpected metadata')
    scan(json.dumps(meta).encode())


def receipt(batch, key, attempt, data, meta):
    inspect(batch, key, meta)
    check(data and attempt >= 1 and key in batch['keys'], 'payload')
    scan(data)
    app, platform = TARGETS[key]
    return dict(batch=batch, app=app, platform=platform, attempt=attempt, name=filename(batch, key),
                size=len(data), sha256=sha(data), native=meta)


def encode(value):
    return (json.dumps(value, sort_keys=True, indent=2) + '\n').encode()


def collect(batch, attempts, artifacts):
    """每轮使用平台的作业结论；只接受此前失败项的新记录。"""
    rows, files = {}, {}
    for n, jobs in enumerate(attempts, 1):
        check(set(jobs) <= set(batch['keys']), 'unknown job')
        for key, (state, reason) in jobs.items():
            previous = rows.get(key, {})
            check(previous.get('state') != 'success', 'repeated success')
            check(n == 1 or previous.get('state') == 'failed', 'not a failed target')
            history = previous.get('history', [])
            history.append(dict(attempt=n, state=state, reason=reason))
            row = rows[key] = dict(state=state, history=history)
            check(state in ('success', 'cancelled', 'failed'), 'conclusion')
            if state != 'success':
                continue
            pair = artifacts.pop(f'aw-{key}-{n}', None)
            if pair is None:
                row['state'] = 'missing'
                continue
            url, bundle = pair
            name = filename(batch, key)
            check(set(bundle) == {'receipt.json', name} and name not in files, 'payload inventory')
            rec = json.loads(bundle['receipt.json'])
            check(bundle['receipt.json'] == encode(receipt(batch, key, n, bundle[name], rec['native'])),
                  'receipt mismatch')
            row.update(record=rec, download=url)
            files[name] = bundle[name]
    for k in batch['keys']:
        rows.setdefault(k, dict(state='missing', history=[]))
    check(not artifacts, 'orphan artifact')
    manifest = dict(batch=batch, results=rows, succeeded=len(files), failed=len(rows)-len(files),
                    unselected=sorted(set(TARGETS)-set(rows)))
    sums = ''.join(f'{sha(files[k])}  {k}\n' for k in sorted(files))
    return manifest, files, {'manifest.json': encode(manifest), 'SHA256SUMS.txt': sums.encode()}
