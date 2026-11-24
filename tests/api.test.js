// End-to-end tests of the web API (starts the real server on a random port).
const test = require("node:test");
const assert = require("node:assert");
const { createApp } = require("../src/server");
const { testConfig } = require("./helpers");

async function start(over = {}) {
  const app = createApp(testConfig(over));
  const server = await new Promise((res) => { const s = app.listen(0, () => res(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = "GET", body, headers = {} } = {}) => {
    const r = await fetch(base + path, { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
    let json = null; try { json = await r.json(); } catch { /* html */ }
    return { status: r.status, json, headers: r.headers };
  };
  return { server, call };
}
const story = { text: "I joined the choir even though I was nervous.", themeId: "belonging", voiceId: "letter", adultConfirmed: true, consent: true };

test("config, health and security headers", async () => {
  const { server, call } = await start();
  const h = await call("/api/health"); assert.strictEqual(h.json.ok, true);
  const c = await call("/api/config");
  assert.strictEqual(c.json.themes.length, 6);
  assert.strictEqual(c.json.voices.find((v) => v.id === "character").available, false);
  assert.match(c.headers.get("content-security-policy"), /default-src 'self'/);
  assert.strictEqual(c.headers.get("x-content-type-options"), "nosniff");
  const page = await call("/"); assert.strictEqual(page.status, 200);
  server.close();
});

test("tester access code is enforced", async () => {
  const { server, call } = await start({ accessCode: "letmein" });
  assert.strictEqual((await call("/api/story", { method: "POST", body: story })).status, 401);
  assert.strictEqual((await call("/api/access", { method: "POST", body: { code: "wrong" } })).status, 401);
  const ok = await call("/api/story", { method: "POST", body: story, headers: { "x-access-code": "letmein" } });
  assert.strictEqual(ok.json.type, "story");
  assert.match(ok.json.story.text, /^Dear quiet one/);
  server.close();
});

test("rate limit protects the AI allowance", async () => {
  const { server, call } = await start({ perUserLimit: 2 });
  await call("/api/story", { method: "POST", body: story });
  await call("/api/story", { method: "POST", body: story });
  assert.strictEqual((await call("/api/story", { method: "POST", body: story })).status, 429);
  server.close();
});

test("daily limit", async () => {
  const { server, call } = await start({ dailyLimit: 1 });
  assert.strictEqual((await call("/api/story", { method: "POST", body: story })).status, 200);
  assert.strictEqual((await call("/api/story", { method: "POST", body: story })).status, 429);
  server.close();
});

test("oversized requests are refused", async () => {
  const { server, call } = await start();
  const r = await call("/api/story", { method: "POST", body: { ...story, text: "x".repeat(20000) } });
  assert.strictEqual(r.status, 413);
  server.close();
});

test("report a story, then the admin reviews it", async () => {
  const { server, call } = await start();
  const s = await call("/api/story", { method: "POST", body: story });
  const rep = await call("/api/report", { method: "POST", body: { story: { title: s.json.story.title, text: s.json.story.text, proverbId: s.json.story.proverb.id }, reason: "culturally_inaccurate" } });
  assert.strictEqual(rep.json.ok, true);
  assert.strictEqual((await call("/api/admin/events")).status, 401);
  const A = { "x-admin-code": "admin-test" };
  const ev = await call("/api/admin/events", { headers: A });
  const reported = ev.json.find((e) => e.category === "reported_story");
  assert.ok(reported.story.text.length > 50);
  const rv = await call(`/api/admin/events/${reported.id}/review`, { method: "POST", body: { outcome: "content_fixed" }, headers: A });
  assert.strictEqual(rv.json.reviewed, true);
  server.close();
});

test("admin can approve and add content; summary reports performance", async () => {
  const { server, call } = await start();
  const A = { "x-admin-code": "admin-test" };
  const up = await call("/api/admin/content/p1", { method: "PATCH", body: { status: "approved" }, headers: A });
  assert.strictEqual(up.json.status, "approved"); assert.strictEqual(up.json.approvedBy, "studio-admin");
  const bad = await call("/api/admin/content/p1", { method: "PATCH", body: { status: "nope" }, headers: A });
  assert.strictEqual(bad.status, 400);
  const add = await call("/api/admin/content", { method: "POST", body: { type: "proverb", title: "New", text: "A new saying", tags: ["courage"] }, headers: A });
  assert.strictEqual(add.status, 201); assert.strictEqual(add.json.status, "draft");
  await call("/api/story", { method: "POST", body: story });
  const sum = await call("/api/admin/summary", { headers: A });
  assert.strictEqual(sum.json.stories, 1); assert.ok("p90" in sum.json.latencyMs);
  server.close();
});
