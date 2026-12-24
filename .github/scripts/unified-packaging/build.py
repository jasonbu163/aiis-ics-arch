"""在独占 runner 中构建一个固定目标。SMA 由模板原生步骤在 prepare 和 stage 间构建。"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

from packages import APP, FOUR, WEB, inspect, scan
from release import TARGETS, exact, filename, require, version

SMA = Path('automation-world/semantic-mapping-agent')
PW = Path('platform-world')


def run(*args, cwd='.', capture=False):
    result = subprocess.run(args, cwd=cwd, text=True, stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL, check=True, shell=False)
    return result.stdout.strip() if capture else None


def read(*args, cwd='.'):
    return run(*args, cwd=cwd, capture=True)


def prepare(batch):
    config = SMA / 'src-tauri/tauri.conf.json'
    package = SMA / 'package.json'
    conf, pkg = [json.loads(p.read_bytes()) for p in (config, package)]
    old = conf['version']
    v = batch['tag'][1:] or old
    require(conf['identifier'] == APP and conf['productName'] == 'AIIS Semantic Mapping Agent'
            and pkg['version'] == old and version(v) >= version(old), 'SMA declarations')
    for file in ('Cargo.toml', 'Cargo.lock'):
        path = SMA / 'src-tauri' / file
        original = path.read_text()
        pair = f'name = "aiis-semantic-mapping-agent"\nversion = "{old}"'
        require(original.count(pair) == 1, 'SMA Cargo identity')
        path.write_text(original.replace(pair, pair.replace(old, v)))
    for p, data in ((package, pkg), (config, conf)):
        p.write_text(json.dumps(dict(data, version=v)))
    with open(os.environ['GITHUB_ENV'], 'a') as stream:
        print(f'VERSION={v}\nDECLARED={old}\nLOCK=' +
              hashlib.sha256((SMA / 'src-tauri/Cargo.lock').read_bytes()).hexdigest(), file=stream)


def build_image(key, batch, out):
    context = PW / ('backend-' + key)
    text = (context / 'Dockerfile').read_text()
    bases = []
    for source in re.findall(r'^(?:FROM |COPY --from=)(\S+)', text, re.M):
        if source == 'build':
            continue
        pinned = source
        if '@' not in source:
            run('docker', 'pull', '--platform', 'linux/amd64', source)
            pinned = read('docker', 'image', 'inspect', '--format', '{{index .RepoDigests 0}}', source)
            require(pinned.split('@')[0] == source.split(':')[0], 'base identity')
            text = text.replace(source, pinned)
        bases.append(pinned)
    Path('resolved.Dockerfile').write_text(text)
    label = batch['tag'] or batch['batch']
    name = f'aiis-{key}:{label}'
    run('docker', 'build', '--platform', 'linux/amd64', '-f', 'resolved.Dockerfile', '-t', name,
        '--label', 'org.opencontainers.image.version=' + label,
        '--label', 'org.opencontainers.image.revision=' + batch['commit'],
        '--label', 'org.opencontainers.image.source=https://github.com/' + batch['repo'], context)
    run('docker', 'save', '-o', out, name)
    return dict(bases=bases, localId=read('docker', 'image', 'inspect', '--format', '{{.Id}}', name),
                declared=(re.search(r'^version = "([^"]+)"', (context / 'pyproject.toml').read_text(), re.M)[1]
                          if key == 'python' else read('dotnet', 'msbuild', 'AIIS.Backend.Api.csproj',
                                    '-getProperty:Version', cwd=context)),
                tools=read('docker', 'version', '--format', '{{.Server.Version}}'))


def windows_package(run_id):
    # BE-017 枚举这个空目录。Git 不记录空目录，仅在独占检出中临时补齐。
    empty = PW / 'backend-csharp/Maintenance'
    empty.mkdir()
    try:
        run('pwsh', '-NoProfile', '-File', PW / 'backend-csharp/scripts/package-windows.ps1',
            '-Build', '-RunId', run_id)
    finally:
        empty.rmdir()


def build_web(key, batch, out):
    frontend = 'typescript' if key == 'ts' else 'javascript'
    src = PW / ('frontend-' + frontend)
    meta = dict(frontend=frontend, web=WEB, modules=sorted(p.parent.name for p in
                (src / 'src/app').glob('*/manifest.' + ('ts' if key == 'ts' else 'js'))),
                declared=json.loads((src / 'package.json').read_bytes())['version'],
                tools='Node ' + read('node', '-v') + ' pnpm ' + read(shutil.which('pnpm'), '-v'))
    require(meta['tools'] == 'Node v22.19.0 pnpm 11.11.0', 'web tools')
    os.environ.update(WEB)
    with zipfile.ZipFile(out, 'x', zipfile.ZIP_DEFLATED) as archive:
        if key == 'windows':
            run_id = 'unified-' + batch['batch'][41:]
            windows_package(run_id)
            meta['tools'] += ' dotnet ' + read('dotnet', '--version', cwd=PW / 'backend-csharp')
            meta['declared'] += ' JS / ' + read('dotnet', 'msbuild', 'AIIS.Backend.Api.csproj',
                                                  '-getProperty:Version', cwd=PW / 'backend-csharp') + ' C#'
            for name in FOUR:
                archive.write(Path('.local/ARCH-BE-017') / run_id / name, name)
        else:
            run('pnpm', 'install', '--frozen-lockfile', cwd=src)
            run('pnpm', 'check:access', '--mode', 'production', cwd=src)
            run('pnpm', 'build', cwd=src)
            dist = src / 'dist'
            for path in dist.rglob('*'):
                require(not path.is_symlink(), 'linked asset')
                if path.is_file():
                    archive.write(path, path.relative_to(dist))
    return meta


def scan_native(key, root, control):
    # DMG 扫描整个挂载点，跳过 Applications 等符号链接，不跟随外部目录。
    # DEB 数据与控制区分别展开，只读取维护脚本，绝不执行。
    def visit(folder):
        require(not folder.is_symlink() and folder.is_dir(), 'native extraction')
        for path in folder.iterdir():
            if path.is_symlink():
                continue
            if path.is_dir():
                visit(path)
            else:
                require(path.is_file(), 'unexpected native entry')
                with path.open('rb') as stream:
                    scan(path.name, stream)

    visit(root)
    if key == 'deb':
        visit(control)
        require(not (control / 'control').is_symlink() and (control / 'control').is_file(), 'DEB control')


def stage(key, batch):
    env = os.environ
    folder = Path('payload')
    folder.mkdir()
    out = folder / filename(batch, key)
    if key in ('nsis', 'deb', 'dmg'):
        v = env['VERSION']
        require(hashlib.sha256((SMA / 'src-tauri/Cargo.lock').read_bytes()).hexdigest() == env['LOCK']
                and all(json.loads((SMA / file).read_bytes())['version'] == v
                        for file in ('package.json', 'src-tauri/tauri.conf.json')), 'display or lock')
        scan_native(key, Path('inspect'), Path('inspect-control'))
        shutil.copyfile('native/package.' + TARGETS[key][2], out)
        meta = dict(declared=env['DECLARED'], display=v, installer=v, identifier=APP, tools=env['TOOLS'],
                    checks=env['CHECKS'], signature=env['SIGNATURE'], command=env['COMMAND'])
    elif key in ('python', 'csharp'):
        meta = build_image(key, batch, out)
    else:
        meta = build_web(key, batch, out)
    meta.setdefault('signature', 'unsigned')
    meta['license'] = ('Review AIIS and third-party notices before redistribution, including ' +
                       {'nsis': 'WebView2', 'windows': '.NET runtime and JS dependencies',
                        'python': 'Debian, Python, uv and wheels', 'csharp': '.NET and base OS',
                        'dmg': 'Tauri and Rust dependencies', 'deb': 'WebKitGTK and Tauri'}.get(key, 'npm packages'))
    seal_part(folder, key, batch, meta)


def seal_part(folder, key, batch, meta):
    out = folder / filename(batch, key)
    exact(folder, [out.name])
    receipt = dict(batch=batch, metadata=meta, facts=inspect(out, key, batch))
    file = folder / 'receipt.json'
    file.write_text(json.dumps(receipt))
    with file.open('rb') as stream:
        scan(file.name, stream)
    exact(folder, [out.name, file.name])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', nargs='?', choices=['prepare', 'stage'])
    action = parser.parse_args().action
    if action:
        batch = json.loads(os.environ['IDENTITY'])
        require(read('git', 'rev-parse', 'HEAD') == batch['commit'], 'checkout')
        if action == 'prepare':
            prepare(batch)
        else:
            stage(os.environ['KEY'], batch)
    else:
        parser.print_help()
