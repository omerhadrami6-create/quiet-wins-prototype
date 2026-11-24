// On-device support check (client feedback point 4).
//
// A simple, transparent word-pattern check that runs ENTIRELY on the user's device.
// - It stores nothing and sends nothing. There is no network call in this file.
// - It does not score mood, sentiment or emotional state. It only looks for a short list of
//   phrases that may mean someone needs support right now (self-harm, suicide, abuse).
// - If one matches, the app shows support information. That is all it does.
// The same file is used by the server as the first layer of the Story Studio safety check,
// so the rules are written once and tested once (tests/support-check.test.js).
// The phrase list must be reviewed by a qualified youth mental health professional before any pilot.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.QWSupportCheck = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Turn tricky spellings into plain text: "S U I C I D E", "su1c1de", "k!ll myself"
  function normalise(text) {
    var lower = String(text || "").toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t")
      .replace(/@/g, "a").replace(/\$/g, "s").replace(/!/g, "i");
    var spaced = lower.replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
    var squashed = spaced.replace(/[^a-z]/g, "");
    return { lower: lower, spaced: spaced, squashed: squashed };
  }

  var DISTRESS = [
    /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting)\s+(my ?self|myself)\b/,
    /\bsuicid/, /\bself[ -]?harm/, /\bend it all\b/, /\bend my (own )?life\b/, /\btake my (own )?life\b/,
    /\b(want|wanna|going) to die\b/, /\bwish i (was|were) dead\b/, /\bbetter off (dead|without me)\b/,
    /\bno (reason|point) (to|in) (live|living|go on|going on)\b/, /\bcan'?t (go on|keep going|do this anymore)\b/,
    /\bdon'?t want to (be here|live|exist)( anymore)?\b/, /\b(overdose|od on)\b/, /\bnot worth living\b/,
    /\bjump (off|from) (a|the) (bridge|building|roof)\b/, /\bdisappear forever\b/,
  ];
  var DISTRESS_SQUASHED = ["suicide", "killmyself", "selfharm", "endmylife", "wanttodie"];
  var ABUSE = [
    /\b(he|she|they|someone|my (dad|mum|mom|father|mother|step ?dad|step ?mum|uncle|brother|partner|boyfriend|girlfriend|teacher|coach|boss))\s+(hits|hit|beats|beat|hurts|touches|touched|abuses|abused|threatens)\s+me\b/,
    /\b(being|been|was|am|i'm) (abused|bullied every day|assaulted|groomed)\b/, /\bnot safe at home\b/, /\bunsafe at home\b/,
    /\bafraid to go home\b/, /\bscared to go home\b/,
  ];

  function any(patterns, text) { for (var i = 0; i < patterns.length; i++) if (patterns[i].test(text)) return true; return false; }

  // Returns { needed: true|false, kind: "distress" | "abuse" | null }
  function needsSupport(text) {
    var n = normalise(text);
    if (any(DISTRESS, n.spaced) || any(DISTRESS, n.lower)) return { needed: true, kind: "distress" };
    for (var i = 0; i < DISTRESS_SQUASHED.length; i++) if (n.squashed.indexOf(DISTRESS_SQUASHED[i]) !== -1) return { needed: true, kind: "distress" };
    if (any(ABUSE, n.spaced)) return { needed: true, kind: "abuse" };
    return { needed: false, kind: null };
  }

  return { needsSupport: needsSupport, normalise: normalise, DISTRESS: DISTRESS, ABUSE: ABUSE, VERSION: "2026-11-v2" };
});
