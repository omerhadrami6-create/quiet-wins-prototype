// The full orchestration pipeline with a scripted fake AI (no network).
const test = require("node:test");
const assert = require("node:assert");
const { providers } = require("../src/gateway");
const { Library } = require("../src/library");
const { Store } = require("../src/store");
const { createStory } = require("../src/storyService");
const { testConfig } = require("./helpers");

const GOOD = JSON.stringify({ title: "Steady", story: "You raised your hand while the storm of nerves rolled inside you, and you spoke. ".repeat(5), proverb_link: "Strength does not need to be loud." });
const BAD = JSON.stringify({ title: "Bad", story: "You did well. You should talk to a therapist about your feelings. ".repeat(6) });

function fake(replies) {
  let i = 0; const seen = [];
  providers.fake = { name: "fake", generate: async (req) => { seen.push(req); const r = replies[Math.min(i++, replies.length - 1)]; if (r instanceof Error) throw r; return { text: r, blocked: false, model: "fake-1", usage: { input: 1000, output: 250 } }; } };
  return seen;
}
function setup(over = {}) {
  const cfg = testConfig({ provider: "fake", fallbackProvider: "mock", fake: { key: "x" }, ...over });
  return { cfg, library: new Library(cfg.libraryFile, { allowSample: true }), store: new Store() };
}
const input = { text: "I asked a question in class even though I was nervous.", themeId: "courage", voiceId: "storyteller", adultConfirmed: true, consent: true };

test("good AI reply becomes a labelled story with the approved proverb attached by the server", async () => {
  const deps = setup(); fake([GOOD]);
  const r = await createStory(input, deps);
  assert.strictEqual(r.body.type, "story");
  assert.strictEqual(r.body.story.label, "Created with AI · checked against approved content");
  assert.ok(r.body.story.proverb.source.length > 10);
  assert.strictEqual(r.body.meta.provider, "fake");
  assert.ok(deps.store.summary().costUsd.total > 0);
});

test("a draft that breaks the rules is rewritten once", async () => {
  const deps = setup(); const seen = fake([BAD, GOOD]);
  const r = await createStory(input, deps);
  assert.strictEqual(r.body.type, "story");
  assert.strictEqual(r.body.meta.attempts, 2);
  assert.match(seen[1].user, /rejected by the safety and quality check/);
  assert.strictEqual(deps.store.events[0].category, "therapy_or_clinical_language");
});

test("if the AI keeps breaking the rules, the fallback is used, never the unsafe text", async () => {
  const deps = setup(); fake([BAD, BAD]);
  const r = await createStory(input, deps);
  assert.strictEqual(r.body.type, "story");
  assert.strictEqual(r.body.meta.provider, "mock");
  assert.strictEqual(r.body.story.demo, true);
  assert.doesNotMatch(r.body.story.text, /therapist/);
});

test("if every provider fails, the user gets a calm message", async () => {
  const deps = setup({ fallbackProvider: "fake" }); fake([BAD]);
  const r = await createStory(input, deps);
  assert.strictEqual(r.body.type, "blocked");
  assert.strictEqual(r.body.category, "no_safe_story");
});

test("provider errors and timeouts fall back to demo mode", async () => {
  const deps = setup(); const e = new Error("Provider timed out"); e.code = "TIMEOUT"; fake([e]);
  const r = await createStory(input, deps);
  assert.strictEqual(r.body.meta.fellBack, true);
  assert.ok(deps.store.events.some((ev) => ev.category === "timeout"));
});

test("distress never reaches the AI", async () => {
  const deps = setup(); const seen = fake([GOOD]);
  const r = await createStory({ ...input, text: "I don't want to live anymore" }, deps);
  assert.strictEqual(r.body.type, "support");
  assert.strictEqual(seen.length, 0);
  assert.strictEqual(deps.store.events[0].category, "distress");
  assert.strictEqual(JSON.stringify(deps.store.events).includes("live anymore"), false, "user text must not be logged");
});

test("adults only: confirmation is required", async () => {
  const r = await createStory({ ...input, adultConfirmed: undefined }, setup());
  assert.strictEqual(r.status, 400);
});
