// Checks each AI adapter reads its provider's reply format correctly (fetch is stubbed: no real calls).
const test = require("node:test");
const assert = require("node:assert");
const gemini = require("../src/providers/gemini");
const openai = require("../src/providers/openai");
const anthropic = require("../src/providers/anthropic");
const { testConfig } = require("./helpers");

function stubFetch(reply, status = 200) {
  const calls = [];
  global.fetch = async (url, opts) => { calls.push({ url, opts }); return { ok: status < 400, status, text: async () => JSON.stringify(reply) }; };
  return calls;
}
const cfg = testConfig({ gemini: { key: "g", model: "gemini-2.5-flash-lite" }, openai: { key: "o", model: "m" }, anthropic: { key: "a", model: "claude-haiku-5-5" } });

test("gemini adapter", async () => {
  const calls = stubFetch({ candidates: [{ content: { parts: [{ text: '{"story":"x"}' }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 200 } });
  const r = await gemini.generate({ system: "s", user: "u", cfg, timeoutMs: 1000 });
  assert.strictEqual(r.text, '{"story":"x"}');
  assert.deepStrictEqual(r.usage, { input: 900, output: 200 });
  assert.match(calls[0].url, /gemini-2\.5-flash-lite:generateContent/);
  assert.strictEqual(calls[0].opts.headers["x-goog-api-key"], "g");
  const body = JSON.parse(calls[0].opts.body);
  assert.strictEqual(body.safetySettings.length, 4);
  assert.strictEqual(body.systemInstruction.parts[0].text, "s");
});

test("gemini safety block is reported", async () => {
  stubFetch({ promptFeedback: { blockReason: "SAFETY" } });
  const r = await gemini.generate({ system: "s", user: "u", cfg, timeoutMs: 1000 });
  assert.strictEqual(r.blocked, true);
});

test("openai adapter", async () => {
  stubFetch({ choices: [{ message: { content: '{"story":"y"}' }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
  const r = await openai.generate({ system: "s", user: "u", cfg, timeoutMs: 1000 });
  assert.strictEqual(r.text, '{"story":"y"}'); assert.deepStrictEqual(r.usage, { input: 10, output: 5 });
});

test("anthropic adapter", async () => {
  const calls = stubFetch({ content: [{ type: "text", text: '{"story":"z"}' }], usage: { input_tokens: 7, output_tokens: 3 }, stop_reason: "end_turn" });
  const r = await anthropic.generate({ system: "s", user: "u", cfg, timeoutMs: 1000 });
  assert.strictEqual(r.text, '{"story":"z"}'); assert.strictEqual(calls[0].opts.headers["x-api-key"], "a");
});

test("HTTP errors become clear messages", async () => {
  stubFetch({ error: { message: "API key not valid" } }, 400);
  await assert.rejects(gemini.generate({ system: "s", user: "u", cfg, timeoutMs: 1000 }), /API key not valid/);
});

test("missing key fails fast", async () => {
  await assert.rejects(gemini.generate({ system: "s", user: "u", cfg: testConfig(), timeoutMs: 1000 }), /GEMINI_API_KEY/);
});
