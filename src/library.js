// The approved content library (FR5, FR6, FR9, NFR6).
// Stored as a JSON file so the studio can read it and a developer can move it to a
// database later (the report recommends PostgreSQL + pgvector for the pilot).
const fs = require("fs");

const STATUSES = ["draft", "sample", "approved", "retired"];

class Library {
  constructor(file, { allowSample = true } = {}) {
    this.file = file;
    this.allowSample = allowSample;
    let raw;
    try { raw = fs.readFileSync(file, "utf8"); }
    // On serverless hosts (e.g. Vercel) the file is bundled through this require instead.
    catch { raw = JSON.stringify(require("../data/library.json")); }
    this.data = JSON.parse(raw);
    // Serverless hosts have a read-only disk: admin edits last only until the instance restarts.
    this.editsPersist = !process.env.VERCEL;
  }

  save() {
    // Note: on free cloud hosting the disk resets on restart. For the pilot, use a database.
    try { fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2)); return true; } catch { return false; }
  }

  usable(item) {
    if (!item) return false;
    if (item.status === "approved") return true;
    return this.allowSample && item.status === "sample";
  }

  themes() { return this.data.themes; }
  voices() { return this.data.voices.map((v) => ({ ...v, available: this.usable(v) })); }
  voice(id) { return this.data.voices.find((v) => v.id === id && this.usable(v)); }
  theme(id) { return this.data.themes.find((t) => t.id === id); }
  items(type) { return this.data.items.filter((i) => !type || i.type === type); }
  usableItems(type) { return this.items(type).filter((i) => this.usable(i)); }
  // Content that is safe to send to any visitor: no user data, only approved (or sample) studio content.
  publicContent() {
    const pick = (type, fields) => this.usableItems(type).map((i) => { const o = { id: i.id, status: i.status }; fields.forEach((f) => { if (i[f] !== undefined) o[f] = i[f]; }); return o; });
    return {
      activities: pick("activity", ["group", "kind", "title", "text", "minutes"]),
      prompts: pick("prompt", ["text", "after"]),
      endings: pick("ending", ["text"]),
      proverbs: pick("proverb", ["title", "original", "text", "meaning", "lesson", "source", "tags"]),
    };
  }

  get(id) { return this.data.items.find((i) => i.id === id) || this.data.voices.find((v) => v.id === id); }

  update(id, changes, by = "admin") {
    const item = this.get(id);
    if (!item) return null;
    if (changes.status && !STATUSES.includes(changes.status)) throw new Error("Invalid status");
    const allowed = ["title", "text", "meaning", "lesson", "minutes", "group", "after", "original", "source", "status", "tags", "keywords", "description", "instruction"];
    for (const k of allowed) if (changes[k] !== undefined) item[k] = changes[k];
    item.updatedAt = new Date().toISOString();
    if (changes.status === "approved") { item.approvedBy = by; item.approvedAt = item.updatedAt; }
    this.save();
    return item;
  }

  add(item, by = "admin") {
    const PREFIX = { world: "w", proverb: "p", activity: "a", prompt: "q", ending: "e" };
    if (!item || !PREFIX[item.type] || !item.title || !item.text) throw new Error("type (world, proverb, activity, prompt or ending), title and text are required");
    const prefix = PREFIX[item.type];
    let n = 1; while (this.get(prefix + n)) n++;
    const created = { id: prefix + n, status: "draft", tags: [], keywords: [], source: "", ...item, createdBy: by, updatedAt: new Date().toISOString() };
    if (!STATUSES.includes(created.status)) created.status = "draft";
    this.data.items.push(created);
    this.save();
    return created;
  }
}

module.exports = { Library, STATUSES };
