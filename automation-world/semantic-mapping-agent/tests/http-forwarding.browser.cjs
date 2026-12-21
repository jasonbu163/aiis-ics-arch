// Run as an async (page, baseURL) Playwright callback against local Vite. IPC and OpenAPI are fixtures.
async (page, baseURL) => {
  const expect = (ok, message) => { if (!ok) throw new Error(message); };
  const origin = new URL(baseURL).origin;
  const endpoint = "http://fixture.invalid:18081";
  const time = "2026-11-24T16:30:01.000+08:00";
  const fullText = "Long fixture preview for the scrolling body. ".repeat(320);
  const operation = {
    openapi: "3.0.3",
    info: { title: "SMA fixture", version: "1.0" },
    paths: {
      "/collect-new": { get: { summary: "Fixture GET operation", operationId: "fixture-get", responses: { 200: { description: "OK" } } } },
      "/post-new": { post: { summary: "Fixture POST operation", operationId: "fixture-post", responses: { 200: { description: "OK" } } } },
    },
  };
  const unexpected = [];
  await page.route("**/*", route => {
    const address = new URL(route.request().url());
    if (address.origin === endpoint && address.pathname === "/openapi.json") {
      return route.fulfill({ json: operation, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    if (address.origin === origin) return route.fallback();
    unexpected.push(address.origin);
    return route.abort();
  });
  await page.addInitScript(({ endpoint, time, fullText }) => {
    localStorage.setItem("sma.locale", "en-US");
    localStorage.setItem("sma.theme", "light");
    localStorage.setItem("sma.table-widths.v1.http-sources", JSON.stringify({ name: 220 }));
    const point = { pointKey: "temperature", name: "Fixture temperature", path: "/temperature", dataType: "number" };
    const reading = { pointKey: point.pointKey, value: 0, quality: "good", observedAt: time, sampleId: "sample-8", errorCode: null };
    const source = { id: "httpSources:source", sourceKey: "source", name: "Fixture source", url: `${endpoint}/latest`, query: {}, enabled: true, intervalMs: 1000, timeoutMs: 500, points: [point] };
    const target = { id: "targetApis:target", apiKey: "target", name: "Fixture target", url: `${endpoint}/push`, path: "/push", httpMethod: "POST", timeoutMs: 500, enabled: true, schemaSource: "manual", originType: "manual", originMaterialKey: null, operationId: null, bodyTemplate: { v: null }, parameterSchema: [{ parameterKey: "body:v", location: "body", name: "v", jsonPath: "v", dataType: "integer", required: true }], idempotencySupported: false, rowVersion: null, createdAt: time, updatedAt: time };
    const rule = { id: "mappingValueRules:valid", valueRuleKey: "valid", name: "Fixture rule", dataType: "number", values: [0, 900], originSourceKey: source.sourceKey, originFactName: point.pointKey, enabled: true, rowVersion: null, createdAt: time, updatedAt: time };
    const mapping = { id: "mappings:line", mappingKey: "line", name: "Fixture mapping", targetApiKey: target.apiKey, targetApiId: target.id, intervalMs: 4000, maxAgeMs: 20000, enabled: true, bindings: { "body:v": { kind: "constant", value: 0, sourceKey: null, factName: null, valueRuleKey: null } }, createdAt: time, updatedAt: time, rowVersion: null };
    const limits = { getConcurrency: 4, getQueue: 6, postConcurrency: 5, postQueue: 8, perTargetConcurrency: 2 };
    let snapshot = { schemaVersion: 1, revision: 3, updatedAt: time, document: { connection: { scheme: "http", host: "fixture.invalid", port: 18081 }, catalog: [], materials: [], sourceMetadata: [], targetApis: [target], mappingValueRules: [rule], mappings: [mapping], httpSources: [source], runtimeLimits: limits } };
    const lane = { phase: "stopped", active: 0, inFlight: 0, queued: 0, completed: 0, failed: 0, blocked: 0, timedOut: 0, unknown: 0, saturated: 0, skipped: 0, discarded: 0, peakInFlight: 0, peakQueued: 0, targetInFlight: {}, targetPeakInFlight: {}, limits: { concurrency: 4, queue: 6, perTarget: 2 } };
    const status = { get: { ...lane }, post: { ...lane }, mappings: {}, lastUnknown: {}, startupError: null, waitingForStartup: false, startupWaiting: {} };
    let preferences = { get: false, post: false };
    const calls = [];
    let activeToken = "";
    let sequences = 0;
    let lastExport = null;
    window.__smaFixture = { calls, status, exportBytes: () => lastExport, rejectStartupSave: false };
    window.__TAURI_INTERNALS__ = { invoke: async (command, args) => {
      const data = args ?? {};
      calls.push({ command, data: command === "save_collection_fact_file" ? { fileName: data.fileName } : structuredClone(data) });
      switch (command) {
        case "load_app_defaults": return { backendBaseUrl: endpoint, configurationSource: "browser-fixture" };
        case "load_local_configuration": return structuredClone(snapshot);
        case "acquisition_options": return { items: [{ plcId: "fixture-plc", dbNumbers: [21, 22] }] };
        case "sma_latest_sources": return [{ sourceKey: source.sourceKey, lastAttemptAt: time, lastErrorCode: null, fromPreviousSession: false, snapshot: { sourceKey: source.sourceKey, version: 8, collectedAt: time, points: [reading] } }];
        case "sma_test_source": return { sourceKey: data.sourceKey, httpStatus: 200, response: { temperature: 0 }, points: [reading], errorCode: null };
        case "sma_load_http_startup": return structuredClone(preferences);
        case "sma_save_http_startup": {
          if (window.__smaFixture.rejectStartupSave) throw "SMA_HTTP_AUTOSTART_WRITE_FAILED";
          preferences = structuredClone(data.preferences);
          return structuredClone(preferences);
        }
        case "sma_runtime_status": return structuredClone(status);
        case "sma_start_runtime": case "sma_stop_runtime": {
          status[data.side].phase = command === "sma_start_runtime" ? "running" : "stopped";
          return structuredClone(status[data.side]);
        }
        case "sma_preview_mapping": {
          activeToken = `preview-${++sequences}`;
          const observed = {
            ...reading, value: -0,
            acquisition: { historyId: "17", configRevision: "daa-v5", pointId: "plc-reading", dataType: "LREAL", reason: null, numberText: "-0" },
          };
          return { token: activeToken, revision: snapshot.revision,
            request: { method: "POST", url: target.url, headers: [], body: { renamed: -0 }, bodyText: '{\n  "renamed": -0.0\n}' },
            sources: [{ sourceKey: "history-source", version: 9, collectedAt: time, points: [observed] }], diagnostics: [] };
        }
        case "sma_preview_target": {
          activeToken = `preview-${++sequences}`;
          return { token: activeToken, revision: snapshot.revision, request: { method: "POST", url: target.url, headers: [], body: { v: 0, text: fullText } }, sources: [{ sourceKey: source.sourceKey, version: 8, collectedAt: time, points: [reading] }], diagnostics: [] };
        }
        case "sma_cancel_post": if (activeToken === data.token) activeToken = ""; return undefined;
        case "sma_confirm_post": {
          if (!activeToken || data.token !== activeToken) throw "SMA_HTTP_PREVIEW_REQUIRED";
          activeToken = "";
          return { status: "http_succeeded", runId: "single-fixture", httpStatus: 200, finishedAt: time, sources: [], diagnostics: [], response: { code: 200 } };
        }
        case "change_local_configuration": {
          if (data.expectedRevision !== snapshot.revision) throw "SMA_CONFIGURATION_CONFLICT";
          const entry = data.intent;
          if (entry.kind === "upsert") {
            const key = { httpSources: "sourceKey", targetApis: "apiKey", mappingValueRules: "valueRuleKey", mappings: "mappingKey" }[entry.resource];
            const stored = { ...entry.payload, id: entry.id ?? `${entry.resource}:${entry.payload[key]}`, createdAt: time, updatedAt: time, rowVersion: null };
            snapshot.document[entry.resource] = [...snapshot.document[entry.resource].filter(item => item.id !== stored.id), stored];
            snapshot.revision++;
          }
          return structuredClone(snapshot);
        }
        case "save_collection_fact_file": lastExport = data.contents; return true;
        case "preview_local_configuration": return { token: "import-fixture", expectedRevision: snapshot.revision, createdKeys: ["httpSources:new"], updatedKeys: [], unchangedKeys: [], deletedKeys: [], errors: [], conflictKeys: [] };
        case "apply_local_configuration": snapshot.revision++; return structuredClone(snapshot);
        default: throw new Error(`Unexpected SMA browser fixture call ${command}`);
      }
    } };
  }, { endpoint, time, fullText });

  const nav = id => page.locator(`[data-navigation-id="${id}"]`);
  const showing = () => page.getByRole("dialog", { exact: true });
  const by = (name, host = page) => host.getByRole("button", { name, exact: true });
  const callsOf = command => page.evaluate(name => window.__smaFixture.calls.filter(call => call.command === name), command);
  const go = async (group, leaf) => {
    const entry = nav(leaf);
    if (!await entry.isVisible()) await nav(group).locator(".el-sub-menu__title").click();
    await entry.click();
    expect(await entry.getAttribute("aria-current") === "page", `navigation failed for ${leaf}`);
  };
  const overlay = async dialog => {
    await page.mouse.click(8, 8);
    await dialog.waitFor({ state: "hidden" });
  };
  const fits = async dialog => {
    await dialog.evaluate(async wrapper => {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const root = wrapper.closest(".el-overlay") ?? wrapper;
      await Promise.allSettled(root.getAnimations({ subtree: true }).filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
    });
    const box = await dialog.locator(".el-dialog").boundingBox();
    const footer = await dialog.locator(".el-dialog__footer").boundingBox();
    const screen = page.viewportSize();
    expect(box && box.x >= 0 && box.x + box.width <= screen.width + 1 && box.y >= 0, "dialog clipped at viewport");
    expect(footer && footer.y + footer.height <= screen.height + 1, "dialog footer outside viewport");
  };
  const checkHistoryPreview = async (open, title, configRevision) => {
    await go("mappings-group", "mappings");
    await by(open).click();
    const dialog = page.getByRole("dialog", { name: title });
    const body = dialog.locator("pre.http-code");
    await body.waitFor();
    expect((await body.textContent()).includes('"renamed": -0.0'), "native preview JSON lost the negative-zero text");
    await dialog.locator("summary").filter({ hasText: "history-source" }).click();
    await dialog.getByText("LREAL · plc-reading", { exact: true }).waitFor();
    await dialog.getByText("-0", { exact: true }).waitFor();
    await dialog.getByText(configRevision + " daa-v5", { exact: true }).waitFor();
    await dialog.getByText("sample-8", { exact: false }).first().waitFor();
    await fits(dialog);
    await overlay(dialog);
  };
  const fromOpenApi = async (path, stableId, title) => {
    await by("Add from OpenAPI").click();
    const picker = page.getByRole("dialog", { name: "Select OpenAPI operation" });
    await by("Read saved connection", picker).click();
    const option = picker.locator("option").filter({ hasText: path });
    await option.waitFor({ state: "attached" });
    await picker.locator("select").selectOption(await option.getAttribute("value"));
    await by("Use operation", picker).click();
    const editor = page.getByRole("dialog", { name: title });
    await editor.getByLabel("Stable ID").fill(stableId);
    await by("Save", editor).click();
    await editor.waitFor({ state: "hidden" });
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseURL);
  for (const [group, id] of [
    ["workbench-group", "connection"], ["workbench-group", "configuration"], ["workbench-group", "runtime"],
    ["facts-group", "fact-sources"], ["facts-group", "fact-points"], ["interfaces-group", "target-apis"],
    ["mappings-group", "value-rules"], ["mappings-group", "mappings"],
  ]) await go(group, id);
  expect((await callsOf("sma_start_runtime")).length === 0, "navigation started runtime");

  await go("facts-group", "fact-sources");
  await by("Test GET").click();
  const getResult = page.getByRole("dialog", { name: "GET test result" });
  await getResult.getByText("HTTP status 200", { exact: true }).waitFor();
  await getResult.getByRole("cell", { name: "temperature", exact: true }).waitFor();
  await overlay(getResult);
  const label = page.getByRole("table", { name: "Fact sources" }).getByRole("columnheader", { name: "Name" });
  const handle = label.locator(".sma-column-resizer");
  const start = await handle.boundingBox();
  expect(start, "no draggable source column");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + 38, start.y + start.height / 2, { steps: 4 });
  await page.mouse.up();
  const width = await page.evaluate(() => JSON.parse(localStorage.getItem("sma.table-widths.v1.http-sources")).name);
  expect(width > 220, "column width did not persist after dragging");

  await by("Add manually").click();
  const sourceDialog = page.getByRole("dialog", { name: "Add GET source" });
  await sourceDialog.getByLabel("Stable ID").fill("fixture-manual");
  await sourceDialog.getByLabel("Name", { exact: true }).fill("Manual GET fixture");
  await sourceDialog.getByLabel("Full HTTP(S) URL").fill(`${endpoint}/manual`);
  await by("Save", sourceDialog).click();
  await page.getByText("Manual GET fixture", { exact: true }).waitFor();
  await by("Add manually").click();
  await sourceDialog.getByLabel("Stable ID").fill("fixture-history");
  await sourceDialog.getByLabel("Name", { exact: true }).fill("History GET fixture");
  await sourceDialog.getByLabel("History record ID").fill("17");
  await by("Use history detail", sourceDialog).click();
  const fullSample = sourceDialog.getByLabel("Request full sample", { exact: false });
  expect(!await fullSample.isChecked(), "legacy source defaults must be preserved");
  await fullSample.check();
  await by("Save", sourceDialog).click();
  const historical = page.getByRole("row").filter({ hasText: "History GET fixture" });
  await historical.waitFor();
  const savedHistory = (await callsOf("change_local_configuration")).at(-1).data.intent.payload;
  expect(savedHistory.query.fullSample === "true" && savedHistory.acquisitionHistoryId === "17" && savedHistory.responsePath === "/data"
    && savedHistory.url.endsWith("/api/v1/acquisition-data/history/17"), "explicit history mode was not saved");
  await by("Edit", historical).click();
  const historyEditor = page.getByRole("dialog", { name: "Edit GET source" });
  expect(await historyEditor.getByLabel("History record ID", { exact: true }).inputValue() === "17", "reopening lost the selected history ID");
  expect(await historyEditor.getByLabel("Request full sample").isChecked(), "full mode lost on reopen");
  await overlay(historyEditor);
  await by("Switch to Chinese").click();
  await by("编辑", historical).click();
  expect(await showing().getByLabel("请求完整样本").isChecked(), "Chinese full sample mode");
  await overlay(showing());
  await by("切换为英文").click();
  await fromOpenApi("/collect-new", "fixture-open-get", "Add GET source");
  await page.getByText("Fixture GET operation", { exact: true }).waitFor();
  await checkHistoryPreview("Test mapping", "Preview POST", "Acquisition config revision");

  await go("interfaces-group", "target-apis");
  await by("Test POST").click();
  const preview = page.getByRole("dialog", { name: "Preview POST" });
  await preview.locator("input").first().fill("0");
  await by("Preview", preview).click();
  await by("Confirm and send once", preview).waitFor();
  await fits(preview);
  await overlay(preview);
  expect((await callsOf("sma_confirm_post")).length === 0, "test GET, preview or backdrop sent POST");

  await by("Test POST").click();
  await preview.locator("input").first().fill("0");
  await by("Preview", preview).click();
  await by("Confirm and send once", preview).press("Enter");
  await preview.getByText("single-fixture", { exact: true }).waitFor();
  expect((await callsOf("sma_confirm_post")).length === 1, "expected exactly one test confirmation");
  await by("Close", preview).click();
  await by("Add manually").click();
  const targetEditor = page.getByRole("dialog", { name: "Add POST target" });
  await targetEditor.getByLabel("Stable ID").fill("fixture-manual-post");
  await targetEditor.getByLabel("Name", { exact: true }).fill("Manual target fixture");
  await targetEditor.getByLabel("Full HTTP(S) URL").fill(`${endpoint}/manual-post`);
  await by("Save", targetEditor).click();
  await page.getByText("Manual target fixture", { exact: true }).waitFor();
  await fromOpenApi("/post-new", "fixture-open-post", "Add POST target");
  await page.getByText("Fixture POST operation", { exact: true }).waitFor();

  await go("workbench-group", "runtime");
  const switches = page.getByRole("switch");
  const getPrefs = switches.nth(0);
  const postPrefs = switches.nth(1);
  const togglePreference = i => page.locator(".http-runtime-startup .el-switch__core").nth(i).click();
  const layout = async () => {
    expect(await switches.count() === 2, "both runtime cards need a startup switch");
    const root = page.locator(".http-runtime-side");
    for (let i = 0; i < 2; i++) {
      const card = root.nth(i);
      const controls = await card.locator(".console-card__header").boundingBox();
      const setting = await card.locator(".http-runtime-startup").boundingBox();
      const toggle = await switches.nth(i).boundingBox();
      const metrics = await card.locator(".http-runtime-metrics").first().boundingBox();
      expect(controls && setting && toggle && metrics && controls.y + controls.height <= setting.y
        && setting.y + setting.height <= metrics.y && toggle.x >= setting.x + setting.width / 2,
      "runtime card places startup between title and metrics with the switch on the right");
    }
  };
  await getPrefs.waitFor();
  await layout();
  expect(await page.getByText("HTTP enabled", { exact: true }).count() === 0, "retired topbar capability badge");
  expect(await page.getByText("HTTP off", { exact: true }).count() === 0, "retired topbar capability badge");
  expect(await page.getByText("Simulate reopening", { exact: true }).count() === 0, "preview simulation control");
  expect(await postPrefs.isDisabled(), "POST preference must depend on GET");
  await togglePreference(0);
  await togglePreference(1);
  expect(await postPrefs.isChecked(), "valid POST preference was not saved");
  await togglePreference(0);
  expect(await postPrefs.isDisabled() && !(await postPrefs.isChecked()), "disabling GET did not clear POST");
  const saved = await callsOf("sma_save_http_startup");
  expect(JSON.stringify(saved.map(call => call.data.preferences)) === JSON.stringify([
    { get: true, post: false }, { get: true, post: true }, { get: false, post: false },
  ]), "unexpected preference mutation");
  await page.evaluate(() => { window.__smaFixture.rejectStartupSave = true; });
  await togglePreference(0);
  await page.getByRole("alert").filter({ hasText: "SMA_HTTP_AUTOSTART_WRITE_FAILED" }).waitFor();
  expect(!(await getPrefs.isChecked()), "failed save displayed an unsaved preference");
  await page.evaluate(() => { window.__smaFixture.rejectStartupSave = false; });
  await by("Refresh").click();
  await go("workbench-group", "connection");
  await go("workbench-group", "runtime");
  await getPrefs.waitFor();
  expect((await callsOf("sma_start_runtime")).length === 0, "changing preferences or remounting started the scheduler");
  await page.evaluate(() => {
    const state = window.__smaFixture.status;
    state.post.phase = "running";
    state.waitingForStartup = true;
    state.startupWaiting["mappings:line"] = [{ sourceKey: "source-b", parameterKey: "body:v", errorCode: "SMA_HTTP_SNAPSHOT_MISSING" }];
  });
  await page.getByText("source-b · body:v", { exact: false }).waitFor();
  expect(await page.getByText("Waiting for new snapshots", { exact: true }).count() === 2, "wait missing from card or mapping line");
  await by("Stop delivery").click();
  await by("Start acquisition").click();
  await by("Stop acquisition").waitFor();
  expect((await callsOf("sma_start_runtime")).map(call => call.data.side).join() === "get", "collection also started delivery");
  await by("Start delivery").click();
  await by("Stop delivery").waitFor();
  await by("Stop acquisition").click();
  await by("Stop delivery").click();

  await go("workbench-group", "configuration");
  await by("Select all").click();
  await by("Export JSON").click();
  await page.getByText("Configuration file saved.").waitFor();
  const bytes = await page.evaluate(() => window.__smaFixture.exportBytes());
  await page.locator("input[accept='.json,.xlsx']").setInputFiles({ name: "fixture.json", mimeType: "application/json", buffer: Buffer.from(bytes) });
  const review = page.getByRole("dialog", { name: "Review configuration import" });
  await review.getByText("httpSources:new", { exact: true }).waitFor();
  await fits(review);
  await overlay(review);
  expect((await callsOf("apply_local_configuration")).length === 0, "backdrop applied configuration");

  await page.setViewportSize({ width: 1024, height: 768 });
  await by("Switch to dark mode").click();
  await by("Switch to Chinese").click();
  expect(await page.locator("#sma-overlays").getAttribute("data-aw-theme") === "dark", "dialogs did not switch theme");
  await go("workbench-group", "runtime");
  await getPrefs.waitFor();
  await layout();
  expect(await page.getByText("下次打开时自动启动", { exact: true }).count() === 2, "Chinese startup labels");
  expect(await page.getByText("HTTP 已启用", { exact: true }).count() === 0, "retired Chinese topbar badge");
  await checkHistoryPreview("测试此映射", "预览 POST", "采集配置版本");
  await go("mappings-group", "value-rules");
  await by("编辑").click();
  const ruleEditor = showing();
  await ruleEditor.waitFor();
  await fits(ruleEditor);
  await page.keyboard.press("Escape");
  await ruleEditor.waitFor({ state: "hidden" });
  await go("interfaces-group", "target-apis");
  const fixtureTarget = page.getByRole("row").filter({ hasText: "Fixture target" });
  await by("测试 POST", fixtureTarget).click();
  const chinese = page.getByRole("dialog", { name: "预览 POST" });
  await chinese.locator("input").first().fill("0");
  await by("预览", chinese).click();
  await by("确认发送一次", chinese).waitFor();
  await fits(chinese);
  const scroll = await chinese.locator(".el-dialog__body").evaluate(body => ({ height: body.clientHeight, overflow: getComputedStyle(body).overflowY }));
  expect(scroll.height > 0 && ["scroll", "auto"].includes(scroll.overflow), "dialog body does not scroll independently");
  await overlay(chinese);
  for (const [width, height, theme] of [[1440, 900, "dark"], [1024, 768, "light"]]) {
    await page.setViewportSize({ width, height });
    if (theme === "light") await by("切换为亮色").click();
    await go("workbench-group", "runtime");
    await getPrefs.waitFor();
    await layout();
    await go("interfaces-group", "target-apis");
    await by("编辑", fixtureTarget).click();
    const editor = page.getByRole("dialog", { name: "编辑 POST 目标" });
    await editor.waitFor();
    await fits(editor);
    await overlay(editor);
  }
  expect((await callsOf("sma_confirm_post")).length === 1, "dark-theme backdrop sent a POST");
  expect(!unexpected.length, "unexpected browser traffic outside local fixture");
  return "Eight pages, auto-start placement and save/reload/error controls, wait status, source GET, preview/confirm and bilingual desktop/tablet themes checked.";
};
