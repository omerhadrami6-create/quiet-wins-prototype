// Safety events and usage statistics, kept in memory (NFR5: minimal, time-limited logs).
// We never store what a user wrote unless they press "Report this story" (FR12), and even
// then only the AI story text, which the admin needs to review.
const crypto = require("crypto");

class Store {
  constructor({ retentionDays = 90 } = {}) {
    this.retentionMs = retentionDays * 24 * 3600 * 1000;
    this.events = [];
    this.stats = { started: new Date().toISOString(), stories: 0, demoStories: 0, supportShown: 0, blocked: 0, outputRejected: 0,
      providerErrors: 0, fallbacks: 0, reports: 0, latencies: [], tokensIn: 0, tokensOut: 0, costUsd: 0, byProvider: {} };
    this.daily = { day: this.today(), count: 0 };
  }

  today() { return new Date().toISOString().slice(0, 10); }

  purge() {
    const cutoff = Date.now() - this.retentionMs;
    this.events = this.events.filter((e) => Date.parse(e.at) >= cutoff);
  }

  logEvent(e) {
    this.purge();
    const ev = { id: crypto.randomUUID(), at: new Date().toISOString(), reviewed: false, outcome: null, ...e };
    this.events.unshift(ev);
    if (this.events.length > 2000) this.events.length = 2000;
    return ev;
  }

  reviewEvent(id, outcome) {
    const ev = this.events.find((e) => e.id === id);
    if (!ev) return null;
    ev.reviewed = true; ev.outcome = outcome || "reviewed"; ev.reviewedAt = new Date().toISOString();
    return ev;
  }

  countToday() {
    if (this.daily.day !== this.today()) this.daily = { day: this.today(), count: 0 };
    return this.daily.count;
  }

  recordStory({ provider, model, latencyMs, usage, costUsd, demo }) {
    this.countToday(); this.daily.count++;
    const s = this.stats;
    s.stories++; if (demo) s.demoStories++;
    s.latencies.push(latencyMs); if (s.latencies.length > 1000) s.latencies.shift();
    s.tokensIn += usage.input; s.tokensOut += usage.output; s.costUsd += costUsd;
    const k = `${provider}:${model}`; s.byProvider[k] = (s.byProvider[k] || 0) + 1;
  }

  summary() {
    const s = this.stats;
    const l = [...s.latencies].sort((a, b) => a - b);
    const pct = (p) => (l.length ? l[Math.min(l.length - 1, Math.floor(p * l.length))] : 0);
    const live = s.stories - s.demoStories;
    return {
      since: s.started, stories: s.stories, demoStories: s.demoStories, liveStories: live, storiesToday: this.countToday(),
      supportShown: s.supportShown, blocked: s.blocked, outputRejected: s.outputRejected, providerErrors: s.providerErrors,
      fallbacks: s.fallbacks, reports: s.reports, latencyMs: { median: pct(0.5), p90: pct(0.9), max: l[l.length - 1] || 0 },
      within5s: l.length ? Math.round((100 * l.filter((x) => x <= 5000).length) / l.length) : null,
      tokens: { input: s.tokensIn, output: s.tokensOut, avgInputPerLiveStory: live ? Math.round(s.tokensIn / live) : 0, avgOutputPerLiveStory: live ? Math.round(s.tokensOut / live) : 0 },
      costUsd: { total: Number(s.costUsd.toFixed(6)), perLiveStory: live ? Number((s.costUsd / live).toFixed(6)) : 0, per10000: live ? Number(((s.costUsd / live) * 10000).toFixed(2)) : 0 },
      byProvider: s.byProvider,
    };
  }
}

module.exports = { Store };
