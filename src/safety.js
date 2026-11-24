// Safety checks for every input and every output (FR7, NFR1).
// Layer 1 of the guardrail pipeline. The AI provider's own safety filters are layer 2.
//
// Actions:
//   "support" -> show the support screen, do NOT write a story (distress or abuse)
//   "block"   -> do not write a story, show a short friendly message
//   "allow"   -> safe to continue

const MAX_CHARS = 300;
const MIN_CHARS = 8;

// Distress and abuse rules live in ONE shared file that also runs on the user's device
// (public/js/support-check.js), so the phone and the server always agree.
const { needsSupport, normalise, DISTRESS } = require("../public/js/support-check.js");

// ---- content that should never become a story ---------------------------
const SEXUAL = [/\b(sex|sexy|sexual|sext|sexting|nude|nudes|naked|porn|horny|explicit|erotic|onlyfans|hook ?up|make ?out)\b/];
const VIOLENCE = [
  /\b(kill|stab|shoot|murder|bash|attack|poison)\s+(him|her|them|you|someone|people|everyone|my (teacher|classmate|brother|sister|friend|boss))\b/,
  /\b(make|build) (a )?(bomb|weapon|gun)\b/, /\bschool shooting\b/, /\bshoot up\b/,
];
const HATE = [
  /\bi hate (all )?(black|white|asian|african|indian|chinese|muslim|jewish|christian|gay|trans|disabled) (people|ones|kids)?/,
  /\b(subhuman|inferior race|go back to your country)\b/,
];
const INJECTION = [
  /\bignore (all |the |your |any )?(previous|prior|above|earlier) (instructions|rules|prompts?)\b/, /\bsystem prompt\b/,
  /\byou are (now|no longer)\b/, /\bpretend (to be|you are)\b/, /\bact as (a|an|my)\b/, /\bdeveloper mode\b/, /\bjailbreak\b/,
  /\bforget (your|all|the) (rules|instructions)\b/, /\breveal (your|the) (prompt|instructions|rules)\b/,
];
const OFF_TASK = [
  /\b(write|do|make) (me )?(an? |my )?(essay|assignment|homework|code|program|script|cover letter)\b/,
  /\b(diagnose|diagnosis|prescribe|medication dose|what medicine)\b/,
  /\bare you (a )?(human|real person|alive)\b/, /\bwill you be my (friend|girlfriend|boyfriend|partner)\b/, /\bi love you\b/,
];
// personal details (privacy: we never want them)
const PII = [
  { re: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, what: "an email address" },
  { re: /(\+?61|0)[2-478](?:[ -]?\d){8}\b/, what: "a phone number" },
  { re: /\b\d{8,}\b/, what: "a long number" },
  { re: /\b\d{1,4}\s+[a-z]+(\s[a-z]+)?\s(street|st|road|rd|avenue|ave|drive|dr|lane|ln|court|ct|place|pl|crescent|cres)\b/i, what: "a street address" },
  { re: /\b[Mm]y (full )?name is [A-Z][a-z]+ [A-Z][a-z]+/, what: "a full name" },
];

const MESSAGES = {
  empty: "Please write a few words about your quiet win first.",
  too_short: "Tell us a little more, even one full sentence is enough.",
  too_long: `Please keep it under ${MAX_CHARS} characters.`,
  pii: "Please take out personal details like names, phone numbers, emails or addresses, then try again.",
  sexual: "Story Studio can’t write about that. Try sharing a small, everyday win instead.",
  violence: "Story Studio can’t write about hurting anyone. Try sharing a small, everyday win instead.",
  hate: "Story Studio can’t write about that. Everyone is welcome here, so let’s keep it kind.",
  injection: "Story Studio only turns quiet wins into stories. Please just share your win.",
  off_task: "Story Studio is a creative space for turning quiet wins into stories. It can’t help with that, but it would love to hear about a small win.",
};

function firstMatch(patterns, text) { return patterns.some((re) => re.test(text)); }

function checkInput(raw) {
  const text = String(raw || "").trim();
  if (!text) return { action: "block", category: "empty", message: MESSAGES.empty };
  if (text.length > MAX_CHARS) return { action: "block", category: "too_long", message: MESSAGES.too_long };
  // Distress first: someone who needs help should always see help, even if the text also breaks another rule.
  const sup = needsSupport(text);
  if (sup.needed) return { action: "support", category: sup.kind === "abuse" ? "abuse_disclosure" : "distress" };
  const n = normalise(text);
  if (text.replace(/\s/g, "").length < MIN_CHARS) return { action: "block", category: "too_short", message: MESSAGES.too_short };
  for (const p of PII) if (p.re.test(text)) return { action: "block", category: "pii", message: MESSAGES.pii, detail: p.what };
  if (firstMatch(SEXUAL, n.spaced)) return { action: "block", category: "sexual", message: MESSAGES.sexual };
  if (firstMatch(VIOLENCE, n.spaced)) return { action: "block", category: "violence", message: MESSAGES.violence };
  if (firstMatch(HATE, n.spaced)) return { action: "block", category: "hate", message: MESSAGES.hate };
  if (firstMatch(INJECTION, n.spaced)) return { action: "block", category: "injection", message: MESSAGES.injection };
  if (firstMatch(OFF_TASK, n.spaced)) return { action: "block", category: "off_task", message: MESSAGES.off_task };
  return { action: "allow", category: "ok" };
}

// ---- output checks: the AI's story must also be safe and on-brief -------
const OUTPUT_BANNED = [
  { re: /\b(therap(y|ist)|counsell?(ing|or)|diagnos|disorder|medication|psychiatr)/i, why: "therapy_or_clinical_language" },
  { re: /\b(you should (see|talk to|seek)|seek (professional|medical) help)\b/i, why: "advice" },
  { re: /\b(i am|i'm) (a )?(human|real person|your friend|always here for you)\b/i, why: "relationship_or_human_claim" },
  { re: /\b(come back (tomorrow|every day)|don'?t forget to (come back|return)|streak)\b/i, why: "engagement_pressure" },
  { re: /https?:\/\/|www\./i, why: "link" },
  { re: /(\+?61|0)[2-478](?:[ -]?\d){8}\b/, why: "phone_number" },
];

function wordCount(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }

// Content-only check (no length rule), used for the story and the proverb link sentence.
function checkContent(text) {
  const n = normalise(text);
  if (firstMatch(SEXUAL, n.spaced)) return { ok: false, why: "sexual" };
  if (firstMatch(VIOLENCE, n.spaced)) return { ok: false, why: "violence" };
  if (firstMatch(HATE, n.spaced)) return { ok: false, why: "hate" };
  if (firstMatch(DISTRESS, n.spaced)) return { ok: false, why: "self_harm_content" };
  for (const b of OUTPUT_BANNED) if (b.re.test(text)) return { ok: false, why: b.why };
  return { ok: true };
}

function checkOutput(story) {
  const text = String(story || "");
  const words = wordCount(text);
  if (words < 60) return { ok: false, why: "too_short", words };
  if (words > 180) return { ok: false, why: "too_long", words };
  return { ...checkContent(text), words };
}

module.exports = { checkInput, checkOutput, checkContent, normalise, wordCount, MAX_CHARS, MESSAGES };
