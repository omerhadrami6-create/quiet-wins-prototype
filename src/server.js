// Quiet Wins prototype – web server and API (the studio-owned orchestration layer).
// Captain's Choice and the private writing space run entirely in the browser and never call this server
// with user writing. Only the Story Studio sends text here, after a separate consent screen.
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { getConfig } = require("./config");
const { Library } = require("./library");
const { Store } = require("./store");
const { createStory, SUPPORT } = require("./storyService");
const { MAX_CHARS } = require("./safety");
const { isConfigured, dataNotice } = require("./gateway");

function safeEqual(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function createApp(cfg = getConfig(), deps = {}) {
  const library = deps.library || new Library(cfg.libraryFile, { allowSample: cfg.allowSample });
  const store = deps.store || new Store({ retentionDays: cfg.retentionDays });
  const app = express();
  app.set("trust proxy", 1); // correct visitor IPs behind Render's proxy
  app.disable("x-powered-by");

  // Security headers (NFR4)
  app.use((req, res, next) => {
    res.set({
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cross-Origin-Opener-Policy": "same-origin",
    });
    if (req.secure) res.set("Strict-Transport-Security", "max-age=31536000");
    next();
  });
  app.use(express.json({ limit: "8kb" }));

  // ---- helpers -------------------------------------------------------
  const requireAccess = (req, res, next) => {
    if (!cfg.accessCode || safeEqual(req.get("x-access-code"), cfg.accessCode)) return next();
    res.status(401).json({ type: "error", message: "Please enter the tester access code on the welcome screen." });
  };
  const requireAdmin = (req, res, next) => {
    if (safeEqual(req.get("x-admin-code"), cfg.adminCode)) return next();
    res.status(401).json({ error: "Admin code required" });
  };
  const hits = new Map(); // ip -> timestamps (rate limiting, protects the free AI allowance)
  const rateLimit = (req, res, next) => {
    const now = Date.now(), win = 10 * 60 * 1000;
    const list = (hits.get(req.ip) || []).filter((t) => now - t < win);
    if (list.length >= cfg.perUserLimit) {
      return res.status(429).json({ type: "error", message: "You’ve written a lot of stories in a short time. Take a short break and try again in a few minutes." });
    }
    if (store.countToday() >= cfg.dailyLimit) {
      return res.status(429).json({ type: "error", message: "Story Studio has reached its limit for today. Please try again tomorrow." });
    }
    list.push(now); hits.set(req.ip, list); next();
  };

  // ---- public API ----------------------------------------------------
  app.get("/api/health", (req, res) => res.json({ ok: true, provider: cfg.provider, providerReady: isConfigured(cfg.provider, cfg), demoMode: cfg.provider === "mock" }));

  app.get("/api/config", (req, res) => {
    const live = cfg.provider !== "mock" && isConfigured(cfg.provider, cfg);
    res.json({
      themes: library.themes(),
      voices: library.voices().map(({ id, label, description, available }) => ({ id, label, description, available })),
      accessCodeRequired: Boolean(cfg.accessCode),
      maxChars: MAX_CHARS,
      demoMode: !live,
      sampleContent: cfg.allowSample,
      support: SUPPORT,
      storyStudioData: { ...dataNotice(live ? cfg.provider : "mock"), hostedIn: cfg.hostingLocation, retentionDays: cfg.retentionDays },
    });
  });

  // Studio content only (activities, prompts, endings, proverbs). Contains no user data.
  app.get("/api/content/public", (req, res) => res.json(library.publicContent()));

  app.post("/api/access", (req, res) => {
    if (!cfg.accessCode || safeEqual(req.body && req.body.code, cfg.accessCode)) return res.json({ ok: true });
    res.status(401).json({ ok: false, message: "That code doesn’t look right. Please check with the Group 13 team." });
  });

  app.post("/api/story", requireAccess, rateLimit, async (req, res, next) => {
    try {
      const { text, themeId, voiceId, adultConfirmed, consent } = req.body || {};
      const out = await createStory({ text, themeId, voiceId, adultConfirmed, consent }, { cfg, library, store });
      res.status(out.status).json(out.body);
    } catch (e) { next(e); }
  });

  app.post("/api/report", requireAccess, (req, res) => {
    const { story, reason } = req.body || {};
    if (!story || typeof story.text !== "string") return res.status(400).json({ ok: false });
    store.stats.reports++;
    store.logEvent({ stage: "user_report", category: "reported_story", reason: String(reason || "").slice(0, 200),
      story: { title: String(story.title || "").slice(0, 80), text: String(story.text).slice(0, 1500), proverbId: story.proverbId || null } });
    res.json({ ok: true, message: "Thank you. The Quiet Wins team will review this story." });
  });

  // ---- admin API (FR9) -----------------------------------------------
  app.post("/api/admin/login", (req, res) => (safeEqual(req.body && req.body.code, cfg.adminCode) ? res.json({ ok: true }) : res.status(401).json({ ok: false })));
  app.get("/api/admin/summary", requireAdmin, (req, res) => res.json({ ...store.summary(), provider: cfg.provider, fallbackProvider: cfg.fallbackProvider,
    model: cfg[cfg.provider] ? cfg[cfg.provider].model : "demo-template", allowSampleContent: cfg.allowSample, dailyLimit: cfg.dailyLimit,
    liveAi: cfg.provider !== "mock" && isConfigured(cfg.provider, cfg), paidTierConfirmed: cfg.paidTierConfirmed }));
  app.get("/api/admin/content", requireAdmin, (req, res) => res.json({ voices: library.data.voices, themes: library.themes(), items: library.items(), editsPersist: library.editsPersist }));
  app.patch("/api/admin/content/:id", requireAdmin, (req, res) => {
    try { const it = library.update(req.params.id, req.body || {}, "studio-admin"); return it ? res.json(it) : res.status(404).json({ error: "Not found" }); }
    catch (e) { res.status(400).json({ error: e.message }); }
  });
  app.post("/api/admin/content", requireAdmin, (req, res) => {
    try { res.status(201).json(library.add(req.body || {}, "studio-admin")); } catch (e) { res.status(400).json({ error: e.message }); }
  });
  app.get("/api/admin/events", requireAdmin, (req, res) => { store.purge(); res.json(store.events); });
  app.post("/api/admin/events/:id/review", requireAdmin, (req, res) => {
    const ev = store.reviewEvent(req.params.id, req.body && req.body.outcome);
    return ev ? res.json(ev) : res.status(404).json({ error: "Not found" });
  });

  // ---- pages -----------------------------------------------------------
  app.use(express.static(path.join(__dirname, "..", "public"), { extensions: ["html"], maxAge: "1h" }));
  app.get("/admin", (req, res) => res.sendFile(path.join(__dirname, "..", "public", "admin.html")));

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err.type === "entity.too.large") return res.status(413).json({ type: "error", message: "That’s too long. Please keep it short." });
    console.error("Unexpected error:", err.message);
    res.status(500).json({ type: "error", message: "Something went wrong on our side. Please try again." });
  });

  app.locals = { ...app.locals, library, store, cfg };
  return app;
}

// One app instance, built from the settings. Vercel (and similar hosts) import this file and use the
// exported app; running "npm start" locally (or on Render) starts a normal server instead.
const app = createApp(getConfig());

if (require.main === module) {
  const cfg = app.locals.cfg;
  app.listen(cfg.port, () => {
    const ready = isConfigured(cfg.provider, cfg);
    console.log(`\n  Quiet Wins prototype is running at http://localhost:${cfg.port}`);
    const why = cfg.provider === "mock" ? " (demo mode, no AI key needed)" : ready ? " (key found, paid tier confirmed)"
      : !cfg[cfg.provider] || !cfg[cfg.provider].key ? " (NO KEY: using demo mode)" : " (AI_PAID_TIER_CONFIRMED is not true: using demo mode)";
    console.log(`  Story Studio AI: ${cfg.provider}${why}`);
    console.log(`  Tester access code: ${cfg.accessCode ? "on" : "off"}   Admin page: http://localhost:${cfg.port}/admin`);
    if (cfg.adminCode === "change-me-admin") console.log("  WARNING: change ADMIN_CODE before putting the app online.");
    console.log("");
  });
}

module.exports = app;            // the default export Vercel looks for
module.exports.createApp = createApp; // used by the tests and scripts
