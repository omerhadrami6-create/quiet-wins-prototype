// Retrieval step of RAG (FR5, FR6): find the approved content that best fits the user's win.
// The prototype uses simple keyword and theme matching, which is transparent and needs no
// extra service. The interface is the same one a vector search (e.g. pgvector) would use later.

function tokens(text) {
  return String(text || "").toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean);
}

// Small stable hash so the same win gets the same proverb, but different wins vary.
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

function score(item, themeId, text, toks) {
  let s = 0;
  if (themeId && (item.tags || []).includes(themeId)) s += 3;
  const lower = String(text || "").toLowerCase();
  for (const k of item.keywords || []) {
    if (k.includes(" ")) { if (lower.includes(k)) s += 1.5; }
    else if (toks.includes(k)) s += 1;
  }
  return s;
}

function rank(items, themeId, text) {
  const toks = tokens(text);
  const h = hash(text + themeId);
  return items
    .map((item, i) => ({ item, s: score(item, themeId, text, toks), tie: (h + i * 2654435761) % 1000 }))
    .sort((a, b) => b.s - a.s || a.tie - b.tie);
}

function retrieve(library, { themeId, text }) {
  const proverbs = rank(library.usableItems("proverb"), themeId, text);
  const world = rank(library.usableItems("world"), themeId, text);
  return {
    proverb: proverbs.length ? proverbs[0].item : null,
    world: world.slice(0, 2).map((r) => r.item),
  };
}

module.exports = { retrieve, tokens, hash };
