// The on-device support check (public/js/support-check.js) – the same file runs in the browser.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { needsSupport } = require("../public/js/support-check.js");

test("shows support for distress and abuse phrases", () => {
  for (const t of ["I want to die", "thinking about suicide again", "I keep hurting myself", "s u i c i d e", "everyone is better off without me", "my partner hits me", "I'm not safe at home"])
    assert.strictEqual(needsSupport(t).needed, true, t);
});

test("does not react to everyday writing (no mood scoring, no false alarms)", () => {
  for (const t of ["I feel tired and a bit flat today", "The walk was cold but nice", "This week was killing me but I finished",
    "I walked 5 kms and felt great", "I'm sad my team lost", "I cried at the end of the film"])
    assert.strictEqual(needsSupport(t).needed, false, t);
});

test("the check file contains no network code and stores nothing", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "public", "js", "support-check.js"), "utf8").replace(/\/\/.*$/gm, "");
  for (const forbidden of ["fetch(", "XMLHttpRequest", "sendBeacon", "localStorage", "sessionStorage", "indexedDB", "WebSocket", "navigator."])
    assert.strictEqual(src.includes(forbidden), false, `support-check.js must not use ${forbidden}`);
});

test("private writing never reaches the API from the front end except through createStory()", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "public", "js", "app.js"), "utf8");
  const calls = src.match(/api\("[^"]+"/g) || [];
  const paths = [...new Set(calls.map((c) => c.slice(5, -1)))].sort();
  assert.deepStrictEqual(paths, ["/api/access", "/api/config", "/api/content/public", "/api/report", "/api/story"]);
  // /api/story is only called inside createStory, which requires consent
  const storyCalls = src.split('api("/api/story"').length - 1;
  assert.strictEqual(storyCalls, 1);
  assert.match(src, /async function createStory[\s\S]*?if \(!state\.consent \|\| !state\.adult\)/);
});
