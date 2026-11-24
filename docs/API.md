# API and module specification (for the KOI app team)

Version 2.0, November 2026. Base URL: the server address, e.g. `https://quiet-wins-prototype.onrender.com`.

## Integration principles
1. **Captain’s Choice and private writing need no API calls with user text.** An app can run them entirely on the device, using studio content from `GET /api/content/public` (or a bundled copy) and the on-device check `public/js/support-check.js`.
2. **Only the Story Studio sends user text**, through `POST /api/story`, after the app shows its own consent screen with the wording in `GET /api/config` → `storyStudioData`.
3. The app should never call an AI provider directly. The studio-owned server keeps the content, safety rules and provider choice in one place.

## Endpoints

### `GET /api/health`
`200 {"ok":true,"provider":"mock","providerReady":true,"demoMode":true}`. Used by Render’s health check.

### `GET /api/config`
Settings and wording the app needs.
```json
{
  "themes": [{"id":"courage","label":"Courage"}],
  "voices": [{"id":"storyteller","label":"The Storyteller","description":"...","available":true}],
  "accessCodeRequired": true,
  "maxChars": 300,
  "demoMode": true,
  "sampleContent": true,
  "support": { "title":"...", "message":"...", "services":[{"name":"Lifeline","phone":"13 11 14","tel":"131114","note":"24-hour crisis support"}], "emergency":"...", "note":"..." },
  "storyStudioData": { "name":"No AI service (demo mode)", "detail":"...", "hostedIn":"Vercel in Sydney, Australia", "retentionDays":90 }
}
```

### `GET /api/content/public`
Studio content only (no user data). Returns only items the studio has approved, plus samples while `ALLOW_SAMPLE_CONTENT=true`.
```json
{
  "activities": [{"id":"a1","group":"move","kind":"activity","title":"A five-minute walk","text":"...","minutes":5,"status":"sample"}],
  "prompts":   [{"id":"q1","text":"What is one small thing you noticed just now?","after":["move","calm"],"status":"sample"}],
  "endings":   [{"id":"e1","text":"You chose one small thing and you did it. That counts.","status":"sample"}],
  "proverbs":  [{"id":"p1","title":"Sankofa","original":"...","text":"...","meaning":"...","lesson":"...","source":"...","tags":["going-back"],"status":"sample"}]
}
```
- **Activity `group`:** `move` or `calm` (body) and `write` or `create` (mind). Captain’s Choice shows exactly **one body and one mind option**.
- **Activity `kind`:** `activity` (do it, then a timed writing prompt), `write` (go straight to timed writing) or `story` (go to the Story Studio consent screen).

### `POST /api/access`
`{"code":"..."}` → `200 {"ok":true}` or `401`. Only needed while the tester access code is on.

### `POST /api/story`
**Headers:** `content-type: application/json`, plus `x-access-code` if required.
**Body:**
```json
{ "text":"I took a short walk even though my energy was low.", "themeId":"growth", "voiceId":"storyteller", "adultConfirmed":true, "consent":true }
```
- `adultConfirmed` and `consent` must both be `true` (otherwise `400`).
- `text`: 8–300 characters. The app should run `support-check.js` first and **not send** the text if support is needed.

**Responses** (`200` unless noted):

| `type` | Meaning | App should |
|---|---|---|
| `story` | `story.title`, `story.text`, `story.proverb {title, original, text, meaning, source, status}`, `story.proverbLink`, `story.label`, `story.demo` | Show the story, label and proverb with source |
| `support` | Distress or abuse detected on the server | Show the support screen from `support`; no story |
| `blocked` | Unsafe, personal or off-task text; `message` explains | Show `message` and let the user edit |
| `error` (400, 401, 429, 500, 503) | Missing consent, wrong code, rate limit, server problem | Show `message` |

### `POST /api/report`
`{"story":{"title":"...","text":"...","proverbId":"p1"},"reason":"culturally_inaccurate"}` → `{"ok":true,"message":"..."}`.

### Admin (header `x-admin-code`)
| Endpoint | Purpose |
|---|---|
| `POST /api/admin/login` | Check the admin code |
| `GET /api/admin/summary` | Counts, response times, tokens, estimated cost |
| `GET /api/admin/content` | All content items, with status |
| `PATCH /api/admin/content/:id` | Edit fields or set `status` (`draft`, `sample`, `approved`, `retired`) |
| `POST /api/admin/content` | Add an item (`type`: world, proverb, activity, prompt, ending); created as `draft` |
| `GET /api/admin/events` | Safety events and reported stories |
| `POST /api/admin/events/:id/review` | Mark reviewed (`outcome`) |

## Modules (server, `src/`)

| Module | Responsibility | Key functions |
|---|---|---|
| `server.js` | HTTP API, security headers, access and admin codes, rate limits | `createApp(cfg, deps)` |
| `storyService.js` | Story Studio pipeline: adult and consent checks → input safety → retrieval → prompt → gateway → output check → label; one rewrite attempt and a fallback | `createStory(input, {cfg, library, store})` |
| `safety.js` | Input and output rules (personal details, sexual, violence, hate, injection, off-task, length, therapy talk, relationship claims, engagement pressure) | `checkInput(text)`, `checkOutput(text)`, `checkContent(text)` |
| `../public/js/support-check.js` | **Shared** distress and abuse check, used on the device and on the server | `needsSupport(text)` → `{needed, kind}` |
| `retrieval.js` | Picks approved world notes and one proverb by theme and keywords | `retrieve(library, {themeId, text})` |
| `prompts.js` | System and user prompts; parses the AI’s JSON reply | `buildSystemPrompt`, `buildUserPrompt`, `parseModelJson` |
| `gateway.js` + `providers/*.js` | Swappable AI adapters (gemini, openai, anthropic, mock); paid-tier guard; consent wording | `getProvider`, `isConfigured`, `dataNotice` |
| `library.js` | Content library with statuses and approvals | `publicContent()`, `update()`, `add()` |
| `store.js` | Safety events (no user text) and usage statistics | `logEvent`, `summary` |

**Provider adapter contract:** `generate({system, user, cfg, timeoutMs})` → `{text, blocked, model, usage:{input, output}}`.

## Front-end modules (`public/js/`)
- `app.js`: all screens. **Only `createStory()` sends user text**, enforced by `tests/support-check.test.js`.
- `support-check.js`: the on-device check (above).
- `admin.js`: the admin console.
