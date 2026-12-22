// ARCH-BE-026 B。仅对已登记的隔离进程运行，不读取个人配置，不记录请求体或会话。
// 临时前端副本、凭据、工作目录的准备方式见 --help。每种角色和每次登录均使用独立非持久上下文。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const [phase, mode, run] = process.argv.slice(2);
if (!phase || phase === '--help') {
    console.log(`从仓库根执行 node platform-world/backend-csharp/tests/scripts/be026-browser.cjs dev|qa swagger|pages|expiry RUN
RUN 为 1–3 位数字，写入测试每轮单独指定。必须先按批准的隔离步骤核对数据库与进程。
在 .local/ARCH-BE-026/<角色>/ 下准备 host/{pids,access}.json（与 be026_http.py 相同）和 ts、js 两套已按锁安装和构建的原版前端副本。
指定 NODE_PATH 指向独立 Playwright 所在的 node_modules，BE026_CHROME 指向 Chrome 可执行文件。
仅在 actions 模式运行，访问票有效期均为 900 秒。每个命令独立执行且不能与其他 Vite 占用冲突。
expiry 依次登录四组，停 Vite 后保留各自内存上下文，等最后一组自然过期再按原顺序验证，约需 16 分钟。
可在 expiry 输出 waiting 后执行其他验证，保持后端、密钥、角色与原会话不变。
完成历史和锁测试并恢复夹具后，分别执行 swagger 与 pages。pages 会写入四组样本，占用 31–70 槽，须预留。
各次提交失败后先查账，禁止自动重放。输出为脱敏 JSON Lines。结束后另核验数据库终态与进程清退。`);
    process.exit(0);
}
const report = (event, ...details) => console.log(JSON.stringify({ timestamp: Date.now(), event, details }));
const root = path.resolve('.local', 'ARCH-BE-026', phase);
const host = 'http://127.0.0.1:';
function file(name) {
    const input = path.join(root, 'host', name + '.json');
    assert.equal(fs.realpathSync(input), input);
    return JSON.parse(fs.readFileSync(input, 'utf8'));
}
const executablePath = process.env.BE026_CHROME;
const lanes = [
    { front: 'ts', port: 5193, target: 18026 },
    { front: 'js', port: 5192, target: 18108 },
    { front: 'ts', port: 5193, target: 18108 },
    { front: 'js', port: 5192, target: 18026 }
];
function listener(port) {
    const lines = execFileSync('lsof', ['-nP', '-iTCP:' + port, '-sTCP:LISTEN'], { encoding: 'utf8' }).trim().split('\n').slice(1);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes('127.0.0.1:' + port + ' '));
    const pid = lines[0].split(/\s+/)[1];
    const cwd = execFileSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { encoding: 'utf8' }).trim().split('\n').at(-1);
    assert.ok(cwd.startsWith('n' + root + '/'));
    return Number(pid);
}
function checkServers() {
    const ids = file('pids');
    assert.equal(listener(18108), ids.cs);
    assert.equal(listener(18026), ids.py);
}
function listening(port) {
    return new Promise(resolve => {
        const socket = net.connect(port, '127.0.0.1');
        socket.once('connect', () => { socket.end(); resolve(true); });
        socket.once('error', error => resolve(error.code !== 'ECONNREFUSED'));
    });
}
async function withVite({ front, port, target }, action) {
    checkServers();
    assert.equal(await listening(port), false);
    const cwd = path.join(root, front);
    assert.equal(fs.realpathSync(cwd), cwd);
    const env = { ...process.env, VITE_APP_PORT: String(port), VITE_PROXY_TARGET: host + target, VITE_API_BASE_URL: '/api/v1',
        VITE_FRONTEND_MOCK_ENABLED: 'false', VITE_LOGIN_DEMO_ACCOUNTS_ENABLED: 'false', VITE_OPEN_BROWSER: 'false',
        VITE_SUPERVISOR_PAGE_ACCESS_JSON: '["plan.list"]', VITE_OPERATOR_PAGE_ACCESS_JSON: '["plan.list"]' };
    assert.ok(!fs.readdirSync(cwd).some(n => n === '.env' || n.startsWith('.env.')));
    const child = spawn('pnpm', ['--config.verify-deps-before-run=false', 'dev', '--host', '127.0.0.1', '--strictPort'], { env, cwd, detached: true, stdio: 'ignore' });
    try {
        for (let i = 0; i < 100 && !await listening(port); i++) {
            assert.equal(child.exitCode, null);
            await sleep(150);
        }
        const pid = listener(port);
        assert.equal(Number(execFileSync('ps', ['-o', 'pgid=', '-p', String(pid)], { encoding: 'utf8' }).trim()), child.pid);
        const proxy = await fetch(host + port + '/api/v1/integration/task-field-configs?module=plan', { redirect: 'error' });
        const server = proxy.headers.get('server');
        assert.equal(proxy.status, 200);
        assert.match(server, target === 18108 ? /kestrel/i : /uvicorn/i);
        report('proxy', front, port, target, server);
        return await action();
    }
    finally {
        if (child.pid && child.exitCode === null && child.signalCode === null)
            process.kill(-child.pid, 'SIGINT');
        for (let i = 0; i < 40 && await listening(port); i++)
            await sleep(100);
        assert.equal(await listening(port), false);
        report('stopped', port);
    }
}
const waitFor = (p, path, method = 'GET') => p.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/' + path && r.request().method() === method);
async function check(p, path, method, op, status = 200) {
    const [r] = await Promise.all([waitFor(p, path, method), op()]);
    assert.equal(r.status(), status, path + ' status ' + r.status());
    return r.json();
}
function events(p, role) {
    p.setDefaultTimeout(12000);
    p.on('response', r => {
        const u = new URL(r.url());
        if (u.pathname.startsWith('/api/v1/'))
            report(role, r.request().method(), u.pathname, r.status());
    });
    p.on('pageerror', e => report(role, 'pageerror', e.name));
}
async function swagger(browser, origin, auth, taskNo) {
    const c = await browser.newContext(), p = await c.newPage();
    events(p, 'swagger');
    await p.goto(origin + '/docs');
    const tags = ['Task - Fields', 'Task - Fields - Integration', 'Plan', 'Plan - Integration'];
    await p.locator('.opblock-tag').first().waitFor();
    let count = 0;
    for (let tag of tags) {
        const section = p.locator('.opblock-tag-section').filter({ has: p.locator('h3[data-tag="' + tag + '"]') });
        await section.waitFor();
        const ops = section.locator('.opblock');
        if (!await ops.count())
            await section.locator('h3').click();
        const ids = await ops.evaluateAll(nodes => nodes.map(n => n.id));
        report(tag, ids);
        assert.equal(ids.length, [5, 1, 4, 3][tags.indexOf(tag)]);
        count += ids.length;
    }
    assert.equal(count, 13);
    assert.equal(await p.locator('.opblock-summary-path').filter({ hasText: /by-task\/|dispatch|actions/ }).count(), 0);
    async function execute(id, path, method, status, body, param) {
        const op = p.locator('.opblock[id$="-' + id + '"]');
        if (!await op.locator('.opblock-body').count())
            await op.locator('.opblock-summary-control').click();
        if (!await op.locator('button.execute').count())
            await op.locator('.try-out__btn').click();
        if (body)
            await op.locator('textarea.body-param__text').fill(JSON.stringify(body));
        if (param)
            await op.locator('tr[data-param-name="taskNo"] input').fill(param);
        if (path === 'task-field-configs')
            await op.locator('tr[data-param-name="module"] select').selectOption('plan');
        return check(p, path, method, () => op.locator('button.execute').click(), status);
    }
    const result = await execute('login_api_v1_auth_login_post', 'auth/login', 'POST', 200, { username: 'admin', password: auth.admin });
    assert.ok(result.data.accessToken);
    const open = () => p.locator('.auth-wrapper button.authorize').click();
    const close = () => p.locator('.modal-ux button.btn-done').click();
    await open();
    await p.locator('.modal-ux input').fill(result.data.accessToken);
    await p.locator('.modal-ux button.authorize').click();
    await close();
    const get = code => execute('get_fields_api_v1_task_field_configs_get', 'task-field-configs', 'GET', code);
    await get(200);
    const key = 'SWAGGER-' + taskNo;
    const save = (priority, status) => execute('save_plan_api_v1_plans_upsert_post', 'plans/upsert', 'POST', status, { taskNo: key, priority });
    assert.equal((await save(7, 200)).data.plan.taskNo, key);
    const read = async (integration) => execute(integration ? 'integration_plan_api_v1_integration_plans_by_task__taskNo__get' : 'plan_by_task_api_v1_plans_by_taskno__taskNo__get', (integration ? 'integration/' : '') + 'plans/by-taskno/' + key, 'GET', 200, null, key);
    assert.equal((await read(false)).data.priority, 7);
    assert.equal((await save(11, 422)).errorCode, 'task.invalid_request');
    await open();
    await p.locator('.modal-ux button').filter({ hasText: /Logout/i }).click();
    await close();
    await get(401);
    assert.equal((await read(true)).data.priority, 7);
    report('swagger passed', key);
    await c.close();
}
async function login(browser, role, origin, auth) {
    const c = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1680, height: 980 } });
    const p = await c.newPage();
    events(p, role);
    await p.goto(origin + '/login');
    await p.locator('[autocomplete="username"]').fill(role);
    await p.locator('[autocomplete="current-password"]').fill(auth[role]);
    const res = await check(p, 'auth/login', 'POST', () => p.locator('.login-btn').click());
    assert.equal(res.data.user.role, role);
    await p.waitForURL(url => url.pathname != '/login');
    await p.locator('.filter-form').waitFor();
    await p.waitForLoadState('networkidle');
    return p;
}
// 每一组合的任务号、字段名、槽位和页面地址独立。
async function pages(browser, origin, auth, group) {
    const name = 'be26g' + group + 'r' + run, taskNo = name.toUpperCase(), base = group * 10 + 21;
    const dialog = p => p.locator('.ant-modal:visible');
    const row = (p, name) => p.locator('.ant-table-row').filter({ hasText: name }).first();
    const fieldsPage = async (p, local) => {
        await check(p, 'task-field-configs', 'GET', () => p.goto(origin + '/plan/' + (local ? 'local' : 'shared') + '-fields'));
        await p.locator('.card-status-pill').waitFor();
        let filter = p.locator('.shared-filters input').first();
        await filter.fill(name);
        await filter.press('Enter');
    };
    const closeModal = p => dialog(p).waitFor({ state: 'hidden' });
    const confirm = p => dialog(p).locator('.ant-modal-footer button').last().click();
    const saveField = async (p, status = 200) => {
        const res = await check(p, 'task-field-configs', 'PUT', () => confirm(p), status);
        if (status === 200)
            await closeModal(p);
        else {
            assert.equal(res.errorCode, 'task.config_revision_conflict');
            await dialog(p).locator('.ant-alert').waitFor();
            await dialog(p).locator('.ant-modal-footer button').first().click();
            await closeModal(p);
        }
        return res;
    };
    async function addField(p, local, key, slot, live = false) {
        await p.locator('.shared-field-page .table-actions button').filter({ hasText: /新增字段|Add field/ }).click();
        const form = dialog(p).locator('.shared-field-form'), def = form.locator('.field-form-section').first();
        await def.locator('input[maxlength="64"]').fill(key);
        await def.locator('.ant-input-number-input').fill(String(slot));
        await def.locator('input[maxlength="128"]').first().fill(key);
        await def.locator('input[maxlength="128"]').last().fill(key + 'En');
        if (live === 'hidden') {
            await form.locator('.ant-checkbox-wrapper').first().click();
        }
        else if (live) {
            if (local) {
                await def.locator('.ant-select-selector').click();
                await p.locator('.ant-select-dropdown:visible .ant-select-item-option').nth(1).click();
            }
            for (let k of [0, 1, local ? 2 : 3, local ? 3 : 4])
                await form.locator('.ant-checkbox-wrapper').nth(k).click();
            await form.locator('.ant-input-number-input').nth(1).fill(local ? '9' : '2');
        }
        let res = await saveField(p);
        let f = res.data.fields.find(f => f.name === key);
        assert.equal(f.slotNo, slot);
        if (live === 'hidden') {
            assert.equal(f.planVisible, false);
            assert.equal(f.planEditable, false);
            assert.equal(f.enabled, true);
        }
        else if (live) {
            assert.equal(f.planVisible, true);
            assert.equal(f.planEditable, true);
            assert.equal(f.type, local ? 'number' : 'string');
        }
        await row(p, key).waitFor();
    }
    async function editField(p, key, label) {
        await row(p, key).locator('.row-actions button').first().click();
        await dialog(p).locator('input[maxlength="128"]').first().fill(label);
    }
    async function remove(p, key, status = 200) {
        await row(p, key).locator('.row-actions button').last().click();
        let res = await check(p, 'task-field-configs/delete', 'POST', () => confirm(p), status);
        if (status === 409) {
            assert.equal(res.errorCode, 'task.field_in_use');
            await dialog(p).locator('.ant-alert').waitFor();
            await dialog(p).locator('.ant-modal-footer button').first().click();
        }
        else
            assert.equal(res.data.name, key);
        await closeModal(p);
    }
    async function fields(p, local) {
        const key = name + (local ? 'L' : 'S'), slot = base + (local ? 5 : 0);
        report('fields', key, slot);
        await fieldsPage(p, local);
        await addField(p, local, key, slot, true);
        const second = await login(browser, 'admin', origin, auth);
        await fieldsPage(second, local);
        await editField(second, key, key + 'Stale');
        await editField(p, key, key + 'New');
        await saveField(p);
        await saveField(second, 409);
        await second.context().close();
        for (let n = 1; n <= 3; n++)
            await addField(p, local, key + n, slot + n);
        await remove(p, key + 1);
        for (let n of [2, 3])
            await row(p, key + n).locator('.ant-checkbox-wrapper').click();
        await p.locator('.pw-list-toolbar button').filter({ hasText: /批量删除|Batch delete/ }).click();
        const batch = await check(p, 'task-field-configs/' + (local ? 'local/' : '') + 'batch-delete', 'POST', () => confirm(p));
        assert.deepEqual(batch.data.deleted.map(x => x.name), [key + 2, key + 3]);
        await closeModal(p);
        if (local)
            await addField(p, true, name + 'Hidden', slot + 4, 'hidden');
        report('field operations passed', key);
    }
    async function direct(p, method, path, body, status) {
        const result = await p.evaluate(async ({ method, path, body }) => {
            const r = await fetch('/api/v1/' + path, { method, headers: { Authorization: 'Bearer ' + localStorage.getItem('token'), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            return [r.status, (await r.json()).errorCode];
        }, { method, path, body });
        assert.equal(result[0], status);
        if (status === 403)
            assert.equal(result[1], 'task.forbidden');
    }
    async function plan(p, role) {
        const admin = role === 'admin', write = role !== 'operator', key = taskNo + (admin ? 'A' : 'S');
        const [list, config] = await Promise.all([waitFor(p, 'plans'), waitFor(p, 'task-field-configs'), p.goto(origin + '/plan/list')]);
        assert.equal(list.status(), 200);
        assert.equal(config.status(), 200);
        await p.locator('th').filter({ hasText: name + 'LNew' }).first().waitFor();
        const headers = await p.locator('th').allTextContents();
        const a = headers.findIndex(x => x.includes(name + 'SNew')), b = headers.findIndex(x => x.includes(name + 'LNew'));
        assert.ok(a >= 0 && a < b);
        assert.ok(!headers.some(x => x.includes(name + 'Hidden')));
        const newButton = p.locator('button').filter({ hasText: /新建计划|New plan/ });
        if (write) {
            await newButton.click();
            const form = dialog(p);
            await form.locator('.detail-section input').first().fill(key);
            const input = kind => form.locator('.ant-form-item').filter({ hasText: name + kind + 'New' }).locator('input').first();
            assert.ok(await form.locator('.ant-form-item').filter({ hasText: name + 'Hidden' }).locator('input').isDisabled());
            await input('S').fill('alpha');
            await input('L').fill('12.34567');
            await form.locator('textarea').fill('created');
            let created = await check(p, 'plans/upsert', 'POST', () => confirm(p));
            assert.equal(created.data.outcome, 'created');
            assert.equal(created.data.plan.items[name + 'S'], 'alpha');
            assert.equal(Number(created.data.plan.items[name + 'L']), 12.34567);
            await closeModal(p);
            await row(p, key).locator('.row-actions button').last().click();
            await form.locator('textarea').fill('edited');
            let edited = await check(p, 'plans/upsert', 'POST', () => confirm(p));
            assert.equal(edited.data.outcome, 'updated');
            await closeModal(p);
        }
        else {
            assert.equal(await newButton.count(), 0);
            assert.equal(await row(p, key).locator('.row-actions button').count(), 1);
            await direct(p, 'POST', 'plans/upsert', { taskNo: key, remark: 'forbidden' }, 403);
        }
        await p.locator('.filter-keywords input').first().fill(key);
        const result = await check(p, 'plans', 'GET', () => p.locator('.filter-actions button').first().click());
        assert.equal(result.data.total, 1);
        const id = result.data.items[0].id;
        assert.equal(result.data.items[0].remark, 'edited');
        const [detail, cfg] = await Promise.all([waitFor(p, 'plans/' + id), waitFor(p, 'task-field-configs'), row(p, key).locator('.task-row-detail').click()]);
        assert.equal(detail.status(), 200);
        assert.equal(cfg.status(), 200);
        for (let value of ['edited', 'alpha', '12.34567'])
            await dialog(p).locator('dd').filter({ hasText: value }).first().waitFor();
        await confirm(p);
        await closeModal(p);
        await p.locator('.pw-pagination .ant-select-selector').click();
        const page = await check(p, 'plans', 'GET', () => p.locator('.ant-select-dropdown:visible .ant-select-item-option').first().click());
        assert.equal(page.data.pageSize, 10);
        if (!admin) {
            await direct(p, 'PUT', 'task-field-configs', { module: 'plan', configRevision: '1', changes: [] }, 403);
            for (let path of ['shared-fields', 'local-fields']) {
                await p.goto(origin + '/plan/' + path);
                await p.waitForURL(origin + '/plan/list');
                await p.locator('.filter-form').waitFor();
                await p.waitForLoadState('networkidle');
                assert.equal(await p.locator('.shared-field-page').count(), 0);
            }
        }
        report('plan passed', key, role);
    }
    const p = await login(browser, 'admin', origin, auth);
    for (let local of [false, true])
        await fields(p, local);
    await plan(p, 'admin');
    for (let local of [false, true]) {
        await fieldsPage(p, local);
        await remove(p, name + (local ? 'L' : 'S'), 409);
    }
    await p.context().close();
    for (let role of ['supervisor', 'operator']) {
        const r = await login(browser, role, origin, auth);
        await plan(r, role);
        await r.context().close();
    }
    report('group passed', group, taskNo);
}
// 页面关闭后 Vite 热更新不会触发串端重载，只有浏览器内存上下文保留原站的凭据。
async function arm(browser, origin, auth) {
    const p = await login(browser, 'operator', origin, auth);
    const context = p.context();
    await p.close();
    return context;
}
async function expired(context, origin) {
    const p = await context.newPage();
    events(p, 'expired');
    const [r] = await Promise.all([waitFor(p, 'auth/me'), p.goto(origin + '/plan/list').catch(() => { })]);
    assert.equal(r.status(), 401);
    await p.waitForURL(origin + '/login');
    await p.locator('.login-btn').waitFor();
    assert.ok(await p.evaluate(() => !localStorage.getItem('token')));
    report('expired login verified', origin);
    await context.close();
}
async function main() {
    assert.ok(['dev', 'qa'].includes(phase) && ['swagger', 'pages', 'expiry'].includes(mode) && /^\d{1,3}$/.test(run));
    assert.equal(process.argv.length, 5);
    assert.equal(fs.realpathSync(path.join(root, 'host')), path.join(root, 'host'));
    assert.ok(path.isAbsolute(executablePath));
    const home = path.join(root, 'browser');
    fs.mkdirSync(home, { recursive: true, mode: 0o700 });
    assert.equal(fs.realpathSync(home), home);
    for (const key of ['HOME', 'TMPDIR', 'XDG_CACHE_HOME', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME']) {
        const dir = path.join(home, key);
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        assert.equal(fs.realpathSync(dir), dir);
        process.env[key] = dir;
    }
    checkServers();
    const auth = file('access');
    assert.ok(['admin', 'supervisor', 'operator'].every(key => typeof auth[key] === 'string' && auth[key].length >= 6 && auth[key].length <= 20));
    const { chromium } = require('playwright');
    const browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
    try {
        if (mode === 'swagger') {
            await swagger(browser, host + 18108, auth, 'BE26G2R' + run);
            return;
        }
        const contexts = [];
        for (const [index, lane] of lanes.entries()) {
            const origin = host + lane.port;
            await withVite(lane, async () => {
                if (mode === 'pages')
                    await pages(browser, origin, auth, index + 1);
                else
                    contexts.push(await arm(browser, origin, auth));
            });
        }
        if (mode === 'expiry') {
            report('waiting', 906);
            await sleep(906000);
            for (const [index, lane] of lanes.entries())
                await withVite(lane, () => expired(contexts[index], host + lane.port));
        }
    }
    finally {
        await browser.close();
    }
}
main().catch(error => {
    // 禁止输出 Playwright 调用记录、页面正文和异常原文，登录控件可能包含合成凭据。
    const lines = Array.from(error.stack.matchAll(/be026-browser\.cjs:(\d+):/g), m => Number(m[1]));
    report('failure', error.name, lines);
    process.exitCode = 1;
});
