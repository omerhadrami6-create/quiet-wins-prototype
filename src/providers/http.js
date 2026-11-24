// Small helper: POST JSON with a timeout. Node 20+ has fetch built in.
async function postJson(url, body, headers = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch { /* keep text */ }
    if (!res.ok) {
      const msg = (json && (json.error?.message || json.message)) || text.slice(0, 200);
      const err = new Error(`Provider HTTP ${res.status}: ${msg}`); err.status = res.status; throw err;
    }
    return json;
  } catch (e) {
    if (e.name === "AbortError") { const err = new Error("Provider timed out"); err.code = "TIMEOUT"; throw err; }
    throw e;
  } finally { clearTimeout(t); }
}
module.exports = { postJson };
