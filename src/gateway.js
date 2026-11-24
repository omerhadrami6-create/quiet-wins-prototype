// Model gateway (adapter pattern, FR11 / NFR11).
// The rest of the app never talks to an AI company directly. Changing AI_PROVIDER in the
// settings switches the model without changing any application code.
const providers = {
  gemini: require("./providers/gemini"),
  openai: require("./providers/openai"),
  anthropic: require("./providers/anthropic"),
  mock: require("./providers/mock"),
};

function getProvider(name) {
  const p = providers[String(name || "").toLowerCase()];
  if (!p) throw new Error(`Unknown AI provider "${name}". Use one of: ${Object.keys(providers).join(", ")}`);
  return p;
}

function isConfigured(name, cfg) {
  if (name === "mock") return true;
  // Client requirement: external AI only on paid, no-training terms. Without that confirmation
  // the live provider is never called and the app stays in clearly labelled demo mode.
  return Boolean(cfg[name] && cfg[name].key && cfg.paidTierConfirmed);
}

// Plain-English description of where Story Studio text goes, shown on the consent screen.
const DATA_NOTICES = {
  mock: { name: "No AI service (demo mode)", detail: "In demo mode your words are not sent to any AI service. Our server writes the story from a template." },
  gemini: { name: "Google Gemini API (paid tier)", detail: "Google does not use it to train its models. Google keeps prompts and responses for 55 days to detect misuse, may store them in any country where it operates, and authorised Google staff may review them if misuse is suspected." },
  openai: { name: "OpenAI API", detail: "Data terms must be checked and documented before this provider is switched on." },
  anthropic: { name: "Anthropic API", detail: "Data terms must be checked and documented before this provider is switched on." },
};
function dataNotice(name) { return DATA_NOTICES[name] || DATA_NOTICES.mock; }

module.exports = { getProvider, isConfigured, dataNotice, providers };
