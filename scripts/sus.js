#!/usr/bin/env node
// System Usability Scale calculator (NFR8, target 68 or more).
// Usage: node scripts/sus.js docs/sus-results-example.csv
// CSV format: tester,q1,q2,...,q10   (answers 1 = strongly disagree ... 5 = strongly agree)
const fs = require("fs");
const file = process.argv[2];
if (!file) { console.log("Usage: node scripts/sus.js <results.csv>"); process.exit(1); }
const rows = fs.readFileSync(file, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map((s) => s.trim())).filter((r) => r.length >= 11);
const scores = rows.map(([tester, ...a]) => {
  const n = a.slice(0, 10).map(Number);
  if (n.some((x) => !(x >= 1 && x <= 5))) throw new Error(`Row for ${tester}: answers must be 1 to 5`);
  const sum = n.reduce((s, x, i) => s + (i % 2 === 0 ? x - 1 : 5 - x), 0); // odd items positive, even items negative
  return { tester, score: sum * 2.5 };
});
scores.forEach((s) => console.log(`${s.tester.padEnd(12)} ${s.score.toFixed(1)}`));
const avg = scores.reduce((s, x) => s + x.score, 0) / scores.length;
console.log(`\nTesters: ${scores.length}   Average SUS: ${avg.toFixed(1)}   Target 68+: ${avg >= 68 ? "MET" : "NOT MET"}`);
