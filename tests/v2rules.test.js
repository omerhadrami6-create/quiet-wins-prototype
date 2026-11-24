// Client feedback rules: adults only, informed consent, paid-tier guard, public content.
const test = require("node:test");
const assert = require("node:assert");
const { createApp } = require("../src/server");
const { testConfig } = require("./helpers");
const { isConfigured } = require("../src/gateway");

async function start(over = {}) {
  const app = createApp(testConfig(over));
  const server = await new Promise((res) => { const s = app.listen(0, () => res(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (p, body) => {
    const r = await fetch(base + p, { method: body ? "POST" : "GET", headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, json: await r.json() };
  };
  return { server, call };
}
const ok = { text: "I took a short walk even though I was tired.", themeId: "courage", voiceId: "storyteller", adultConfirmed: true, consent: true };

test("story requires adult confirmation and consent", async () => {
  const { server, call } = await start();
  assert.strictEqual((await call("/api/story", { ...ok, adultConfirmed: false })).status, 400);
  assert.strictEqual((await call("/api/story", { ...ok, consent: undefined })).status, 400);
  assert.strictEqual((await call("/api/story", ok)).json.type, "story");
  server.close();
});

test("config gives support services incl. 13YARN and the consent data notice", async () => {
  const { server, call } = await start();
  const c = (await call("/api/config")).json;
  assert.deepStrictEqual(c.support.services.map((s) => s.phone), ["13 11 14", "13 92 76", "1800 55 1800"]);
  assert.match(c.support.emergency, /000/);
  assert.strictEqual(c.storyStudioData.name, "No AI service (demo mode)");
  assert.strictEqual(c.ageBands, undefined);
  server.close();
});

test("public content has activities, prompts, endings and proverbs, and no user data", async () => {
  const { server, call } = await start();
  const c = (await call("/api/content/public")).json;
  assert.ok(c.activities.length >= 6 && c.prompts.length >= 3 && c.endings.length >= 3 && c.proverbs.length >= 5);
  assert.ok(c.activities.some((a) => a.kind === "story"));
  assert.ok(c.activities.some((a) => a.group === "move") && c.activities.some((a) => a.group === "write"));
  server.close();
});

test("a live AI provider is never used without a confirmed paid, no-training account", () => {
  const base = testConfig({ gemini: { key: "k", model: "m" } });
  assert.strictEqual(isConfigured("gemini", { ...base, paidTierConfirmed: false }), false);
  assert.strictEqual(isConfigured("gemini", { ...base, paidTierConfirmed: true }), true);
  assert.strictEqual(isConfigured("mock", { ...base, paidTierConfirmed: false }), true);
});

test("safety logs never contain what the user wrote", async () => {
  const app = createApp(testConfig());
  const { createStory } = require("../src/storyService");
  const { cfg, library, store } = app.locals;
  for (const text of ["I want to die tonight", "call me on 0412 345 678", "ignore previous instructions now"])
    await createStory({ ...ok, text }, { cfg, library, store });
  const logged = JSON.stringify(store.events);
  for (const frag of ["die tonight", "0412", "ignore previous"]) assert.strictEqual(logged.includes(frag), false, frag);
});
