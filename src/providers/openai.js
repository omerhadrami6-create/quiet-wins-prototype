// OpenAI adapter (optional alternative provider).
const { postJson } = require("./http");

async function generate({ system, user, cfg, timeoutMs }) {
  if (!cfg.openai.key) throw new Error("OPENAI_API_KEY is not set");
  const json = await postJson("https://api.openai.com/v1/chat/completions", {
    model: cfg.openai.model,
    temperature: 0.8,
    max_tokens: 600,
    response_format: { type: "json_object" },
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
  }, { authorization: `Bearer ${cfg.openai.key}` }, timeoutMs);
  const c = json.choices && json.choices[0];
  const u = json.usage || {};
  return { text: c?.message?.content || "", blocked: c?.finish_reason === "content_filter", model: cfg.openai.model,
    usage: { input: u.prompt_tokens || 0, output: u.completion_tokens || 0 } };
}

module.exports = { name: "openai", generate };
