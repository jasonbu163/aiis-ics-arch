"""在独占运行器内准备版本，执行锁定构建，离线展开验包并暂存一件。"""
import json
import os
from pathlib import Path
import plistlib
import re
import shutil
import struct
import subprocess
import sys

from packages import APPS, PLATFORMS, TARGETS, TAURI_CLI, check, encode, filename, receipt, scan, sha, version


def run(tool, *args):
    return subprocess.check_output([shutil.which(tool) or tool, *args],
                                   stderr=subprocess.DEVNULL, text=True, errors='replace').strip()


def prepare(root, app, tag):
    _, binary, product, identifier = APPS[app]
    package, config, manifest, lock, pnpm = paths = [
        root / p for p in ('package.json', 'src-tauri/tauri.conf.json', 'src-tauri/Cargo.toml',
                            'src-tauri/Cargo.lock', 'pnpm-lock.yaml')]
    check(all(p.is_file() and not p.is_symlink() for p in paths), 'source')
    pkg, conf = (json.loads(p.read_bytes()) for p in (package, config))
    cli = re.findall(r"^      '@tauri-apps/cli':\n        specifier: [^\n]+\n        version: (\S+)$",
                     pnpm.read_text(encoding='utf8'), re.M)
    check(cli == [TAURI_CLI[app]], 'unreviewed CLI lock')
    old = conf['version']
    v = tag[1:] or old
    check(pkg['version'] == old and pkg['name'] == binary and version(v) >= version(old)
          and conf['identifier'] == identifier and conf['productName'] == product, 'declarations')
    if app != 'SMA':
        check('rust-snap7-driver' in conf['build']['features'], 'driver')
    for path in (manifest, lock):
        content = path.read_bytes()
        pair = f'name = "{binary}"\nversion = "{old}"'.encode()
        if b'\r\n' in content:
            pair = pair.replace(b'\n', b'\r\n')
        check(content.count(pair) == 1, 'Cargo declaration')
        if tag:
            path.write_bytes(content.replace(pair, pair.replace(old.encode(), v.encode())))
    if tag:
        for path, obj in ((package, pkg), (config, conf)):
            path.write_bytes(encode(dict(obj, version=v)))
    return old, {p: sha(p.read_bytes()) for p in paths}


def frozen(snapshot):
    check(all(sha(p.read_bytes()) == digest for p, digest in snapshot.items()), 'dependency drift')


def command(platform):
    _, target, fmt, _ = PLATFORMS[platform]
    args = ['pnpm', 'tauri', 'build', '--ci', '--no-sign', '--target', target, '--bundles', fmt]
    if fmt == 'nsis':
        args.extend(['--config', 'webview.json'])
    return args + ['--', '--locked']


def inventory(root, patterns):
    names = []
    for path in root.rglob('*'):
        name = path.relative_to(root).as_posix()
        if path.is_symlink():
            check(name == 'Applications' and os.readlink(path) == '/Applications'
                  and 'Applications' in patterns, 'link')
        elif not path.is_dir():
            check(path.is_file() and any(re.fullmatch(pattern, name) for pattern in patterns), 'extra file')
            scan(path.read_bytes())
            names.append(path)
    return names


def windows(pkg, folder, binary):
    check('Type = Nsis' in run('7z', 'l', pkg), 'NSIS')
    run('7z', 'x', pkg, '-o' + str(folder), '-y')
    files = inventory(folder, [re.escape(binary) + r'\.exe', r'(?:\$PLUGINSDIR/)?MicrosoftEdgeWebView2RuntimeInstallerX64\.exe',
                               r'\$PLUGINSDIR/(?:nsis_tauri_utils|nsis_tauri|System|nsDialogs|StartMenu|'
                               r'UserInfo|LangDLL|ApplicationID|WinShell|nsExec|UAC)\.dll',
                               r'\$PLUGINSDIR/(?:modern-wizard|modern-header)\.bmp', r'Uninstall\.exe'])
    webview, = [p for p in files if 'WebView2' in p.name]
    exe = folder / (binary + '.exe')
    data = exe.read_bytes()
    offset, = struct.unpack_from('<I', data, 60)
    check(data.startswith(b'MZ') and data[offset:offset+6] == b'PE\0\0\x64\x86', 'PE')
    # 路径只通过环境变量传给 PowerShell。
    os.environ.update(AW_EXE=str(exe), AW_WEB=str(webview), AW_PKG=str(pkg))
    output = run('pwsh', '-NoProfile', '-Command',
                 '$v=(Get-Item -LiteralPath $env:AW_EXE).VersionInfo; '
                 '$w=Get-AuthenticodeSignature -LiteralPath $env:AW_WEB; '
                 '@($v.ProductName,$v.ProductVersion,(Get-AuthenticodeSignature -LiteralPath $env:AW_PKG).Status.ToString(),'
                 '($w.Status -eq "Valid" -and $w.SignerCertificate.Subject -match "Microsoft Corporation")) | ConvertTo-Json')
    product, v, sig, valid = json.loads(output)
    return dict(product=product, version=re.sub(r'^(\d+\.\d+\.\d+)\.0$', r'\1', v),
                arch='AMD64', signature=sig, webview=valid and webview.stat().st_size > 10*1024*1024)


def mac(pkg, folder, product, binary):
    folder.mkdir()
    run('hdiutil', 'attach', '-readonly', '-nobrowse', '-mountpoint', folder, pkg)
    try:
        app = folder / (product + '.app')
        prefix = re.escape(app.name) + '/Contents/'
        inventory(folder, ['Applications', r'\.DS_Store', r'\.VolumeIcon\.icns', r'\.background/background\.(?:png|tiff)',
                           prefix + r'(?:Info\.plist|Resources/icon\.icns|_CodeSignature/CodeResources|MacOS/'
                           + re.escape(binary) + ')'])
        contents = app / 'Contents'
        plist = plistlib.loads((contents / 'Info.plist').read_bytes())
        check(plist['CFBundleExecutable'] == binary and plist['CFBundleVersion'] == plist['CFBundleShortVersionString'],
              'bundle')
        status = subprocess.run(['codesign', '-dv', app], capture_output=True, text=True)
        if status.returncode:
            check('not signed' in status.stderr, 'signature')
            sig = 'unsigned'
        else:
            run('codesign', '--verify', app)
            sig = 'adhoc' if 'Signature=adhoc' in status.stderr else 'signed'
        return dict(product=plist['CFBundleName'], version=plist['CFBundleShortVersionString'],
                    identifier=plist['CFBundleIdentifier'], arch=run('lipo', '-archs', contents / 'MacOS' / binary),
                    signature=sig)
    finally:
        run('hdiutil', 'detach', folder)


def linux(pkg, folder, binary, product):
    control = folder.parent / 'control'
    run('dpkg-deb', '-x', pkg, folder)
    run('dpkg-deb', '-e', pkg, control)
    inventory(control, ['control', 'md5sums'])
    inventory(folder, ['usr/bin/' + re.escape(binary), 'usr/share/applications/' + re.escape(product) + r'\.desktop',
                       r'usr/share/icons/hicolor/\d+x\d+(?:@2)?/apps/' + re.escape(binary) + r'\.png'])
    exe = folder / 'usr/bin' / binary
    check(re.search(r'ELF 64-bit.*x86-64', run('file', exe)), 'ELF')
    glibc = re.findall(r'GLIBC_(\d+(?:\.\d+)+)', run('readelf', '-V', exe))
    def field(name):
        return run('dpkg-deb', '-f', pkg, name)
    return dict(product=field('Package'), version=field('Version'), arch=field('Architecture'),
                glibc='GLIBC_' + max(glibc, key=version_tuple), elf='x86-64', signature='unsigned',
                webkit='libwebkit2gtk-4.1' in run('readelf', '-d', exe) and 'libwebkit2gtk-4.1' in field('Depends'))


def version_tuple(v):
    return tuple(map(int, v.split('.')))


def main(stage):
    env = os.environ
    batch, key = json.loads(env['BATCH']), env['KEY']
    app, platform = TARGETS[key]
    directory = APPS[app][0]
    _, target, fmt, _ = PLATFORMS[platform]
    workspace = Path.cwd()
    root = workspace / 'source/automation-world' / directory
    os.chdir(root)
    check(run('git', 'rev-parse', 'HEAD') == batch['commit'], 'source')
    state = workspace / 'build-state.json'
    if stage == 'inspect':
        saved = json.loads(state.read_bytes())
        frozen({root / name: digest for name, digest in saved['snapshot'].items()})
        stage_package(workspace, root, app, platform, key, batch, saved['old'], saved['tools'])
        return
    old, snapshot = prepare(root, app, batch['tag'])
    run('rustup', 'toolchain', 'install', '1.89.0', '--profile', 'minimal', '--target', target)
    env['RUSTUP_TOOLCHAIN'] = '1.89.0'
    check('host: ' + target in run('rustc', '-vV').splitlines(), 'target')
    run('pnpm', '--config.strict-dep-builds=false', 'install', '--frozen-lockfile')
    tools = {t: run(t, '--version') for t in ('node', 'pnpm', 'cargo', 'rustc')}
    tools['tauri'] = json.loads(Path('node_modules/@tauri-apps/cli/package.json').read_bytes())['version']
    check(tools['tauri'] == TAURI_CLI[app], 'installed CLI drift')
    if fmt == 'nsis':
        Path('webview.json').write_bytes(encode({'bundle': {'windows': {'webviewInstallMode': {'type': 'offlineInstaller'}}}}))
    frozen(snapshot)
    run(*command(platform))
    frozen(snapshot)
    with state.open('xb') as out:
        out.write(encode(dict(old=old, tools=tools, snapshot={str(p.relative_to(root)): h for p, h in snapshot.items()})))


def stage_package(workspace, root, app, platform, key, batch, old, tools):
    _, binary, product, identifier = APPS[app]
    _, target, fmt, ext = PLATFORMS[platform]
    pkg, = (root / 'src-tauri/target' / target / 'release/bundle' / fmt).glob('*.' + ext)
    check(pkg.is_file() and not pkg.is_symlink(), 'installer')
    folder = workspace / 'inspection'
    if fmt == 'nsis':
        meta = windows(pkg, folder, binary)
    elif fmt == 'dmg':
        meta = mac(pkg, folder, product, binary)
    else:
        meta = linux(pkg, folder, binary, product)
    meta.setdefault('identifier', identifier)
    data = pkg.read_bytes()
    rec = receipt(batch, key, int(os.environ['GITHUB_RUN_ATTEMPT']), data, dict(meta, declared=old, tools=tools))
    out = workspace / 'payload'
    out.mkdir()
    (out / filename(batch, key)).write_bytes(data)
    (out / 'receipt.json').write_bytes(encode(rec))


if __name__ == '__main__':
    if len(sys.argv) == 1:
        print('usage: build.py compile|inspect')
    elif sys.argv[1:] in (['compile'], ['inspect']):
        try:
            main(sys.argv[1])
        except Exception:
            sys.exit('{"error":"native build or inspection failed"}')
    else:
        sys.exit(2)
