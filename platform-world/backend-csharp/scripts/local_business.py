"""本机 JS 和 C# 联合启动。默认只读，显式日常模式仅供本人在交互终端选择。"""

import argparse
import os
import sys
import signal
import time
import socket
import subprocess
import json
import http.client
import resource
from pathlib import Path

# -I 不自动导入工作目录，只加载同目录的预检代码。
sys.path.insert(0, str(Path(__file__).resolve().parent))
from local_preflight import api, dll, home, fields, flag, check, backend

js = api.parent / "frontend-javascript"


def free(port):
    with socket.socket() as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(("127.0.0.1", port))


def wait_up(p, port):
    for i in range(100):
        if p.poll() is not None:
            raise RuntimeError
        try:
            with socket.create_connection(("127.0.0.1", port), 0.3):
                return
        except OSError:
            time.sleep(0.12)
    raise TimeoutError


def stopped(p):
    if p.poll() is None:
        os.killpg(p.pid, signal.SIGTERM)
        p.wait(timeout=10)


def deploy(data, home, daily=False):
    free(18108)
    args = ["dotnet", str(dll)]
    if daily:
        args.append("--local-mode=daily")
        data = json.dumps(dict(json.loads(data), daily=True)) + "\n"
    p = subprocess.Popen(
        args,
        env=backend(home),
        cwd=api,
        start_new_session=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        stdin=subprocess.PIPE,
        text=True,
    )
    try:
        p.stdin.write(data)
        p.stdin.close()
        wait_up(p, 18108)
        return p
    except BaseException:
        stopped(p)
        raise


def request(port, path, expect):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    try:
        conn.request("GET", path)
        if conn.getresponse().status != expect:
            raise RuntimeError
    finally:
        conn.close()


# 正式 vite.config.js 还显式 loadEnv，故同时禁用配置文件与自动环境加载。
# 仅复用开发所需 Vue、别名、Registry 校验与代理，避免加载其它 VITE_*。
VITE = r"""
import { createServer, resolveConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { loadRegistry } from './scripts/check-module-manifests.mjs'
import { parseRolePageAccess } from './src/config/pageAccess.js'
const root = process.cwd()
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('VITE_')))
parseRolePageAccess(env, await loadRegistry(root))
const target = 'http://127.0.0.1:18108'
const options = {
  root, configFile: false, envFile: false, plugins: [vue(), {
    name: 'local-page-access',
    configResolved(c) {
      if (c.server.host !== '127.0.0.1' || c.server.port !== 5190 || !c.server.strictPort ||
          c.server.proxy['/api'].target !== target || c.define.__PW_LOGIN_DEMO_ACCOUNTS__ !== false ||
          Object.keys(c.env).some(k => k.startsWith('VITE_'))) throw Error()
      Object.assign(c.env, env)
    }
  }],
  resolve: {alias: {'@': root + '/src'}},
  define: {__PW_LOGIN_DEMO_ACCOUNTS__: false},
  server: {host: '127.0.0.1', port: 5190, strictPort: true, open: false,
           fs: {allow: [root]}, proxy: {'/api': {target, changeOrigin: true}}}
}
if (process.argv[1] === 'check') await resolveConfig(options, 'serve')
else await (await createServer(options)).listen()
"""


def frontend():
    env = fields(
        "frontend-javascript",
        "VITE_SUPERVISOR_PAGE_ACCESS_JSON VITE_OPERATOR_PAGE_ACCESS_JSON VITE_SCHEDULING_ADOPTED",
    )
    for role in ("SUPERVISOR", "OPERATOR"):
        key = "VITE_" + role + "_PAGE_ACCESS_JSON"
        env[key] = json.dumps(json.loads(env.get(key, "[]")))
    env["VITE_SCHEDULING_ADOPTED"] = str(flag(env, "VITE_SCHEDULING_ADOPTED")).lower()

    env.update(
        PATH=os.environ["PATH"],
        HOME=os.environ["HOME"],
        VITE_API_BASE_URL="/api/v1",
        VITE_FRONTEND_MOCK_ENABLED="false",
        VITE_LOGIN_DEMO_ACCOUNTS_ENABLED="false",
    )
    return dict(
        args=["node", "--input-type=module", "-e", VITE],
        cwd=js,
        env=env,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("mode", choices=["check", "read-only", "daily"])
    if len(sys.argv) == 1:
        parser.print_help()
        return
    mode = parser.parse_args().mode
    if mode == "daily" and not sys.stdin.isatty():
        raise ValueError
    os.umask(0o077)
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    options = frontend()
    subprocess.run(
        **{**options, "args": options["args"] + ["check"]}, timeout=20, check=True
    )
    print("vite config ok", flush=True)
    data = check()
    if mode == "check":
        return
    children = []
    try:
        free(5190)
        children.append(deploy(data, home, mode == "daily"))
        request(18108, "/health", 200)
        children.append(subprocess.Popen(**options, start_new_session=True))
        wait_up(children[-1], 5190)
        request(5190, "/", 200)
        request(5190, "/api/v1/auth/me", 401)
        print(
            "ready",
            mode,
            "health=200 home=200 me=401",
            os.getpid(),
            *[p.pid for p in children],
            flush=True,
        )
        while all(p.poll() is None for p in children):
            time.sleep(1)
        raise RuntimeError
    finally:
        for p in reversed(children):
            stopped(p)


def stop(*_):
    raise KeyboardInterrupt


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGHUP, stop)
    try:
        main()
    except KeyboardInterrupt:
        pass
    except Exception as e:
        sys.exit("Local startup stopped: " + type(e).__name__)
