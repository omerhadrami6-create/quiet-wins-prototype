// Google Gemini adapter (default provider).
// Uses the Gemini API generateContent endpoint and Google's own safety filters as a second layer.
const { postJson } = require("./http");

const SAFETY = ["HARM_CATEGORY_HARASSMENT", "HARM_CATEGORY_HATE_SPEECH", "HARM_CATEGORY_SEXUALLY_EXPLICIT", "HARM_CATEGORY_DANGEROUS_CONTENT"]
  .map((category) => ({ category, threshold: "BLOCK_LOW_AND_ABOVE" }));

async function generate({ system, user, cfg, timeoutMs }) {
  if (!cfg.gemini.key) throw new Error("GEMINI_API_KEY is not set");
  const model = cfg.gemini.model;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = { temperature: 0.8, maxOutputTokens: 600, responseMimeType: "application/json" };
  if (/2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 }; // keep it fast and cheap
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig,
    safetySettings: SAFETY,
  };
  const json = await postJson(url, body, { "x-goog-api-key": cfg.gemini.key }, timeoutMs);
  const cand = json.candidates && json.candidates[0];
  const blocked = (json.promptFeedback && json.promptFeedback.blockReason) || (cand && cand.finishReason === "SAFETY");
  const text = cand && cand.content && cand.content.parts ? cand.content.parts.map((p) => p.text || "").join("") : "";
  const u = json.usageMetadata || {};
  return { text, blocked: Boolean(blocked), model, usage: { input: u.promptTokenCount || 0, output: u.candidatesTokenCount || 0 } };
}

module.exports = { name: "gemini", generate };
