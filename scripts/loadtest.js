#!/usr/bin/env node
// Simple performance test (NFR7 / section 5.4: 50 users at once, 90% of stories within 5 seconds).
//   npm run loadtest                                   -> starts its own server in demo mode (measures our own code)
//   npm run loadtest -- --url http://localhost:3000 --code quietwins --users 10
//                                                      -> tests a running server (real AI if configured; mind your free quota)
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const users = Number(opt("--users", 50));
const code = opt("--code", "");
let url = opt("--url", null);

(async () => {
  let server;
  if (!url) {
    const { createApp } = require("../src/server");
    const { testConfig } = require("../tests/helpers");
    const app = createApp(testConfig());
    server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
    url = `http://127.0.0.1:${server.address().port}`;
  }
  const wins = ["I asked a question in class.", "I went back to drawing after a long break.", "I helped a new classmate find their way.",
    "I practised guitar every day this week.", "I stayed calm during my job interview."];
  const one = async (i) => {
    const t0 = Date.now();
    const r = await fetch(`${url}/api/story`, { method: "POST", headers: { "content-type": "application/json", "x-access-code": code },
      body: JSON.stringify({ text: wins[i % wins.length], themeId: "courage", voiceId: "storyteller", adultConfirmed: true, consent: true }) });
    await r.json().catch(() => null);
    return { ms: Date.now() - t0, status: r.status };
  };
  const t0 = Date.now();
  const res = await Promise.all(Array.from({ length: users }, (_, i) => one(i)));
  const ms = res.map((r) => r.ms).sort((a, b) => a - b);
  const p = (q) => ms[Math.min(ms.length - 1, Math.floor(q * ms.length))];
  const ok = res.filter((r) => r.status === 200).length;
  const within = Math.round((100 * ms.filter((x) => x <= 5000).length) / ms.length);
  console.log(`Simultaneous users: ${users}   successful: ${ok}/${users}   total time: ${Date.now() - t0} ms`);
  console.log(`Response time  median: ${p(0.5)} ms   90th percentile: ${p(0.9)} ms   max: ${ms[ms.length - 1]} ms`);
  console.log(`Within 5 seconds: ${within}%   (target: at least 90%)  ->  ${within >= 90 ? "PASS" : "FAIL"}`);
  if (server) server.close();
})();
