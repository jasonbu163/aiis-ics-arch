// 全量隔离宿主的文档并发回归。仅发送无票 GET，不启停进程，不读取数据库配置。
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');

async function main() {
    const [phase, pid] = process.argv.slice(2);
    if (!phase || phase === '--help') {
        console.log('仓库根执行 node platform-world/backend-csharp/tests/scripts/be028-openapi.cjs dev|qa PID');
        console.log('仅适用于已核准的全量发布副本。先确认隔离目标、进程登记和唯一回环监听。需要 lsof。');
        return;
    }
    assert.equal(process.argv.length, 4);
    assert.ok(['dev', 'qa'].includes(phase) && /^[1-9]\d*$/.test(pid));
    const port = phase === 'dev' ? 18128 : 18129;
    const host = '127.0.0.1:' + port;
    const root = path.resolve('.local', 'ARCH-BE-028', phase);
    assert.equal(fs.realpathSync(root), root);
    const lsof = (...args) => execFileSync('lsof', args, { encoding: 'utf8' }).trim().split('\n');
    function verify() {
        const rows = lsof('-nP', '-iTCP:' + port, '-sTCP:LISTEN');
        assert.equal(rows.length, 2);
        assert.equal(rows[1].split(/\s+/)[1], pid);
        assert.ok(rows[1].includes(' ' + host + ' '));
        const cwd = lsof('-a', '-p', pid, '-d', 'cwd', '-Fn').at(-1);
        assert.ok(cwd.startsWith('n' + root + '/') && cwd.endsWith('/publish'));
    }
    const routes = ['/openapi.json', '/openapi/v1.json', '/OPENAPI.json',
        '/OPENAPI/v1.json', '/openapi/v1.json/', '/OpenAPI/v1.json/'];
    async function read(route, signal = AbortSignal.timeout(30000)) {
        const response = await fetch('http://' + host + route, { signal, redirect: 'error' });
        assert.equal(response.status, 200);
        return response.json();
    }
    verify();
    const baseline = await read(routes[0]);
    assert.equal(Object.values(baseline.paths).flatMap(Object.values).length, 240);
    assert.equal(baseline.tags.length, 54);
    const same = async route => assert.deepEqual(await read(route), baseline);
    for (let i = 0; i < 3; i++) await Promise.all(routes.map(same));
    const controllers = routes.map(() => new AbortController());
    const pending = Promise.allSettled(routes.map((route, index) => read(route, controllers[index].signal)));
    await sleep(5);
    controllers.forEach(controller => controller.abort());
    const results = await pending;
    for (const result of results) {
        if (result.status === 'fulfilled') assert.deepEqual(result.value, baseline);
        else assert.equal(result.reason.name, 'AbortError');
    }
    const cancelled = results.filter(result => result.status === 'rejected').length;
    assert.ok(cancelled > 0);
    await read('/health');
    await Promise.all(routes.map(same));
    verify();
    console.log(JSON.stringify({ phase, pid, documents: 24, cancelled, operations: 240, groups: 54 }));
}
main().catch(error => {
    console.error('OpenAPI 并发核验失败', error.name, error.stack?.match(/be028-openapi\.cjs:\d+/g));
    process.exitCode = 1;
});
