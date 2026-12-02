/** SMA-012 真正 Tauri 进程及 IPC 回归。仅绑定回环，所有状态使用独立临时 profile。 */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const sma = fileURLToPath(new URL("..", import.meta.url));
const temp = mkdtempSync("/private/tmp/sma012-native.");
const targetDir = resolve(process.env.SMA_NATIVE_FIXTURE_TARGET ?? join(temp, "target"));
const fixtureAssets = join(temp, "assets");
const fixtureEnv = join(temp, "sma.env");
const captures = [];
const replies = new Map();
let pending;
let live;
let serial = 0;

function respond(response, status, data) {
  response.writeHead(status, { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}
const server = createServer(async (request, response) => {
  const path = request.url;
  if (path === "/driver-next") {
    const job = pending?.job;
    if (pending) pending.job = null;
    respond(response, 200, job ?? null);
    return;
  }
  if (path === "/driver-result") {
    let input = "";
    for await (const chunk of request) input += chunk;
    const { id, result, error } = JSON.parse(input);
    if (pending?.id === id) {
      const called = pending;
      pending = undefined;
      if (error) called.reject(new Error(error));
      else called.resolve(result);
    }
    respond(response, 200, {});
    return;
  }
  let content = "";
  for await (const chunk of request) content += chunk;
  captures.push({ method: request.method, path, at: Date.now(), body: content ? JSON.parse(content) : null });
  if (path === "/openapi.json") {
    respond(response, 200, { openapi: "3.1.0", paths: {} });
    return;
  }
  const reply = replies.get(path);
  if (reply?.hold) await reply.hold.promise;
  if (reply?.delay) await sleep(reply.delay);
  respond(response, reply?.status ?? 200, reply?.body ?? { code: 200 });
});
server.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
} catch (error) {
  rmSync(temp, { recursive: true, force: true });
  throw error;
}
assert.equal(server.address().address, "127.0.0.1");
const origin = `http://127.0.0.1:${server.address().port}`;

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { resolve, promise };
}
const posts = (path) => captures.filter(row => row.method === "POST" && (!path || row.path === path));
const gets = (path) => captures.filter(row => row.method === "GET" && (!path || row.path === path));
const assertSilent = async (duration = 200) => {
  const count = captures.length;
  await sleep(duration);
  assert.equal(captures.length, count, JSON.stringify(captures.slice(count)));
};
async function waitFor(label, check, timeout = 6000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const result = await check();
    if (result) return result;
    await sleep(30);
  }
  assert.fail(label);
}
function rpc(command, args = {}) {
  assert.equal(pending, undefined, "fixture serializes native calls");
  const id = ++serial;
  return new Promise((resolve, reject) => {
    pending = {
      id, job: { id, command, args },
      resolve: (value) => { clearTimeout(timeout); resolve(value); },
      reject: (error) => { clearTimeout(timeout); reject(error); },
    };
    const timeout = setTimeout(() => {
      pending = undefined;
      reject(new Error(`No native response for ${command}: ${live?.log}`));
    }, 8000);
  });
}
const status = () => rpc("sma_runtime_status");
const preferences = () => rpc("sma_load_http_startup");
const latest = () => rpc("sma_latest_sources");
const start = side => rpc("sma_start_runtime", { side });
const stop = async side => {
  await rpc("sma_stop_runtime", { side });
  await waitFor(`${side} stopped`, async () => (await status())[side].phase === "stopped");
};
const save = (get, post) => rpc("sma_save_http_startup", { preferences: { get, post } });
const prefsFile = profile => join(profile, "http-runtime-startup.json");
const latestSnapshot = async (key) => (await latest()).find(value => value.sourceKey === key)?.snapshot;
function launch(profile, oldKey) {
  assert.equal(live, undefined);
  assert.ok(profile.startsWith(temp + "/"));
  const env = {
    ...process.env, SMA_ENV_FILE: fixtureEnv, SMA_PROFILE_DIR: profile, SMA_BACKEND_BASE_URL: "",
    NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost",
  };
  if (oldKey === undefined) delete env.SMA_HTTP_ENABLED;
  else env.SMA_HTTP_ENABLED = oldKey;
  const child = spawn(join(targetDir, "debug", "aiis-semantic-mapping-agent"), [], { cwd: temp, env });
  const proc = { child, exit: once(child, "exit"), log: "" };
  child.stdout.on("data", bytes => { proc.log += bytes; });
  child.stderr.on("data", bytes => { proc.log += bytes; });
  live = proc;
}
async function open(profile, oldKey) {
  launch(profile, oldKey);
  const configuration = await rpc("load_local_configuration");
  assert.ok(existsSync(join(profile, "configuration.sqlite3")));
  return configuration;
}
async function close() {
  const process = live;
  await rpc("fixture-close");
  const [code, signal] = await Promise.race([
    process.exit,
    sleep(5000, null, { ref: false }).then(() => { throw new Error("Tauri did not exit within the fixture window"); }),
  ]);
  assert.deepEqual([code, signal], [0, null]);
  live = undefined;
}

const parameter = (name, required = true) => ({
  parameterKey: `body:${name}`, location: "body", name, jsonPath: name, dataType: "integer", required,
});
const source = key => ({
  sourceKey: key, name: key, url: `${origin}/get/${key}`, query: {}, enabled: true,
  intervalMs: key === "a" ? 1200 : 300, timeoutMs: 3000,
  points: [{
    pointKey: "v", name: "Value", path: "/value", qualityPath: "/quality", acceptedQuality: ["good"],
    dataType: "integer",
  }],
});
const target = (key, parameterSchema, bodyTemplate = {}) => ({
  apiKey: key, name: key, httpMethod: "POST", path: `/post/${key}`, url: `${origin}/post/${key}`,
  timeoutMs: 3000, enabled: true, schemaSource: "manual", operationId: null,
  bodyTemplate, parameterSchema, idempotencySupported: false, receipt: { path: "/code", equals: 200 },
});
const fact = sourceKey => ({ kind: "fact", sourceKey, factName: "v", value: null, valueRuleKey: null });
const constant = value => ({ kind: "constant", value, sourceKey: null, factName: null, valueRuleKey: null });
const mapping = (key, bindings, maxAgeMs = 15000) => ({
  mappingKey: key, name: key, sourceKey: null, targetApiKey: key, bindings, maxAgeMs, intervalMs: 1200, enabled: true,
});
const document = {
  connection: { scheme: "http", host: "127.0.0.1", port: server.address().port },
  mappingValueRules: [], sourceMetadata: [],
  httpSources: [source("a"), source("b"), source("optional")],
  targetApis: [
    target("a", [parameter("a"), parameter("optional", false)], { a: null, optional: 99 }),
    target("ab", [parameter("a"), parameter("b")], { a: null, b: null }),
    target("literal", [parameter("a"), parameter("optional", false)], { a: null, optional: 99 }),
  ],
  mappings: [
    mapping("a", { "body:a": fact("a"), "body:optional": fact("optional") }),
    mapping("ab", { "body:a": fact("a"), "body:b": fact("b") }),
    mapping("literal", { "body:a": constant(42), "body:optional": fact("optional") }),
  ],
  runtimeLimits: { getConcurrency: 4, getQueue: 5, postConcurrency: 2, postQueue: 4, perTargetConcurrency: 1 },
};
async function importConfiguration(kind, payload) {
  const { revision } = await rpc("load_local_configuration");
  const intent = { kind, resource: "configuration", id: null, payload };
  const preview = await rpc("preview_local_configuration", { expectedRevision: revision, intent });
  assert.deepEqual(preview.errors, []);
  return rpc("apply_local_configuration", { expectedRevision: revision, intent, token: preview.token, confirmed: true });
}
async function updateRow(resource, id, changes) {
  const current = await rpc("load_local_configuration");
  const row = current.document[resource].find(row => row.id === id);
  assert.ok(row);
  return rpc("change_local_configuration", {
    expectedRevision: current.revision,
    intent: { kind: "upsert", resource, id, payload: { ...row, ...changes } },
  });
}
function releaseGet(key, value, quality = "good") {
  const path = `/get/${key}`;
  const prev = replies.get(path);
  if (prev) {
    prev.body = { value, quality };
    prev.status = 200;
    prev.hold?.resolve();
  }
  replies.set(path, { body: { value, quality } });
}

try {
  mkdirSync(fixtureAssets);
  writeFileSync(fixtureEnv, "SMA_HTTP_ENABLED=false\nSMA_BACKEND_BASE_URL=\n");
  writeFileSync(join(fixtureAssets, "index.html"), `<!doctype html><meta charset="utf-8"><title>SMA-012 isolated native test</title>
  <script type="module">
  const base = '${origin}';
  const pause = () => new Promise(resolve => setTimeout(resolve, 30));
  for (;;) {
    const job = await (await fetch(base + '/driver-next', { cache: 'no-store' })).json();
    if (!job) { await pause(); continue; }
    const { id, command, args } = job;
    let result, error;
    try {
      if (command === 'fixture-openapi') result = await (await fetch(base + '/openapi.json')).json();
      else if (command !== 'fixture-close' && command !== 'fixture-reload') result = await window.__TAURI_INTERNALS__.invoke(command, args);
    } catch (caught) { error = String(caught); }
    await fetch(base + '/driver-result', { method: 'POST', body: JSON.stringify({ id, result, error }) });
    if (command === 'fixture-reload') { location.reload(); break; }
    if (command === 'fixture-close') {
      await window.__TAURI_INTERNALS__.invoke('plugin:window|close', { label: 'main' });
      break;
    }
  }
  </script>`);
  const overlay = {
    identifier: `com.aiis.aw.sma012.${basename(temp).split(".").at(-1).toLowerCase()}`,
    build: { devUrl: null, frontendDist: fixtureAssets },
    app: {
      windows: [{ label: "main", title: "SMA-012 isolated fixture", create: false, incognito: true, visible: false }],
      security: { capabilities: [{ identifier: "sma012-local-test", windows: ["main"], permissions: ["core:window:allow-close"] }] },
    },
  };
  const build = spawnSync("cargo", [
    "build", "--manifest-path", "src-tauri/Cargo.toml", "--offline", "--locked", "--features", "tauri/custom-protocol",
  ], {
    cwd: sma, stdio: "inherit",
    env: { ...process.env, CARGO_TARGET_DIR: targetDir, SMA_ENV_FILE: fixtureEnv, TAURI_CONFIG: JSON.stringify(overlay) },
  });
  assert.equal(build.status, 0, String(build.error ?? build.signal));
  console.log(`isolated native listener: ${origin}; profile root: ${temp}`);
  const profile = join(temp, "fixture-profile");
  assert.equal((await open(profile, "false")).revision, 0);
  assert.deepEqual(await preferences(), { get: false, post: false });
  await assertSilent();
  assert.equal((await status()).get.phase, "stopped");
  assert.equal((await status()).post.phase, "stopped");
  await close();
  assert.equal((await open(profile)).revision, 0);
  await assertSilent();
  const config = await importConfiguration("merge", document);
  await assertSilent();
  assert.equal(config.document.httpSources.length, 3);
  assert.ok(!JSON.stringify(config.document).includes("http-runtime-startup"));
  await close();
  assert.equal((await open(profile)).revision, config.revision);
  await assertSilent();
  assert.deepEqual(await preferences(), { get: false, post: false });
  await close();
  const oldBytes = '{"schemaVersion":1,"runtimeAutoStart":{"apiMappingRuntime":{"enabled":true,"factsPollingIntervalMs":3456}}}';
  writeFileSync(join(profile, "runtime-startup.json"), oldBytes);
  await open(profile, "unrecognized");
  assert.equal((await rpc("load_runtime_startup_preferences")).runtimeAutoStart.apiMappingRuntime.enabled, true);
  assert.deepEqual(await preferences(), { get: false, post: false });
  assert.equal(readFileSync(join(profile, "runtime-startup.json"), "utf8"), oldBytes);
  await assertSilent();
  await close();
  for (const [invalid, error] of [
    ["{invalid", "SMA_HTTP_AUTOSTART_INVALID"],
    ['{"get":false,"post":true}', "SMA_HTTP_AUTOSTART_GET_REQUIRED"],
    [undefined, "SMA_HTTP_AUTOSTART_READ_FAILED"],
  ]) {
    if (invalid === undefined) {
      rmSync(prefsFile(profile), { force: true });
      mkdirSync(prefsFile(profile));
    } else writeFileSync(prefsFile(profile), invalid);
    await open(profile);
    assert.equal((await status()).startupError, error);
    await assert.rejects(preferences(), new RegExp(error));
    assert.equal((await status()).get.phase, "stopped");
    assert.equal((await status()).post.phase, "stopped");
    if (invalid === undefined) await assert.rejects(save(true, false), /SMA_HTTP_AUTOSTART_WRITE_FAILED/);
    await assertSilent();
    await close();
  }
  rmSync(prefsFile(profile), { recursive: true });
  const brokenProfile = join(temp, "unavailable-configuration");
  mkdirSync(join(brokenProfile, "configuration.sqlite3"), { recursive: true });
  writeFileSync(prefsFile(brokenProfile), '{"get":true,"post":true}');
  launch(brokenProfile);
  assert.match((await status()).startupError, /^SMA_CONFIGURATION_/);
  assert.equal((await status()).get.phase, "stopped");
  assert.equal((await status()).post.phase, "stopped");
  await assertSilent();
  await close();
  console.log("default, legacy-only, corrupt, POST-only, read failure and unavailable configuration profiles stayed idle");

  await open(profile, "false");
  assert.equal((await rpc("fixture-openapi")).openapi, "3.1.0");
  releaseGet("a", 11); releaseGet("b", 12); releaseGet("optional", 13);
  const sourceTest = await rpc("sma_test_source", { sourceKey: "a" });
  assert.equal(sourceTest.httpStatus, 200);
  assert.equal(await latestSnapshot("a"), null);
  await assert.rejects(save(false, true), /SMA_HTTP_AUTOSTART_GET_REQUIRED/);
  assert.deepEqual(await save(true, false), { get: true, post: false });
  assert.equal((await status()).get.phase, "stopped");
  const backup = JSON.parse(await rpc("export_local_configuration"));
  assert.ok(!Object.hasOwn(backup.document, "httpRuntimeStartup"));
  await importConfiguration("restore", backup);
  assert.deepEqual(await preferences(), { get: true, post: false });
  await rpc("fixture-reload");
  assert.equal((await status()).get.phase, "stopped");
  await assertSilent();
  await close();

  await open(profile, "true");
  await waitFor("GET auto-start commits", async () => (await latestSnapshot("optional"))?.version > 0);
  assert.equal((await status()).post.phase, "stopped");
  assert.equal(posts().length, 0);
  const prior = { a: await latestSnapshot("a"), b: await latestSnapshot("b"), optional: await latestSnapshot("optional") };
  assert.deepEqual(await save(true, true), { get: true, post: true });
  await rpc("fixture-reload");
  assert.equal((await status()).post.phase, "stopped");
  await stop("get");
  await close();
  assert.equal(prior.optional.points[0].value, 13);
  const isolatedProfile = join(temp, "second-profile");
  await open(isolatedProfile);
  assert.deepEqual(await preferences(), { get: false, post: false });
  await assertSilent();
  await close();
  console.log("native preference save/reload/reopen, GET-only, and distinct profile verified");

  replies.set("/get/a", { status: 503 });
  const holdB = deferred();
  replies.set("/get/b", { hold: holdB });
  replies.set("/get/optional", { status: 503 });
  await open(profile, "false");
  await waitFor("GET failure", async () => (await latest()).find(row => row.sourceKey === "a")?.lastErrorCode === "SMA_HTTP_SOURCE_HTTP_FAILED");
  assert.equal((await latest()).find(row => row.sourceKey === "a").fromPreviousSession, true);
  assert.equal(posts("/post/a").length, 0);
  assert.equal(posts("/post/ab").length, 0);
  await waitFor("constant input sends independently", () => posts("/post/literal").length >= 1);
  assert.deepEqual(posts("/post/literal")[0].body, { a: 42 });
  assert.equal((await status()).startupWaiting["mappings:ab"].length, 2);
  await save(false, false);
  assert.equal((await status()).post.phase, "running");
  await rpc("fixture-reload");
  assert.ok((await status()).startupWaiting["mappings:ab"]);
  const committedA = await latestSnapshot("a");
  assert.equal(committedA.version, prior.a.version);
  releaseGet("a", 444);
  assert.equal((await rpc("sma_test_source", { sourceKey: "a" })).httpStatus, 200);
  assert.equal((await latestSnapshot("a")).version, prior.a.version);
  const uncommitted = deferred();
  const beforeA = gets("/get/a").length;
  replies.set("/get/a", { hold: uncommitted, body: { value: 405, quality: "good" } });
  await waitFor("GET from previous source settings in flight", () => gets("/get/a").length > beforeA);
  await updateRow("httpSources", "httpSources:a", { name: "Fixture A edited while GET was in flight" });
  replies.set("/get/a", { status: 503 });
  uncommitted.resolve();
  await waitFor("in-flight GET fails to commit changed source", async () =>
    (await latest()).find(row => row.sourceKey === "a")?.lastErrorCode === "SMA_HTTP_SOURCE_CONFIGURATION_CHANGED"
  );
  assert.equal(posts("/post/a").length, 0);
  releaseGet("a", 401, "bad");
  await waitFor("current A version with rejected quality", async () => {
    const a = await latestSnapshot("a");
    return a?.version > prior.a.version && a.points[0].errorCode === "SMA_HTTP_POINT_QUALITY_REJECTED";
  });
  assert.equal(posts("/post/a").length, 0);
  await waitFor("quality blocker identified", async () =>
    (await status()).startupWaiting["mappings:a"]?.[0].errorCode === "SMA_HTTP_POINT_QUALITY_REJECTED"
  );
  releaseGet("a", 101);
  await waitFor("A-only first POST", () => posts("/post/a").length >= 1);
  assert.deepEqual(posts("/post/a")[0].body, { a: 101 });
  const aResult = await waitFor("record first A result", async () => (await status()).mappings["mappings:a"]);
  assert.ok(aResult.sources.find(row => row.sourceKey === "a").version > prior.a.version);
  assert.equal(aResult.sources.find(row => row.sourceKey === "optional").version, null);
  assert.equal(posts("/post/ab").length, 0);
  assert.equal((await status()).startupWaiting["mappings:ab"][0].sourceKey, "b");
  replies.set("/get/a", { status: 503 });
  const latestA = await latestSnapshot("a");
  await updateRow("mappings", "mappings:ab", { maxAgeMs: 75 });
  await waitFor("current A exceeds configured maximum age", () => Date.now() - Date.parse(latestA.collectedAt) > 100);
  releaseGet("b", 202);
  await waitFor("stale blocker identified", async () =>
    (await status()).startupWaiting["mappings:ab"]?.some(row => row.sourceKey === "a" && row.errorCode === "SMA_HTTP_SNAPSHOT_STALE")
  );
  assert.equal(posts("/post/ab").length, 0);
  await updateRow("mappings", "mappings:ab", { maxAgeMs: 15000 });
  releaseGet("a", 101);
  await waitFor("A+B first POST", () => posts("/post/ab").length >= 1);
  assert.deepEqual(posts("/post/ab")[0].body, { a: 101, b: 202 });
  await waitFor("second A-only and A+B cycles", () => posts("/post/a").length >= 2 && posts("/post/ab").length >= 2);
  assert.ok(posts("/post/ab")[1].at - posts("/post/ab")[0].at >= 1050);
  const running = await status();
  assert.ok(running.post.peakInFlight <= 2);
  assert.ok(Object.values(running.post.targetPeakInFlight).every(value => value <= 1));
  await stop("get");
  assert.equal((await status()).post.phase, "running");
  const postHold = deferred();
  replies.set("/post/a", { hold: postHold });
  const beforePostStop = posts("/post/a").length;
  await waitFor("POST is in flight before stop", () => posts("/post/a").length > beforePostStop);
  const stopping = await rpc("sma_stop_runtime", { side: "post" });
  assert.equal(stopping.phase, "stopping");
  assert.equal(stopping.queued, 0);
  assert.ok(stopping.inFlight > 0);
  const runId = (await status()).mappings["mappings:a"].runId;
  postHold.resolve();
  await waitFor("in-flight POST settles", async () => (await status()).post.phase === "stopped");
  const received = (await status()).mappings["mappings:a"];
  assert.notEqual(received.runId, runId);
  assert.equal(received.status, "succeeded");
  await close();
  const sourceVersion = aResult.sources.find(row => row.sourceKey === "a").version;
  console.log(`old A version ${prior.a.version}; first A POST version ${sourceVersion} body ${JSON.stringify(posts("/post/a")[0].body)}; first A+B body ${JSON.stringify(posts("/post/ab")[0].body)}`);
  console.log("failed and uncommitted GET, stale/quality blockers, optional omission, fixed inputs, normal cycles and in-flight finish verified");

  const stoppedConfig = await open(profile);
  assert.equal((await status()).get.phase, "stopped");
  assert.equal((await status()).post.phase, "stopped");
  const resultBefore = posts().length;
  const plan = await rpc("sma_preview_mapping", { mappingId: "mappings:a", expectedRevision: stoppedConfig.revision });
  assert.deepEqual(plan.request.body, { a: 101, optional: 13 });
  await assertSilent();
  await rpc("sma_cancel_post", { token: plan.token });
  await assert.rejects(rpc("sma_confirm_post", { token: plan.token }), /SMA_HTTP_PREVIEW_REQUIRED/);
  const superseded = await rpc("sma_preview_mapping", { mappingId: "mappings:a", expectedRevision: stoppedConfig.revision });
  const replacement = await rpc("sma_preview_mapping", { mappingId: "mappings:a", expectedRevision: stoppedConfig.revision });
  await assert.rejects(rpc("sma_confirm_post", { token: superseded.token }), /SMA_HTTP_PREVIEW_REQUIRED/);
  await rpc("sma_confirm_post", { token: replacement.token });
  await assert.rejects(rpc("sma_confirm_post", { token: replacement.token }), /SMA_HTTP_PREVIEW_REQUIRED/);
  assert.equal(posts().length, resultBefore + 1);
  assert.deepEqual(posts().at(-1).body, replacement.request.body);
  await close();
  console.log("manual confirmation sends once with automation disabled and cancelled tokens stay offline");

  await open(profile);
  // Remove the fixed-value line from scheduling to observe the all-waiting state.
  await updateRow("mappings", "mappings:literal", { enabled: false });
  await save(true, true);
  await close();
  for (const side of ["get", "post", "exit"]) {
    const heldA = deferred();
    replies.set("/get/a", { hold: heldA, body: { value: 900, quality: "good" } });
    const getCount = gets("/get/a").length;
    const postCount = posts().length;
    await open(profile);
    await waitFor("GET in flight before cancellation", () => gets("/get/a").length > getCount);
    await waitFor("all required mappings waiting", async () => (await status()).waitingForStartup);
    if (side === "exit") {
      const before = Date.now();
      const exiting = close();
      await sleep(225);
      heldA.resolve();
      await exiting;
      assert.ok(Date.now() - before >= 200);
    } else {
      await rpc("sma_stop_runtime", { side });
      heldA.resolve();
      await waitFor("stopped side", async () => (await status())[side].phase === "stopped");
      await rpc("fixture-reload");
      await sleep(325);
      assert.equal((await status()).post.phase, "stopped");
      assert.equal(posts().length, postCount);
      if (side === "get") {
        await start("post");
        await waitFor("manual POST after cancelling auto-start", () => posts().length > postCount);
        await stop("post");
      }
      await close();
    }
    if (side !== "get") assert.equal(posts().length, postCount);
  }
  console.log("stop GET, stop POST, native exit and manual restart verified");
} finally {
  for (const reply of replies.values()) reply.hold?.resolve();
  if (live) {
    live.child.kill();
    await live.exit;
  }
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  rmSync(temp, { recursive: true, force: true });
}
