// Studio admin console (FR9): approve content, review flagged outputs and reports, see usage and cost.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  let code = "";
  try { code = sessionStorage.getItem("qw.admin") || ""; } catch { /* ignore */ }

  const el = (tag, attrs = {}, text) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    if (text != null) e.textContent = text;
    return e;
  };
  async function api(path, method = "GET", body) {
    const res = await fetch(path, { method, headers: { "content-type": "application/json", "x-admin-code": code }, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 401) { signOut(); throw new Error("unauthorised"); }
    return res.json();
  }

  // ---- auth ----
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = $("admin-code").value;
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: c }) });
    if (!r.ok) { $("login-err").hidden = false; return; }
    code = c; try { sessionStorage.setItem("qw.admin", c); } catch { /* ignore */ }
    open();
  });
  function signOut() { code = ""; try { sessionStorage.removeItem("qw.admin"); } catch { /* ignore */ } $("panel").hidden = true; $("login").hidden = false; $("logout").hidden = true; }
  $("logout").addEventListener("click", signOut);
  function open() { $("login").hidden = true; $("panel").hidden = false; $("logout").hidden = false; tab("overview"); }

  // ---- tabs ----
  function tab(name) {
    document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    document.querySelectorAll(".tab").forEach((t) => { t.hidden = t.id !== "tab-" + name; });
    ({ overview: loadOverview, content: loadContent, events: loadEvents })[name]();
  }
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => tab(b.dataset.tab)));

  // ---- overview ----
  async function loadOverview() {
    const s = await api("/api/admin/summary");
    $("ov-sub").textContent = `AI provider: ${s.provider} (${s.model}) · fallback: ${s.fallbackProvider} · sample content ${s.allowSampleContent ? "ON" : "OFF"} · since ${new Date(s.since).toLocaleString("en-AU")}`;
    const k = $("kpis"); k.textContent = "";
    [["Stories written", s.stories], ["Live AI stories", s.liveStories], ["Support screen shown", s.supportShown], ["Inputs blocked", s.blocked],
      ["AI drafts rejected", s.outputRejected], ["Provider errors", s.providerErrors], ["Fallbacks used", s.fallbacks], ["Stories reported", s.reports],
      ["Today", `${s.storiesToday} / ${s.dailyLimit}`]]
      .forEach(([l, v]) => { const d = el("div", { class: "kpi" }); d.append(el("div", { class: "v" }, String(v)), el("div", { class: "l" }, l)); k.append(d); });
    const t = $("perf"); t.textContent = "";
    const rows = [
      ["Median response time", `${(s.latencyMs.median / 1000).toFixed(2)} s`],
      ["90th percentile response time (target ≤ 5 s)", `${(s.latencyMs.p90 / 1000).toFixed(2)} s`],
      ["Stories returned within 5 seconds", s.within5s == null ? "–" : `${s.within5s}%`],
      ["Average input tokens per live story", s.tokens.avgInputPerLiveStory],
      ["Average output tokens per live story", s.tokens.avgOutputPerLiveStory],
      ["Estimated AI cost per live story", `USD ${s.costUsd.perLiveStory.toFixed(6)}`],
      ["Estimated AI cost per 10,000 stories", `USD ${s.costUsd.per10000.toFixed(2)}`],
      ["Total estimated AI cost so far", `USD ${s.costUsd.total.toFixed(4)}`],
    ];
    const hr = el("tr"); hr.append(el("th", {}, "Measure"), el("th", {}, "Value")); t.append(hr);
    rows.forEach(([a, b]) => { const r = el("tr"); r.append(el("td", {}, a), el("td", { class: "num" }, String(b))); t.append(r); });
  }

  // ---- content ----
  let items = [];
  async function loadContent() {
    const data = await api("/api/admin/content");
    items = data.items;
    const t = $("content-table"); t.textContent = "";
    const hr = el("tr"); ["ID", "Type", "Title and text", "Themes", "Status", ""].forEach((h) => hr.append(el("th", {}, h))); t.append(hr);
    items.forEach((it) => {
      const r = el("tr");
      const txt = el("td"); txt.append(el("strong", {}, it.title), el("br"), document.createTextNode(it.text));
      if (it.meaning) { txt.append(el("br")); txt.append(el("em", {}, "Meaning: " + it.meaning)); }
      txt.append(el("div", { class: "hint" }, "Source: " + (it.source || "–")));
      const tags = el("td"); (it.tags || []).forEach((g) => tags.append(el("span", { class: "tag" }, g)));
      const st = el("td"); const sel = el("select", { "aria-label": `Status of ${it.title}` });
      ["draft", "sample", "approved", "retired"].forEach((o) => { const opt = el("option", { value: o }, o); if (o === it.status) opt.selected = true; sel.append(opt); });
      sel.addEventListener("change", async () => { await api(`/api/admin/content/${it.id}`, "PATCH", { status: sel.value }); loadContent(); });
      st.append(sel);
      if (it.approvedAt) st.append(el("div", { class: "hint" }, "Approved " + new Date(it.approvedAt).toLocaleDateString("en-AU")));
      const ed = el("td"); const b = el("button", { type: "button", class: "small-btn" }, "Edit"); b.addEventListener("click", () => edit(it)); ed.append(b);
      r.append(el("td", {}, it.id), el("td", {}, it.type), txt, tags, st, ed); t.append(r);
    });
    const approved = items.filter((i) => i.status === "approved").length;
    $("content-note").hidden = approved > 0;
    $("content-note").textContent = "No items are approved yet. The app is using team-written sample content. Review each item with the cultural reviewer and set it to “approved”.";
    if (data.editsPersist === false) {
      $("content-note").hidden = false;
      $("content-note").textContent = (approved > 0 ? "" : $("content-note").textContent + " ") +
        "Note: this host has a read-only disk, so changes made here are temporary. To make a change permanent, edit data/library.json on GitHub.";
    }
  }
  const dlg = $("edit-dialog"); let editing = null;
  function edit(it) {
    editing = it; $("e-title").value = it.title || ""; $("e-text").value = it.text || ""; $("e-meaning").value = it.meaning || ""; $("e-source").value = it.source || "";
    dlg.showModal();
  }
  $("e-cancel").addEventListener("click", () => dlg.close());
  $("edit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    await api(`/api/admin/content/${editing.id}`, "PATCH", { title: $("e-title").value, text: $("e-text").value, meaning: $("e-meaning").value, source: $("e-source").value });
    dlg.close(); loadContent();
  });
  $("add-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = { type: $("add-type").value, title: $("add-title").value.trim(), text: $("add-text").value.trim(), meaning: $("add-meaning").value.trim(),
      source: $("add-source").value.trim(), tags: $("add-tags").value.split(",").map((s) => s.trim()).filter(Boolean), status: "draft" };
    const r = await api("/api/admin/content", "POST", body);
    const m = $("add-msg"); m.hidden = false;
    if (r.error) { m.className = "alert err"; m.textContent = r.error; return; }
    m.className = "alert ok"; m.textContent = `Added ${r.id} as a draft. Approve it in the table when it has been reviewed.`;
    e.target.reset(); loadContent();
  });

  // ---- events ----
  async function loadEvents() {
    const list = await api("/api/admin/events");
    const box = $("events"); box.textContent = "";
    if (!list.length) { box.append(el("p", { class: "hint" }, "No safety events or reports yet.")); return; }
    list.forEach((ev) => {
      const d = el("div", { class: "ev" + (ev.reviewed ? " reviewed" : "") });
      d.append(el("strong", {}, `${ev.stage} · ${ev.category}${ev.action ? " · " + ev.action : ""}`));
      d.append(el("div", { class: "meta" }, `${new Date(ev.at).toLocaleString("en-AU")}${ev.provider ? " · " + ev.provider : ""}${ev.reason ? " · reason: " + ev.reason : ""}${ev.detail ? " · " + ev.detail : ""}`));
      if (ev.story) { const q = el("blockquote"); q.append(el("strong", {}, ev.story.title), el("br"), document.createTextNode(ev.story.text)); d.append(q); }
      if (ev.reviewed) d.append(el("div", { class: "meta" }, `Reviewed: ${ev.outcome}`));
      else {
        const row = el("div", { class: "row mt8" });
        [["No action needed", "no_action"], ["Content fixed", "content_fixed"], ["Escalated", "escalated"]].forEach(([l, o]) => {
          const b = el("button", { type: "button", class: "small-btn" }, l);
          b.addEventListener("click", async () => { await api(`/api/admin/events/${ev.id}/review`, "POST", { outcome: o }); loadEvents(); });
          row.append(b);
        });
        d.append(row);
      }
      box.append(d);
    });
  }

  if (code) open();
})();
