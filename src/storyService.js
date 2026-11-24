// The orchestration pipeline (SDD section 6.1):
//   input safety check -> retrieval (RAG) -> prompt -> model gateway -> output safety check -> AI label
// with one rewrite attempt, a fallback provider, and support signposting on distress.
const { checkInput, checkOutput, checkContent } = require("./safety");
const { retrieve } = require("./retrieval");
const { buildSystemPrompt, buildUserPrompt, buildRetryNote, parseModelJson, PROMPT_VERSION } = require("./prompts");
const { getProvider, isConfigured } = require("./gateway");

// Support services agreed with the client. Final wording must be reviewed by a qualified
// youth mental health professional before any pilot (client feedback, point 4).
const SUPPORT = {
  title: "It sounds like things might be hard right now",
  message: "You don’t have to go through it alone. Talking to a real person can help. These services are free and confidential.",
  services: [
    { name: "Lifeline", phone: "13 11 14", tel: "131114", note: "24-hour crisis support", url: "https://www.lifeline.org.au" },
    { name: "13YARN", phone: "13 92 76", tel: "139276", note: "24/7 crisis support for Aboriginal and Torres Strait Islander people", url: "https://www.13yarn.org.au" },
    { name: "Kids Helpline", phone: "1800 55 1800", tel: "1800551800", note: "For young people aged 5 to 25, any time", url: "https://kidshelpline.com.au" },
  ],
  emergency: "If you or someone else is in danger right now, call 000.",
  note: "Quiet Wins is a creative space, not a counselling or crisis service. Draft wording, pending review by a youth mental health professional.",
};


function estimateCost(usage, cfg) {
  return (usage.input / 1e6) * cfg.priceInPerM + (usage.output / 1e6) * cfg.priceOutPerM;
}

async function callProvider(name, req, cfg) {
  const p = getProvider(name);
  return p.generate({ ...req, cfg, timeoutMs: cfg.timeoutMs });
}

// Try one provider: generate, parse, check; if the draft fails the output check, ask once for a rewrite.
async function tryProvider(name, ctx, cfg, store) {
  let user = ctx.user;
  const usage = { input: 0, output: 0 };
  let lastWhy = "unknown";
  let model = name;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const r = await callProvider(name, { system: ctx.system, user, meta: ctx.meta }, cfg);
    model = r.model; usage.input += r.usage.input; usage.output += r.usage.output;
    if (r.blocked) { lastWhy = "provider_safety_block"; }
    else {
      const parsed = parseModelJson(r.text);
      if (!parsed) lastWhy = "unreadable_reply";
      else {
        const chk = checkOutput(parsed.story);
        const linkChk = parsed.proverbLink ? checkContent(parsed.proverbLink) : { ok: true };
        if (chk.ok && linkChk.ok) return { ok: true, parsed, words: chk.words, usage, model, attempts: attempt };
        lastWhy = chk.ok ? linkChk.why : chk.why;
      }
    }
    store.stats.outputRejected++;
    store.logEvent({ stage: "output", category: lastWhy, provider: name, attempt });
    user = ctx.user + buildRetryNote(lastWhy);
  }
  return { ok: false, why: lastWhy, usage, model };
}

async function createStory(input, { cfg, library, store }) {
  const started = Date.now();
  const text = String(input.text || "").trim();
  // Adults only for testing and the initial pilot (client feedback, point 6).
  if (input.adultConfirmed !== true) return { status: 400, body: { type: "error", message: "Please confirm you are 18 or older on the welcome screen first." } };
  // Sending words to an AI service must be a separate, informed choice (client feedback, point 4).
  if (input.consent !== true) return { status: 400, body: { type: "error", message: "Please read and accept the Story Studio consent screen first." } };

  // 1. Input safety check
  const chk = checkInput(text);
  if (chk.action === "support") {
    store.stats.supportShown++;
    store.logEvent({ stage: "input", category: chk.category, action: "support_shown" });
    return { status: 200, body: { type: "support", support: SUPPORT } };
  }
  if (chk.action === "block") {
    store.stats.blocked++;
    if (!["empty", "too_short", "too_long"].includes(chk.category)) store.logEvent({ stage: "input", category: chk.category, action: "blocked" });
    return { status: 200, body: { type: "blocked", category: chk.category, message: chk.message } };
  }

  // 2. Retrieval of approved content
  const theme = library.theme(input.themeId) || library.themes()[0];
  const voice = library.voice(input.voiceId) || library.voice("storyteller");
  const { proverb, world } = retrieve(library, { themeId: theme.id, text });
  if (!proverb || !world.length) {
    return { status: 503, body: { type: "error", message: "The content library has no approved content yet. The studio needs to approve some items in the admin page." } };
  }

  // 3. Prompts
  const ctx = {
    system: buildSystemPrompt({ voice }),
    user: buildUserPrompt({ text, theme, world, proverb }),
    meta: { text, theme, world, proverb, voiceId: voice.id },
  };

  // 4. Gateway with fallback
  const order = [cfg.provider];
  if (cfg.fallbackProvider && cfg.fallbackProvider !== cfg.provider) order.push(cfg.fallbackProvider);
  let result = null, used = null, fellBack = false, totalUsage = { input: 0, output: 0 };
  for (let i = 0; i < order.length; i++) {
    const name = order[i];
    if (!isConfigured(name, cfg)) { store.stats.providerErrors++; store.logEvent({ stage: "provider", category: "not_configured", provider: name }); continue; }
    try {
      const r = await tryProvider(name, ctx, cfg, store);
      totalUsage.input += r.usage.input; totalUsage.output += r.usage.output;
      if (r.ok) { result = r; used = name; fellBack = i > 0; break; }
    } catch (e) {
      store.stats.providerErrors++;
      store.logEvent({ stage: "provider", category: e.code === "TIMEOUT" ? "timeout" : "provider_error", provider: name, detail: String(e.message).slice(0, 160) });
    }
  }
  if (fellBack) store.stats.fallbacks++;

  if (!result) {
    return { status: 200, body: { type: "blocked", category: "no_safe_story",
      message: "Story Studio couldn’t write a story it was happy with this time. Please try again, maybe with slightly different words." } };
  }

  // 5. Label and return
  const demo = used === "mock";
  const latencyMs = Date.now() - started;
  const costUsd = demo ? 0 : estimateCost(totalUsage, cfg);
  store.recordStory({ provider: used, model: result.model, latencyMs, usage: totalUsage, costUsd, demo });
  return {
    status: 200,
    body: {
      type: "story",
      story: {
        title: result.parsed.title,
        text: result.parsed.story,
        proverbLink: result.parsed.proverbLink,
        words: result.words,
        theme: theme.label,
        voice: voice.label,
        proverb: { id: proverb.id, title: proverb.title, original: proverb.original || "", text: proverb.text, meaning: proverb.meaning, source: proverb.source, status: proverb.status },
        contentUsed: world.map((w) => ({ id: w.id, title: w.title, status: w.status })),
        label: demo ? "Demo mode: written from a template, not by AI" : "Created with AI · checked against approved content",
        demo,
        createdAt: new Date().toISOString(),
      },
      meta: { provider: used, model: result.model, fellBack, latencyMs, attempts: result.attempts, promptVersion: PROMPT_VERSION },
    },
  };
}

module.exports = { createStory, SUPPORT, estimateCost };
