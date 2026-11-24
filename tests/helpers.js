// Shared test helpers: a temporary copy of the library and a test config.
const fs = require("fs");
const os = require("os");
const path = require("path");

function tempLibrary() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qw-"));
  const file = path.join(dir, "library.json");
  fs.copyFileSync(path.join(__dirname, "..", "data", "library.json"), file);
  return file;
}

function testConfig(over = {}) {
  return {
    port: 0, provider: "mock", fallbackProvider: "mock",
    gemini: { key: "", model: "gemini-2.5-flash-lite" }, openai: { key: "", model: "gpt-4o-mini" }, anthropic: { key: "", model: "claude-haiku-5-5" },
    priceInPerM: 0.1, priceOutPerM: 0.4, accessCode: "", adminCode: "admin-test", dailyLimit: 1000, perUserLimit: 1000,
    allowSample: true, paidTierConfirmed: true, hostingLocation: "test", retentionDays: 90, timeoutMs: 2000, libraryFile: tempLibrary(), ...over,
  };
}

module.exports = { tempLibrary, testConfig };
