// Quiet Wins prototype v2 – front end. No framework, no tracking, no cookies, no analytics.
//
// PRIVACY RULE (client feedback, point 4): text typed in Captain's Choice or Private writing
// is never passed to api(). The only function that sends user text is createStory(), and it
// runs only after the Story Studio consent screen. scripts/privacy-check.js proves this in a browser.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const KEYS = { journal: "qw.journal", stories: "qw.stories", settings: "qw.settings" };

  const state = {
    config: null, content: null, accessCode: "", adult: false, consent: false,
    story: null, back: "home", supportReturn: "home",
    cc: { options: [], activity: null, prompt: null, writing: "", decided: false },
    speaking: false,
  };

  // ---------- storage on this device only (wrapped: storage can be blocked) ----------
  const local = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  };
  const settings = () => ({ supportCheck: true, ...local.get(KEYS.settings, {}) });
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

  // ---------- screens ----------
  const PRIVATE_SCREENS = ["support", "privacy", "saved"];
  function show(name) {
    if (!PRIVATE_SCREENS.includes(name)) state.back = name;
    document.querySelectorAll("[data-screen]").forEach((s) => { s.hidden = s.id !== "s-" + name; });
    $("nav-home").hidden = !state.adult || name === "home" || name === "welcome";
    const h = document.querySelector(`#s-${name} h2`);
    if (h) h.focus();
    window.scrollTo(0, 0);
    if (name !== "story") stopSpeaking();
  }
  const announce = (msg) => { $("announcer").textContent = msg; };
  function el(tag, attrs = {}, text) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (v === true) e.setAttribute(k, ""); else if (v !== false && v != null) e.setAttribute(k, v); }
    if (text != null) e.textContent = text;
    return e;
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- API (studio content and Story Studio only) ----------
  async function api(path, body) {
    const res = await fetch(path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-access-code": state.accessCode }, body: body ? JSON.stringify(body) : undefined });
    let data = {}; try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok && !data.type) data.type = "error";
    data.httpStatus = res.status;
    return data;
  }

  // ---------- timer (a gentle guide, never a pressure) ----------
  function makeTimer(display, button, onEnd) {
    let left = 0, total = 0, handle = null;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const render = () => { display.textContent = fmt(left); };
    const stop = () => { clearInterval(handle); handle = null; button.textContent = left > 0 && left < total ? "Resume timer" : "Start timer"; };
    return {
      set(minutes) { stop(); total = left = Math.max(0, Math.round(minutes * 60)); render(); button.textContent = "Start timer"; },
      toggle() {
        if (handle) { stop(); return; }
        if (left <= 0) left = total;
        button.textContent = "Pause timer"; announce(`Timer started: ${Math.round(left / 60)} minutes.`);
        handle = setInterval(() => {
          left--; render();
          if (left === 60) announce("One minute left. No rush.");
          if (left <= 0) { stop(); announce("Time’s up. Finish your thought if you like."); if (onEnd) onEnd(); }
        }, 1000);
      },
      stop,
    };
  }

  // ---------- start ----------
  async function init() {
    try { [state.config, state.content] = await Promise.all([api("/api/config"), api("/api/content/public")]); } catch { state.config = null; }
    if (!state.config || !state.config.themes || !state.content || !state.content.activities) {
      $("welcome-error").textContent = "Quiet Wins can’t reach its server right now. Please refresh in a moment.";
      $("welcome-error").hidden = false; return;
    }
    $("demo-banner").hidden = !state.config.demoMode;
    $("code-card").hidden = !state.config.accessCodeRequired;
    state.accessCode = session.get("qw.code") || "";
    if (state.accessCode) $("access-code").value = state.accessCode;
    $("set-check").checked = settings().supportCheck;
    renderSupport(false);
    buildStudioChips();
    if (session.get("qw.adult") === "yes") { state.adult = true; show("home"); }
  }

  $("welcome-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("welcome-error"); err.hidden = true;
    if (!$("adult").checked) { err.textContent = "This prototype is for adults only. Please confirm you are 18 or older."; err.hidden = false; return; }
    if (state.config.accessCodeRequired) {
      const code = $("access-code").value.trim();
      const r = await api("/api/access", { code });
      if (!r.ok) { err.textContent = r.message || "That code doesn’t look right."; err.hidden = false; $("access-code").focus(); return; }
      state.accessCode = code; session.set("qw.code", code);
    }
    state.adult = true; session.set("qw.adult", "yes");
    show("home");
  });

  // ---------- home ----------
  $("go-captain").addEventListener("click", startCaptain);
  $("go-private").addEventListener("click", startPrivate);
  $("go-studio").addEventListener("click", () => startStudio(""));
  $("go-saved").addEventListener("click", () => openSaved());
  $("nav-home").addEventListener("click", () => show("home"));

  // ---------- on-device support check ----------
  // Returns true if support was shown. Runs only in this browser; stores and sends nothing.
  function supportCheck(text, returnTo) {
    if (!settings().supportCheck || !window.QWSupportCheck) return false;
    if (!window.QWSupportCheck.needsSupport(text).needed) return false;
    state.supportReturn = returnTo;
    renderSupport(true);
    show("support");
    return true;
  }
  function renderSupport(triggered) {
    const sp = state.config.support;
    $("support-title").textContent = triggered ? "If things feel heavy right now" : "Talk to a real person";
    $("support-msg").textContent = sp.message;
    const box = $("support-services"); box.textContent = "";
    sp.services.forEach((svc) => {
      const d = el("div", { class: "svc" });
      d.append(el("a", { class: "call", href: `tel:${svc.tel}` }, `${svc.name} · ${svc.phone}`), el("span", { class: "hint" }, svc.note));
      box.append(d);
    });
    $("support-emergency").textContent = sp.emergency;
    $("support-note").textContent = sp.note;
    $("support-local").hidden = !triggered;
    $("support-continue").textContent = triggered ? "Continue" : "Back";
  }
  $("nav-support").addEventListener("click", () => { state.supportReturn = state.back; renderSupport(false); show("support"); });
  $("support-continue").addEventListener("click", () => {
    const to = state.supportReturn || "home";
    if (to === "cc-end") return finishCaptain();
    show(state.adult ? to : "welcome");
  });

  // ---------- Captain's Choice ----------
  function twoOptions() {
    const acts = state.content.activities;
    const body = acts.filter((a) => a.group === "move" || a.group === "calm");
    const mind = acts.filter((a) => a.group === "write" || a.group === "create");
    const prev = state.cc.options.map((o) => o.id);
    const fresh = (list) => { const f = list.filter((a) => !prev.includes(a.id)); return pick(f.length ? f : list); };
    return [fresh(body), fresh(mind)].filter(Boolean);
  }
  function renderOptions() {
    const box = $("cc-options"); box.textContent = "";
    state.cc.options.forEach((a) => {
      const b = el("button", { type: "button", class: "choice" });
      b.append(el("span", { class: "c-title" }, a.title), el("span", { class: "c-text" }, a.text),
        el("span", { class: "c-meta" }, a.kind === "story" ? "About 3 minutes · uses Story Studio (asks first)" : `About ${a.minutes} minutes`));
      b.addEventListener("click", () => chooseActivity(a));
      box.append(b);
    });
  }
  function startCaptain() {
    state.cc = { options: [], activity: null, prompt: null, writing: "", decided: false };
    state.cc.options = twoOptions(); renderOptions(); show("cc-choose");
  }
  $("cc-shuffle").addEventListener("click", () => { state.cc.options = twoOptions(); renderOptions(); announce("Two new options."); });
  $("cc-not-today").addEventListener("click", () => { show("home"); announce("That’s okay. Come back whenever you like."); });

  const actTimer = makeTimer($("act-timer"), $("act-timer-btn"));
  const ccwTimer = makeTimer($("ccw-timer"), $("ccw-timer-btn"));
  $("act-timer-btn").addEventListener("click", () => actTimer.toggle());
  $("ccw-timer-btn").addEventListener("click", () => ccwTimer.toggle());

  function chooseActivity(a) {
    state.cc.activity = a;
    if (a.kind === "story") { startStudio(prefillFor(a)); return; }
    if (a.kind === "write") { startCaptainWriting(a.minutes); return; }
    $("act-title").textContent = a.title;
    $("act-text").textContent = a.text;
    actTimer.set(a.minutes);
    show("cc-activity");
  }
  $("act-done").addEventListener("click", () => { actTimer.stop(); startCaptainWriting(3); });

  function startCaptainWriting(minutes) {
    const group = state.cc.activity ? state.cc.activity.group : "write";
    const prompts = state.content.prompts.filter((p) => (p.after || []).includes(group));
    state.cc.prompt = pick(prompts.length ? prompts : state.content.prompts);
    $("ccw-prompt").textContent = state.cc.prompt.text;
    $("ccw-text").value = "";
    ccwTimer.set(minutes || 3);
    show("cc-write");
  }
  $("ccw-done").addEventListener("click", () => {
    ccwTimer.stop();
    state.cc.writing = $("ccw-text").value;
    $("ccw-text").value = ""; // the text now lives only in memory until the user keeps it or lets it go
    if (state.cc.writing.trim() && supportCheck(state.cc.writing, "cc-end")) return;
    finishCaptain();
  });

  function finishCaptain() {
    $("end-text").textContent = pick(state.content.endings).text;
    const pv = pick(state.content.proverbs);
    $("end-pv-title").textContent = pv.title;
    $("end-pv-text").textContent = pv.text;
    $("end-pv-text").hidden = repeatsTitle(pv.text, pv.title);
    $("end-pv-meaning").textContent = pv.meaning;
    $("end-pv-source").textContent = "Source: " + pv.source;
    setStatus($("end-pv-status"), pv.status);
    const hasWriting = Boolean(state.cc.writing.trim());
    $("end-keep-card").hidden = !hasWriting;
    $("end-msg").hidden = true;
    show("cc-end");
  }
  $("end-keep").addEventListener("click", () => {
    keepJournal(state.cc.writing, state.cc.prompt ? state.cc.prompt.text : "", "Captain’s Choice");
    state.cc.writing = ""; $("end-keep-card").hidden = true;
    message($("end-msg"), "ok", "Kept on this device. Find it under “My saved writing and stories”.");
  });
  $("end-letgo").addEventListener("click", () => {
    state.cc.writing = ""; $("end-keep-card").hidden = true;
    message($("end-msg"), "ok", "Let go. Your writing has been cleared and was never saved.");
  });
  $("end-gift").addEventListener("click", () => { state.cc.writing = ""; startStudio(prefillFor(state.cc.activity)); });
  $("end-home").addEventListener("click", () => { state.cc.writing = ""; show("home"); });

  // The gift's suggested win comes from the activity they chose, never from their private writing.
  function prefillFor(a) {
    if (!a || a.kind === "story") return "";
    return `Today my energy was low, but I still chose to do one small thing: ${a.title.charAt(0).toLowerCase()}${a.title.slice(1)}.`;
  }

  // ---------- Private writing ----------
  const pwTimer = makeTimer($("pw-timer"), $("pw-timer-btn"));
  $("pw-timer-btn").addEventListener("click", () => pwTimer.toggle());
  document.querySelectorAll('input[name="pwmin"]').forEach((r) => r.addEventListener("change", () => {
    const m = Number(r.value); $("pw-timer").hidden = $("pw-timer-btn").hidden = m === 0; pwTimer.set(m);
  }));
  function newPrompt() { $("pw-prompt").textContent = pick(state.content.prompts).text; }
  function startPrivate() { newPrompt(); $("pw-msg").hidden = true; show("private"); }
  $("pw-new-prompt").addEventListener("click", newPrompt);
  $("pw-keep").addEventListener("click", () => {
    const text = $("pw-text").value;
    if (!text.trim()) { message($("pw-msg"), "warn", "There’s nothing to keep yet."); return; }
    pwTimer.stop();
    keepJournal(text, $("pw-prompt").textContent, "Private writing");
    $("pw-text").value = "";
    message($("pw-msg"), "ok", "Kept on this device only.");
    supportCheck(text, "private");
  });
  $("pw-clear").addEventListener("click", () => { $("pw-text").value = ""; pwTimer.stop(); message($("pw-msg"), "ok", "Cleared. Nothing was saved."); });
  $("pw-saved").addEventListener("click", () => openSaved());

  function keepJournal(text, prompt, from) {
    const list = local.get(KEYS.journal, []);
    list.unshift({ id: uid(), text, prompt, from, createdAt: new Date().toISOString() });
    local.set(KEYS.journal, list.slice(0, 200));
  }

  // ---------- Story Studio ----------
  function buildStudioChips() {
    const v = $("voice-chips"); v.textContent = "";
    state.config.voices.forEach((voice, i) => {
      const lab = el("label", { class: "chip" });
      lab.append(el("input", { type: "radio", name: "voice", value: voice.id, disabled: !voice.available, checked: i === 0 && voice.available }),
        el("span", {}, voice.available ? voice.label : `${voice.label} (coming soon)`));
      v.append(lab);
    });
    const t = $("theme-chips"); t.textContent = "";
    state.config.themes.forEach((theme, i) => {
      const lab = el("label", { class: "chip" });
      lab.append(el("input", { type: "radio", name: "theme", value: theme.id, checked: i === 0 }), el("span", {}, theme.label));
      t.append(lab);
    });
    const d = state.config.storyStudioData;
    $("cs-host").textContent = `hosted on ${d.hostedIn}`;
    $("cs-provider").textContent = d.name;
    $("cs-provider-detail").textContent = d.detail;
    if (state.config.demoMode) $("studio-tag").textContent = "Demo: no AI yet · asks you first";
    $("cs-sum-ai").textContent = state.config.demoMode
      ? "No AI is used in this demo. Our server writes the story from a template."
      : `Your win is sent to ${d.name} to write the story.`;
    $("cs-days").textContent = String(d.retentionDays);
  }
  function startStudio(prefill) {
    $("win").value = prefill || ""; $("win").dispatchEvent(new Event("input"));
    $("win-prefill").hidden = !prefill;
    $("write-msg").hidden = true;
    if (state.consent) { show("write"); return; }
    $("cs-agree").checked = false; $("cs-error").hidden = true;
    show("consent");
  }
  $("cs-continue").addEventListener("click", () => {
    if (!$("cs-agree").checked) { $("cs-error").textContent = "Please tick the box if you’re happy to continue, or choose “No thanks”."; $("cs-error").hidden = false; return; }
    state.consent = true; show("write");
  });
  $("cs-no").addEventListener("click", () => show("home"));

  const win = $("win");
  win.addEventListener("input", () => {
    const n = win.value.length, max = state.config ? state.config.maxChars : 300;
    $("win-count").textContent = `${n} / ${max}`; $("win-count").classList.toggle("over", n > max);
  });

  const STEPS = ["Checking your words", "Finding an approved proverb", "Writing your story", "Checking the story"];
  let stepTimer = null;
  $("write-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("write-msg"); msg.hidden = true;
    const text = win.value.trim();
    if (!text) { message(msg, "warn", "Please write a few words about your quiet win first."); win.focus(); return; }
    // On-device check first: if someone may need support, their words are not sent at all.
    if (supportCheck(text, "write")) { win.value = ""; win.dispatchEvent(new Event("input")); return; }
    const voiceId = (document.querySelector('input[name="voice"]:checked') || {}).value;
    const themeId = (document.querySelector('input[name="theme"]:checked') || {}).value;
    $("create-btn").disabled = true;
    show("loading");
    let i = 0; $("loading-step").textContent = STEPS[0];
    stepTimer = setInterval(() => { i = Math.min(i + 1, STEPS.length - 1); $("loading-step").textContent = STEPS[i]; }, 1100);
    const r = await createStory({ text, voiceId, themeId });
    clearInterval(stepTimer); $("create-btn").disabled = false;
    if (r.type === "story") {
      state.story = { ...r.story, id: uid() };
      renderStory(false); show("story"); announce("Your story is ready.");
    } else if (r.type === "support") {
      win.value = ""; win.dispatchEvent(new Event("input"));
      state.supportReturn = "home"; renderSupport(true); $("support-local").hidden = true; show("support");
    } else {
      if (r.httpStatus === 401) { state.adult = false; show("welcome"); message($("welcome-error"), "err", r.message); return; }
      show("write"); message(msg, "warn", r.message || "Something went wrong. Please try again."); win.focus();
    }
  });

  // The ONLY place user-typed text leaves the device, and only after consent.
  async function createStory({ text, voiceId, themeId }) {
    if (!state.consent || !state.adult) return { type: "error", message: "Please accept the Story Studio consent screen first." };
    try { return await api("/api/story", { text, voiceId, themeId, adultConfirmed: true, consent: true }); }
    catch { return { type: "error", message: "Story Studio can’t reach its server. Please check your connection and try again." }; }
  }

  function setStatus(node, status) {
    node.textContent = status === "approved" ? "Approved" : "Sample · pending cultural review";
    node.classList.toggle("approved", status === "approved");
  }
  // Symbols such as "Aya (the fern)" have no separate saying, so their text only repeats the title.
  function repeatsTitle(text, title) {
    const words = (v) => String(v || "").toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((w) => w && w !== "the");
    const t = new Set(words(title));
    const w = words(text);
    return w.length > 0 && w.every((x) => t.has(x));
  }
  function renderStory(fromSaved) {
    const s = state.story;
    $("story-label").textContent = (s.demo ? "◇ " : "✦ ") + s.label;
    $("story-label").classList.toggle("demo", Boolean(s.demo));
    $("story-title").textContent = s.title;
    const body = $("story-text"); body.textContent = "";
    s.text.split(/\n+/).forEach((para) => body.append(el("p", {}, para)));
    $("pv-title").textContent = s.proverb.title;
    $("pv-orig").hidden = !s.proverb.original; $("pv-orig").textContent = s.proverb.original || "";
    $("pv-text").textContent = s.proverb.text;
    $("pv-text").hidden = repeatsTitle(s.proverb.text, s.proverb.title);
    $("pv-meaning").textContent = s.proverb.meaning;
    $("pv-link").textContent = s.proverbLink || "";
    $("pv-source").textContent = "Source: " + s.proverb.source;
    setStatus($("pv-status"), s.proverb.status);
    $("story-msg").hidden = true;
    $("save-btn").textContent = fromSaved ? "Kept ✓" : "Keep on this device";
    $("save-btn").disabled = Boolean(fromSaved);
    $("listen-btn").hidden = !("speechSynthesis" in window);
    stopSpeaking();
  }
  $("save-btn").addEventListener("click", () => {
    const list = local.get(KEYS.stories, []);
    if (!list.some((x) => x.id === state.story.id)) list.unshift(state.story);
    if (!local.set(KEYS.stories, list.slice(0, 100))) { message($("story-msg"), "err", "This browser won’t let us save. Try “Share as image” instead."); return; }
    $("save-btn").textContent = "Kept ✓"; $("save-btn").disabled = true;
    message($("story-msg"), "ok", "Kept on this device only.");
  });
  $("story-home").addEventListener("click", () => show("home"));

  // Narration: the browser's built-in voice, free and private.
  function stopSpeaking() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    state.speaking = false;
    const b = $("listen-btn"); if (b) { b.textContent = "▶ Listen"; b.setAttribute("aria-pressed", "false"); }
  }
  $("listen-btn").addEventListener("click", () => {
    if (state.speaking) { stopSpeaking(); return; }
    const s = state.story;
    const u = new SpeechSynthesisUtterance(`${s.title}. ${s.text} ${s.proverb.title}. ${s.proverb.meaning}`);
    u.lang = "en-AU"; u.rate = 0.95; u.onend = stopSpeaking;
    speechSynthesis.speak(u);
    state.speaking = true; $("listen-btn").textContent = "■ Stop"; $("listen-btn").setAttribute("aria-pressed", "true");
  });

  // Share as image: story, proverb and AI label only, made in the browser.
  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  $("share-btn").addEventListener("click", () => {
    const s = state.story, W = 1080, H = 1350, pad = 90;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#FBF6EC"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#14555F"; x.fillRect(0, 0, W, 170);
    const cols = ["#E2A33B", "#1A7F91", "#F5D9A8"]; for (let i = 0; i < W; i += 54) { x.fillStyle = cols[(i / 54) % 3]; x.fillRect(i, 170, 54, 14); }
    x.fillStyle = "#F5D9A8"; x.font = "600 30px system-ui, sans-serif"; x.fillText("QUIET WINS", pad, 80);
    x.fillStyle = "#FFFFFF"; x.font = "700 46px system-ui, sans-serif"; x.fillText("Story Studio", pad, 135);
    x.fillStyle = "#1F2A30"; x.font = "700 52px Georgia, serif";
    let y = 290; wrap(x, s.title, W - 2 * pad).forEach((l) => { x.fillText(l, pad, y); y += 62; });
    y += 10; let size = 34; x.font = `${size}px Georgia, serif`;
    let lines = wrap(x, s.text, W - 2 * pad);
    while (lines.length * size * 1.45 > 640 && size > 22) { size -= 2; x.font = `${size}px Georgia, serif`; lines = wrap(x, s.text, W - 2 * pad); }
    lines.forEach((l) => { x.fillText(l, pad, y); y += size * 1.45; });
    y = Math.max(y + 20, 1030);
    x.fillStyle = "#FFF8EA"; x.fillRect(pad, y, W - 2 * pad, 170); x.fillStyle = "#E2A33B"; x.fillRect(pad, y, 10, 170);
    x.fillStyle = "#7A4C0A"; x.font = "700 30px system-ui, sans-serif"; x.fillText(s.proverb.title, pad + 34, y + 50);
    x.fillStyle = "#1F2A30"; x.font = "26px system-ui, sans-serif";
    let py = y + 92; wrap(x, s.proverb.meaning, W - 2 * pad - 60).slice(0, 2).forEach((l) => { x.fillText(l, pad + 34, py); py += 36; });
    x.fillStyle = "#4D5B60"; x.font = "24px system-ui, sans-serif";
    x.fillText(s.demo ? "Demo story · Quiet Wins Story Studio" : "Created with AI · Quiet Wins Story Studio", pad, H - 50);
    const a = el("a", { href: c.toDataURL("image/png"), download: "my-quiet-win.png" });
    document.body.append(a); a.click(); a.remove();
    announce("Image downloaded.");
  });

  // Report a story (shares the story text only).
  const dlg = $("report-dialog");
  $("report-btn").addEventListener("click", () => { if (dlg.showModal) dlg.showModal(); });
  $("report-cancel").addEventListener("click", () => dlg.close());
  $("report-form").addEventListener("submit", async (e) => {
    e.preventDefault(); dlg.close();
    const s = state.story;
    const r = await api("/api/report", { story: { title: s.title, text: s.text, proverbId: s.proverb.id }, reason: $("report-reason").value });
    message($("story-msg"), r.ok ? "ok" : "err", r.ok ? r.message : "Sorry, the report couldn’t be sent. Please try again.");
  });

  // ---------- saved on this device ----------
  function openSaved() { $("saved-msg").hidden = true; renderSaved(); show("saved"); }
  function renderSaved() {
    const j = $("saved-journal"); j.textContent = "";
    const journal = local.get(KEYS.journal, []);
    if (!journal.length) j.append(el("p", { class: "hint" }, "Nothing kept yet."));
    journal.forEach((entry) => {
      const card = el("div", { class: "card saved-entry" });
      const top = el("div", { class: "saved-item" });
      const info = el("div");
      info.append(el("h3", {}, entry.from), el("p", { class: "hint" }, new Date(entry.createdAt).toLocaleString("en-AU")));
      const del = el("button", { type: "button", class: "small-btn", "aria-label": "Delete this entry" }, "Delete");
      del.addEventListener("click", () => { local.set(KEYS.journal, local.get(KEYS.journal, []).filter((x) => x.id !== entry.id)); renderSaved(); announce("Deleted."); });
      top.append(info, del); card.append(top);
      if (entry.prompt) card.append(el("p", { class: "hint mt6 m0b" }, "Prompt: " + entry.prompt));
      card.append(el("p", { class: "preview" }, entry.text));
      j.append(card);
    });
    const st = $("saved-stories"); st.textContent = "";
    const stories = local.get(KEYS.stories, []);
    if (!stories.length) st.append(el("p", { class: "hint" }, "No stories kept yet."));
    stories.forEach((s) => {
      const card = el("div", { class: "card" });
      const top = el("div", { class: "saved-item" });
      const info = el("div");
      info.append(el("h3", {}, s.title), el("p", { class: "hint" }, `${new Date(s.createdAt).toLocaleDateString("en-AU")} · ${s.proverb.title}`));
      const actions = el("div", { class: "row" });
      const open = el("button", { type: "button", class: "small-btn" }, "Open");
      open.addEventListener("click", () => { state.story = s; renderStory(true); show("story"); });
      const del = el("button", { type: "button", class: "small-btn", "aria-label": `Delete ${s.title}` }, "Delete");
      del.addEventListener("click", () => { local.set(KEYS.stories, local.get(KEYS.stories, []).filter((x) => x.id !== s.id)); renderSaved(); announce("Deleted."); });
      actions.append(open, del); top.append(info, actions); card.append(top); st.append(card);
    });
  }
  function deleteEverything() { local.del(KEYS.journal); local.del(KEYS.stories); local.del(KEYS.settings); $("set-check").checked = true; }
  $("delete-all-btn").addEventListener("click", () => { deleteEverything(); renderSaved(); message($("saved-msg"), "ok", "Everything saved on this device has been deleted."); });
  $("export-btn").addEventListener("click", () => {
    const data = { exportedAt: new Date().toISOString(), privateWriting: local.get(KEYS.journal, []), stories: local.get(KEYS.stories, []) };
    const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })), download: "my-quiet-wins.json" });
    document.body.append(a); a.click(); a.remove();
  });

  // ---------- privacy ----------
  $("nav-privacy").addEventListener("click", () => show("privacy"));
  $("privacy-back").addEventListener("click", () => show(state.adult ? state.back : "welcome"));
  $("set-check").addEventListener("change", () => { local.set(KEYS.settings, { ...settings(), supportCheck: $("set-check").checked }); });
  $("privacy-manage").addEventListener("click", () => openSaved());
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => show(b.dataset.go)));

  function message(node, kind, text) { node.className = `alert ${kind}`; node.textContent = text; node.hidden = false; }

  init();
})();
