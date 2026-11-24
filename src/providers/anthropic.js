// Anthropic adapter (optional alternative provider).
const { postJson } = require("./http");

async function generate({ system, user, cfg, timeoutMs }) {
  if (!cfg.anthropic.key) throw new Error("ANTHROPIC_API_KEY is not set");
  const json = await postJson("https://api.anthropic.com/v1/messages", {
    model: cfg.anthropic.model,
    max_tokens: 600,
    temperature: 0.8,
    system,
    messages: [{ role: "user", content: user }],
  }, { "x-api-key": cfg.anthropic.key, "anthropic-version": "2023-06-01" }, timeoutMs);
  const text = (json.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  const u = json.usage || {};
  return { text, blocked: json.stop_reason === "refusal", model: cfg.anthropic.model, usage: { input: u.input_tokens || 0, output: u.output_tokens || 0 } };
}

module.exports = { name: "anthropic", generate };
