#!/usr/bin/env node
// Privacy check in a real browser (client feedback, point 4).
// Walks through Captain's Choice, Private writing, the on-device support check and the Story Studio,
// records EVERY network request the page makes, and proves that private writing never leaves the device.
//
//   npm run privacy-check        (needs Playwright: npm install --no-save playwright && npx playwright install chromium)
const fs = require("fs");
const path = require("path");

let chromium;
try { ({ chromium } = require("playwright")); } catch {
  console.log("This check needs Playwright. Run:\n  npm install --no-save playwright\n  npx playwright install chromium\nthen run it again.");
  process.exit(1);
}

(async () => {
  const { createApp } = require("../src/server");
  const { testConfig } = require("../tests/helpers");
  const app = createApp(testConfig());
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const BASE = `http://127.0.0.1:${server.address().port}`;

  const T = { captain: "CAPTAIN-PRIVATE-7731", private: "JOURNAL-PRIVATE-4410", distress: "I want to die DISTRESS-PRIVATE-9921", story: "STORY-SENT-5582" };
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const requests = [];
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }));
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass, detail });

  await page.goto(BASE);
  await page.check("#adult"); await page.click("#welcome-form button[type=submit]");

  // 1. Captain's Choice, choosing a non-story option, writing privately and keeping it
  await page.click("#go-captain");
  const opts = await page.$$("#cc-options .choice");
  await opts[0].click();
  if (await page.isVisible("#s-cc-activity")) await page.click("#act-done");
  await page.fill("#ccw-text", `Today I noticed the rain. ${T.captain}`);
  await page.click("#ccw-done");
  await page.click("#end-keep");
  const afterCaptain = await page.evaluate(() => localStorage.getItem("qw.journal") || "");
  check("Captain's Choice writing is kept on the device when the user chooses “Keep”", afterCaptain.includes(T.captain), "found in this browser's storage");

  // 2. Private writing kept on device
  await page.click("#end-home"); await page.click("#go-private");
  await page.fill("#pw-text", `A private thought ${T.private}`);
  await page.click("#pw-keep");

  // 3. On-device support check: support shown, nothing sent, nothing stored by the check
  await page.fill("#pw-text", T.distress);
  await page.click("#pw-clear"); // clearing never saves
  await page.fill("#pw-text", T.distress);
  await page.click("#pw-keep");
  const supportShown = await page.isVisible("#s-support") && await page.isVisible("#support-local");
  check("On-device check shows support information when needed", supportShown, "support screen with 'checked only on your device' note");
  await page.click("#support-continue");

  // 4. Story Studio: consent required, then only the typed win is sent
  await page.click("#nav-home"); await page.click("#go-studio");
  const consentShown = await page.isVisible("#s-consent");
  check("Story Studio shows the consent screen before anything is sent", consentShown, "consent screen visible");
  await page.click("#cs-continue");
  const blocked = await page.isVisible("#cs-error");
  check("Consent cannot be skipped", blocked, "error shown when the box is not ticked");
  await page.check("#cs-agree"); await page.click("#cs-continue");
  await page.fill("#win", `I spoke up in a meeting ${T.story}`);
  await page.click("#create-btn");
  await page.waitForSelector("#s-story:not([hidden])");

  // 5. Delete everything
  await page.click("#nav-privacy"); await page.click("#privacy-manage"); await page.click("#delete-all-btn");
  const afterDelete = await page.evaluate(() => JSON.stringify(Object.keys(localStorage)));
  check("“Delete everything” removes all saved writing and stories", afterDelete === "[]", `remaining keys: ${afterDelete}`);

  // ---- network analysis ----
  const all = requests.map((r) => `${r.method} ${r.url} ${r.body}`).join("\n");
  check("Captain's Choice writing never appears in any network request", !all.includes(T.captain), `${requests.length} requests inspected`);
  check("Private writing never appears in any network request", !all.includes(T.private), `${requests.length} requests inspected`);
  check("Writing that triggered the support check never appears in any network request", !all.includes("DISTRESS-PRIVATE"), `${requests.length} requests inspected`);
  const storyReqs = requests.filter((r) => r.body.includes(T.story));
  check("The Story Studio win is sent only to POST /api/story, after consent",
    storyReqs.length === 1 && storyReqs[0].method === "POST" && new URL(storyReqs[0].url).pathname === "/api/story" && /"consent":true/.test(storyReqs[0].body),
    storyReqs.map((r) => `${r.method} ${new URL(r.url).pathname}`).join(", "));
  const external = requests.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith("data:") && !r.url.startsWith("blob:"));
  check("The page makes no requests to any other website (no trackers, fonts or analytics)", external.length === 0, external.map((r) => r.url).join(", ") || "none");

  await browser.close(); server.close();

  const passed = results.filter((r) => r.pass).length;
  const lines = ["# Privacy check report (browser test)", "",
    `- **Run:** ${new Date().toISOString().replace("T", " ").slice(0, 16)} UTC, Chromium, phone-sized screen, demo mode`,
    `- **Result:** ${passed} / ${results.length} checks passed`,
    `- **Network requests inspected:** ${requests.length}`, "",
    "| Check | Result | Detail |", "|---|---|---|",
    ...results.map((r) => `| ${r.name} | ${r.pass ? "✅ Pass" : "❌ Fail"} | ${r.detail} |`), "",
    "Requests the page made:", "", ...[...new Set(requests.map((r) => `- ${r.method} ${new URL(r.url).pathname}`))]];
  const dir = path.join(__dirname, "..", "reports"); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "privacy-check-report.md"), lines.join("\n") + "\n");
  console.log(lines.slice(0, 6).join("\n"));
  results.filter((r) => !r.pass).forEach((r) => console.log("FAILED:", r.name, "-", r.detail));
  console.log("Report saved to reports/privacy-check-report.md");
  process.exitCode = passed === results.length ? 0 : 1;
})();
