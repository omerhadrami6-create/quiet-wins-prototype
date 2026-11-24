// Loads settings from environment variables (and a local .env file if present).
// No extra library needed: a small .env reader is enough for this project.
const fs = require("fs");
const path = require("path");

function loadDotEnv(file = path.join(__dirname, "..", ".env")) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v; // real env vars win (e.g. on Render)
  }
}

function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }
function bool(v, d) { if (v === undefined || v === "") return d; return /^(1|true|yes|on)$/i.test(v); }

function getConfig() {
  loadDotEnv();
  const e = process.env;
  return {
    port: num(e.PORT, 3000),
    provider: (e.AI_PROVIDER || "mock").toLowerCase(),
    fallbackProvider: (e.FALLBACK_PROVIDER || "mock").toLowerCase(),
    gemini: { key: e.GEMINI_API_KEY || "", model: e.GEMINI_MODEL || "gemini-2.5-flash-lite" },
    openai: { key: e.OPENAI_API_KEY || "", model: e.OPENAI_MODEL || "gpt-4o-mini" },
    anthropic: { key: e.ANTHROPIC_API_KEY || "", model: e.ANTHROPIC_MODEL || "claude-haiku-5-5" },
    priceInPerM: num(e.PRICE_INPUT_PER_M, 0.1),
    priceOutPerM: num(e.PRICE_OUTPUT_PER_M, 0.4),
    accessCode: e.ACCESS_CODE || "",
    adminCode: e.ADMIN_CODE || "change-me-admin",
    dailyLimit: num(e.DAILY_STORY_LIMIT, 300),
    perUserLimit: num(e.PER_USER_LIMIT_PER_10_MIN, 8),
    allowSample: bool(e.ALLOW_SAMPLE_CONTENT, true),
    // A live AI provider is only used once someone confirms a PAID, no-training account (client requirement).
    paidTierConfirmed: bool(e.AI_PAID_TIER_CONFIRMED, false),
    hostingLocation: e.HOSTING_LOCATION || "the computer running this prototype",
    retentionDays: num(e.SAFETY_LOG_RETENTION_DAYS, 90),
    timeoutMs: num(e.AI_TIMEOUT_SECONDS, 15) * 1000,
    libraryFile: e.LIBRARY_FILE || path.join(__dirname, "..", "data", "library.json"),
  };
}

module.exports = { getConfig };
