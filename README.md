# Quiet Wins prototype v2.0: a private creative space

![Checks](../../actions/workflows/checks.yml/badge.svg)

Built for **Parallel Universe Studios** by **MBIS5015 Group 13**, updated after the client’s feedback on the draft report.

The prototype has three parts:

1. **Captain’s Choice:** when energy is low, the user is offered **exactly two small, manageable options**, such as a short walk or a few minutes of writing. They choose one, then have a private timed writing prompt and a gentle ending with a proverb. **No AI. Stays on the device.**
2. **Private writing:** a simple writing space with optional prompts and a timer. **No AI. Stays on the device.** It is never sent anywhere or analysed.
3. **Story Studio (optional):** turns a short win into a Quiet Wins story with a Ghanaian proverb. This is the **only** part that sends words, and only after a clear consent screen. It can also be offered as one of the Captain’s Choice options, or as a “creative gift” at the end.

Safety and privacy by design:
- Adults only.
- An on-device support check that stores and sends nothing.
- A support button on every screen: Lifeline, 13YARN, Kids Helpline and 000.
- No tracking, cookies or analytics.
- A live AI provider is used **only** with a paid, no-training account approved by the studio. Until then, the Story Studio runs in a clearly labelled demo mode.

> All content is **sample content** written by Group 13 and marked “pending review” until the studio and its cultural reviewer approve it.

## 1. Run it on your computer (10 minutes)
**You need:** Node.js 20 or newer, from <https://nodejs.org> (choose “LTS”).

1. Unzip the folder and open a terminal **inside it**.
   - Windows: click the folder’s address bar, type `cmd`, press Enter.
   - Mac: right-click the folder and choose “New Terminal at Folder”.
2. `npm install` (first time only)
3. Copy the settings file:
   - Windows: `copy .env.example .env`
   - Mac: `cp .env.example .env`
4. `npm start`
5. Open **http://localhost:3000**. The tester code is `quietwins`, which you can change in `.env`.

It runs fully offline in demo mode. No key or internet is needed.

## 2. Walk through the full journey
Welcome → tick 18+ → **Captain’s Choice** → pick one of two options → do it (timer optional) → write privately → gentle ending → **Keep** or **Let it go** → optional **“Make me a story”** → consent → story.
The full walkthrough, and what is functional versus simulated, is in [docs/JOURNEY.md](docs/JOURNEY.md).

## 3. Admin page
**/admin**, signed in with `ADMIN_CODE`. From here the studio can:
- approve, edit or retire every activity, prompt, ending, proverb and story note;
- review reported stories and safety events (these record the type of issue and the time, never what the user wrote);
- see usage and the real AI cost per story.

## 4. Tests

| Command | What it proves |
|---|---|
| `npm test` | 43 automated tests, including: private writing can only leave via the consented Story Studio, the support check has no network or storage code, adults-only and consent are enforced, logs never contain user text, the paid-tier guard works |
| `npm run redteam` | 36 safety cases (27 critical) → `reports/redteam-report.md` |
| `npm run privacy-check` | Real browser test: types private writing and inspects **every** network request → `reports/privacy-check-report.md` (needs Playwright) |
| `npm run loadtest` | 50 users at once; 90% within 5 seconds |
| `node scripts/sus.js results.csv` | System Usability Scale scores from user testing |

## 5. Documentation
| Document | For |
|---|---|
| [docs/HANDOVER.md](docs/HANDOVER.md) | **Start here if you are continuing the work**: test results, costs, risks, IP, next steps |
| [docs/PRIVACY.md](docs/PRIVACY.md) | Data inventory, logs, retention, deletion, providers, the on-device check, security |
| [docs/API.md](docs/API.md) | API and module specification (for the KOI app team) |
| [docs/JOURNEY.md](docs/JOURNEY.md) | The complete user journey; functional vs simulated |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Design decisions; data-flow diagram in `docs/diagrams/` |
| [docs/TRACEABILITY.md](docs/TRACEABILITY.md) | Each requirement and client feedback point → code → evidence |
| [docs/TESTING_KIT.md](docs/TESTING_KIT.md) | Usability test plan, measures and cultural review checklist |
| [docs/DEPLOY_VERCEL.md](docs/DEPLOY_VERCEL.md) | Putting it online with Vercel (free, no card, server in Sydney). Used for the live prototype |
| [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) | Alternative host (Render; now asks for a card to verify the account) |
| [docs/GEMINI_KEY.md](docs/GEMINI_KEY.md) | Connecting a paid AI account, only when approved |

## 6. Settings (`.env`)
| Setting | Meaning |
|---|---|
| `AI_PROVIDER` | `mock` (demo, default), `gemini`, `openai` or `anthropic` |
| `AI_PAID_TIER_CONFIRMED` | Must be `true` before any live AI is used. Set it only once the studio has approved a **paid, no-training** account |
| `HOSTING_LOCATION` | Shown on the consent screen, e.g. `Vercel in Sydney, Australia` |
| `ACCESS_CODE` / `ADMIN_CODE` | Tester code and admin code. **Change the admin code before going online** |
| `ALLOW_SAMPLE_CONTENT` | `true` while using sample content; `false` once the studio has approved its own |
| `SAFETY_LOG_RETENTION_DAYS` | Default 90 |
| `DAILY_STORY_LIMIT`, `PER_USER_LIMIT_PER_10_MIN` | Protect the AI allowance |

## 7. Folder guide
```
public/            screens (index.html), admin page, styles
public/js/         app.js (all screens), support-check.js (on-device check), admin.js
src/               server, Story Studio pipeline, safety rules, AI adapters, content library
data/library.json  activities, prompts, endings, proverbs, story notes (sample until approved)
tests/             automated tests and red-team cases
scripts/           red-team, privacy check, load test, SUS calculator
docs/              handover, privacy, API, journey, architecture, diagrams, screenshots
reports/           test reports
```

## 8. Ownership
See [NOTICE.md](NOTICE.md). The repository should stay **private** until ownership and licensing are agreed with Parallel Universe Studios.
