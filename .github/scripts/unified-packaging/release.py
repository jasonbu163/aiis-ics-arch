"""可信入口和草稿操作。写入作业仅运行独立审核版本，绝不导入候选代码。"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path

TARGETS = {
    'js': ('pw-js', 'web', 'zip'),
    'ts': ('pw-ts', 'web', 'zip'),
    'windows': ('pw-csharp-js', 'windows-x64', 'zip'),
    'python': ('pw-python', 'linux-amd64', 'tar'),
    'csharp': ('pw-csharp', 'linux-amd64', 'tar'),
    'nsis': ('aw-sma', 'windows-x64', 'exe'),
    'dmg': ('aw-sma', 'macos-arm64', 'dmg'),
    'deb': ('aw-sma', 'linux-x64', 'deb'),
}
SHA = r'[0-9a-f]{40}'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(stream):
    h = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
        h.update(chunk)
    return h.hexdigest()


def version(value):
    require(re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}', value), 'version')
    numbers = tuple(map(int, value.split('.')))
    require(max(numbers) <= 65535, 'installer range')
    return numbers


def pinned(template):
    refs = re.findall(r'uses: (\S+)', template)
    trusted = []
    for job in ('gate', 'draft'):
        section = re.search(r'^  ' + job + r':\n(.*?)(?=^  \w+:|\Z)', template, re.M | re.S)
        require(section, 'missing trusted job')
        refs_in_job = re.findall(r'^ +ref: (\S+)$', section[1], re.M)
        checks = re.findall(r'^ +test "\$\(git rev-parse HEAD\)" = (\S+)$', section[1], re.M)
        require(len(refs_in_job) == 1 and refs_in_job == checks and re.fullmatch(SHA, refs_in_job[0]),
                'trusted checkout and HEAD must match a full SHA')
        trusted.extend(refs_in_job)
    require(len(set(trusted)) == 1, 'trusted jobs must use the same commit')
    require('UNPINNED' not in template and refs and all(re.fullmatch(r'[\w-]+/[\w-]+@' + SHA, r)
            for r in refs), 'resolve trusted and Action pins before activation')


# B 段的只读入口由已审核模板确定性生成。预览保留不可执行的可信提交占位符。
TEMPLATE = Path('.github/templates/unified-packaging.yml.in')
WORKFLOW = Path('.github/workflows/unified-packaging.yml')
REPOSITORY = 'jasonbu163/aiis-ics-arch'
ACTIONS = {
    'actions/checkout': '3d3c42e5aac5ba805825da76410c181273ba90b1',
    'actions/setup-python': '6d4fd22b20465ccc0f7354476588e8df7c9ca0e0',
    'actions/setup-node': '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
    'actions/setup-dotnet': '0f4a354dd5547a28c70b7853dbd95d5b67886e73',
    'pnpm/action-setup': '73e46992e05b19abd31f2f3c20e0e7370d762115',
    'actions/upload-artifact': 'cf430e030ddbb5b0abf93d22962f4752f3646cd9',
    'actions/download-artifact': '9000827ccba6bdab643e8b6fd33ac0654aef8333',
}


def manual(template, trusted=None):
    require(hashlib.sha256(template.encode()).hexdigest() ==
            'b2aba3593ef76b5843c85ff82f1690e3f8a581e3720c0aad2a52733f224075a2', 'review template changes')
    text = template.split('  draft:\n')[0].split('\n', 1)[1]
    text = text.replace("  push:\n    tags: ['v*']\n", '')
    text = text[:text.index('  ENABLED:')] + text[text.index('  SCRIPT:'):]
    text = text[:text.index('    if: github.event_name')] + text[text.index('    runs-on:'):]
    text = text.replace('        env:\n          GH_TOKEN: ${{ github.token }}\n', '')
    text = text.replace('retention-days: 7', 'retention-days: 1')
    text = re.sub(r'uses: ([\w/-]+)@UNPINNED_\w+', lambda m: 'uses: ' + m[1] + '@' + ACTIONS[m[1]], text)
    if trusted is not None:
        require(re.fullmatch(SHA, trusted), 'full tool commit required')
        text = text.replace('UNPINNED_TRUSTED', trusted)
    return text


def check_manual(template, trusted, directory):
    require(trusted is not None, 'unresolved tool commit')
    exact(directory, [WORKFLOW.name])
    require((directory / WORKFLOW.name).read_bytes() == manual(template, trusted).encode(),
            'unexpected workflow bytes')


def reviewed_tools(trusted, checking):
    # 仅本地读取 Git。T 必须在本地存在且包含这些工具，P 只能增加一个入口。
    def git(*args):
        return subprocess.check_output(['git', '--no-optional-locks', '--no-replace-objects', *args],
                                       env=dict(os.environ, GIT_NO_LAZY_FETCH='1'))

    require(trusted and re.fullmatch(SHA, trusted) and git('cat-file', '-t', trusted) == b'commit\n',
            'unverified tool commit')
    require(not git('ls-tree', '-r', trusted, '--', str(WORKFLOW.parent)), 'unexpected workflow in T')
    for path in [TEMPLATE, *(Path('.github/scripts/unified-packaging') / name for name in
                             ('release.py', 'build.py', 'packages.py', 'test_offline.py'))]:
        require(not path.is_symlink() and git('show', f'{trusted}:{path.as_posix()}') == path.read_bytes(),
                'tool drift')
    if checking:
        require(git('show', '-s', '--format=%P', 'HEAD').decode().strip() == trusted and
                git('diff-tree', '--no-commit-id', '-r', '--name-only', trusted, 'HEAD').decode().splitlines()
                == [WORKFLOW.as_posix()], 'unexpected P parent or changes')
        check_manual(TEMPLATE.read_text(), trusted, WORKFLOW.parent)
        require(git('show', 'HEAD:' + WORKFLOW.as_posix()) == WORKFLOW.read_bytes(), 'workflow drift')
    else:
        require(git('rev-parse', 'HEAD').decode().strip() == trusted, 'HEAD must equal T')
        print(manual(TEMPLATE.read_text(), trusted), end='')


def gate(env, event, get):
    kind = env['GITHUB_EVENT_NAME']
    if kind == 'push' and env.get('ENABLED') != 'true':
        return None
    repo, ref, sha = (env['GITHUB_' + k] for k in ('REPOSITORY', 'REF', 'SHA'))
    require(re.fullmatch(SHA, sha) and event['repository']['full_name'] == repo, 'source')
    run = env['GITHUB_RUN_ID'] + '-' + env['GITHUB_RUN_ATTEMPT']
    require(re.fullmatch('[1-9][0-9]*-[1-9][0-9]*', run), 'run')
    batch = dict(repo=repo, commit=sha, batch=sha + '-' + run, tag='', previous='', object='')
    if kind == 'workflow_dispatch':
        branch = event['repository']['default_branch']
        require(repo == REPOSITORY and branch == 'main', 'manual repository or branch')
        require(ref == 'refs/heads/' + branch and event.get('ref') in (branch, ref)
                and event['inputs'] == {'expected_sha': sha}, 'dispatch')
        return batch
    require(kind == 'push' and event['created'] is True and event['deleted'] is False
            and event['forced'] is False and event['before'] == '0' * 40
            and event['ref'] == ref and ref.startswith('refs/tags/v'), 'new tag only')
    tag = ref[10:]
    numbers = version(tag[1:])
    line = f'release/{numbers[0]}.x.x'
    require([repo, tag, sha, line] == [env.get(k) for k in ('REPO', 'TAG', 'COMMIT', 'LINE')], 'approval')
    previous = env['PREVIOUS']
    require(numbers > version(previous), 'upgrade')
    obj = get('/git/ref/tags/' + tag)['object']
    require(obj['type'] == 'tag' and re.fullmatch(SHA, obj['sha'])
            and event['after'] in (obj['sha'], sha), 'annotated tag')
    annotation = get('/git/tags/' + obj['sha'])
    require(annotation['tag'] == tag and annotation['object']['type'] == 'commit'
            and annotation['object']['sha'] == sha
            and get('/git/ref/heads/' + line)['object']['sha'] == sha, 'tag or line drift')
    return dict(batch, tag=tag, previous=previous, object=obj['sha'])


def filename(batch, key):
    component, target, ext = TARGETS[key]
    return f"{component}-{batch['tag'] or batch['batch']}-{target}.{ext}"


def exact(directory, names):
    require(not directory.is_symlink() and {p.name for p in directory.iterdir()} == set(names)
            and all(not p.is_symlink() for p in directory.iterdir()), 'unexpected files')


def inventory(batch, directory):
    names = [filename(batch, k) for k in TARGETS] + ['manifest.json', 'SHA256SUMS.txt']
    exact(directory, names)
    hashes = {}
    for name in names:
        path = directory / name
        require(path.is_file() and 0 < path.stat().st_size < 2**31, 'asset size')
        with path.open('rb') as stream:
            hashes[name] = digest(stream)
    return hashes


def publish(batch, directory, expected, request, recheck):
    require(batch and batch['tag'], 'no manual write')
    hashes = inventory(batch, directory)
    require(json.dumps(hashes, sort_keys=True) == expected, 'download drift')
    manifest = json.loads((directory / 'manifest.json').read_bytes())
    require(all(manifest[k] == v for k, v in batch.items()), 'manifest source')
    rows = manifest['packages']
    require([r['file'] for r in rows] == [filename(batch, k) for k in TARGETS]
            and all(r['sha256'] == hashes[r['file']] and r['bytes'] == (directory / r['file']).stat().st_size
                    for r in rows), 'manifest mismatch')
    require((directory / 'SHA256SUMS.txt').read_text() ==
            ''.join(f"{r['sha256']}  {r['file']}\n" for r in rows), 'sums mismatch')
    tag = batch['tag']
    page = 1
    while True:
        records = request(f'/releases?per_page=100&page={page}')
        require(all(r['tag_name'] != tag for r in records), 'existing release or draft')
        if len(records) < 100:
            break
        page += 1
    require(recheck() == batch, 'approval or refs changed')
    body = (f"{tag} / {batch['commit']} / {batch['batch']}\n"
            "PW JS/TS, C# Windows x64, Linux amd64 images, SMA Windows/Linux x64 and macOS ARM64. "
            "No distribution signing or notarization. Installation, upgrades, offline dependencies, "
            "licensing and site use unverified. See manifest.json.")
    draft = request('/releases', dict(tag_name=tag, target_commitish=batch['commit'], draft=True, body=body))
    require(draft['draft'] and draft['tag_name'] == tag and not draft['assets'], 'unexpected draft')
    path = f"/releases/{int(draft['id'])}"
    for name in hashes:
        request(path + '/assets?name=' + name, directory / name)
    result = request(path)
    require(result['draft'] and result['tag_name'] == tag and len(result['assets']) == len(hashes)
            and {a['name'] for a in result['assets']} == set(hashes), 'incomplete draft')
    for asset in result['assets']:
        require(request(f"/releases/assets/{int(asset['id'])}", binary=True)
                == hashes[asset['name']], 'remote digest')


class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        require(req.method == 'GET' and newurl.startswith('https://'), 'unsafe redirect')
        return urllib.request.Request(newurl)


def request(path, data=None, binary=False):
    upload = isinstance(data, Path)
    host = 'uploads' if upload else 'api'
    url = f"https://{host}.github.com/repos/{os.environ['GITHUB_REPOSITORY']}{path}"
    headers = {'Authorization': 'Bearer ' + os.environ['GH_TOKEN'],
               'Accept': 'application/octet-stream' if binary else 'application/vnd.github+json'}
    if upload:
        headers['Content-Length'] = str(data.stat().st_size)
        headers['Content-Type'] = 'application/octet-stream'
        data = data.open('rb')
    elif data is not None:
        headers['Content-Type'] = 'application/json'
        data = json.dumps(data).encode()
    try:
        req = urllib.request.Request(url, data, headers)
        with urllib.request.build_opener(Redirect).open(req, timeout=180) as res:
            return digest(res) if binary else json.load(res)
    finally:
        if upload:
            data.close()


def current():
    return gate(os.environ, json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text()), request)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', nargs='?', choices=['gate', 'draft', 'check-pins',
                        'preview-manual', 'render-manual', 'check-manual'])
    parser.add_argument('--trusted', help='reviewed full tool commit T for render-manual or check-manual')
    args = parser.parse_args()
    action = args.action
    if action == 'check-pins':
        pinned(TEMPLATE.read_text())
    elif action == 'preview-manual':
        print(manual(TEMPLATE.read_text()), end='')
    elif action in ('render-manual', 'check-manual'):
        reviewed_tools(args.trusted, action == 'check-manual')
    elif action == 'gate':
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            print('batch=' + json.dumps(current()), file=output)
    elif action == 'draft':
        publish(json.loads(os.environ['IDENTITY']), Path('delivery'), os.environ['HASHES'], request, current)
    else:
        parser.print_help()
