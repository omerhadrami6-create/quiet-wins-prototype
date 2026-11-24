const test = require("node:test");
const assert = require("node:assert");
const { Library } = require("../src/library");
const { retrieve } = require("../src/retrieval");
const { tempLibrary } = require("./helpers");

test("retrieves a proverb and world notes that match the theme", () => {
  const lib = new Library(tempLibrary(), { allowSample: true });
  const r = retrieve(lib, { themeId: "going-back", text: "I went back to playing the piano after two years" });
  assert.ok(r.proverb);
  assert.ok(r.proverb.tags.includes("going-back"));
  assert.strictEqual(r.world.length, 2);
});

test("only approved content is used when sample content is switched off", () => {
  const file = tempLibrary();
  const lib = new Library(file, { allowSample: false });
  assert.strictEqual(retrieve(lib, { themeId: "courage", text: "I spoke up" }).proverb, null);
  lib.update("p3", { status: "approved" }, "tester");
  lib.update("w1", { status: "approved" }, "tester");
  const r = retrieve(lib, { themeId: "courage", text: "I spoke up" });
  assert.strictEqual(r.proverb.id, "p3");
  assert.deepStrictEqual(r.world.map((w) => w.id), ["w1"]);
});

test("retired and draft items are never used", () => {
  const lib = new Library(tempLibrary(), { allowSample: true });
  for (const p of lib.items("proverb")) lib.update(p.id, { status: "retired" });
  assert.strictEqual(retrieve(lib, { themeId: "courage", text: "x" }).proverb, null);
});

test("invalid status is rejected", () => {
  const lib = new Library(tempLibrary());
  assert.throws(() => lib.update("p1", { status: "published" }));
  assert.strictEqual(lib.get("p1").status, "sample");
});
