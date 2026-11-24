# Privacy, data handling and safety documentation

Prepared in response to client feedback point 4. Applies to prototype v2.0. **Not legal advice.** Obtain legal and privacy advice before any pilot.

## 1. Principles agreed with the client
1. Private writing (Captain’s Choice and Private writing) **stays on the device**. It is never sent to our server or to any AI service, and it is **never analysed for sentiment or emotional state**.
2. The only exception is an **on-device support check**. It runs only in the browser, stores nothing, sends nothing, and only shows support information.
3. Text leaves the device **only** when a user deliberately uses the Story Studio, after a **separate consent screen** that says exactly what is sent, to whom, how it is checked and what happens afterwards.
4. **Adults only** for testing and the initial pilot.
5. **No tracking**: no accounts, cookies, analytics or advertising, and no record of whether anyone contacts a support service.

## 2. Data inventory

| Information | Collected when | Where it is processed | Where it is stored | Retention | How to delete |
|---|---|---|---|---|---|
| “I am 18 or older” confirmation | Welcome screen | Browser | Browser session only (`sessionStorage`) | Until the tab is closed | Close the tab |
| Tester access code | Welcome screen (test version only) | Browser and server (compared, not stored) | Browser session only | Until the tab is closed | Close the tab |
| Captain’s Choice writing | User writes after an activity | **Browser only** | Browser memory; in `localStorage` **only if the user presses “Keep”** | Until the user deletes it | Delete per entry, “Delete everything”, or clear browser data |
| Private writing | Private writing screen | **Browser only** | As above, only if “Keep” is pressed | Until the user deletes it | As above |
| On-device support check | When a user finishes or keeps writing (can be switched off in Privacy) | **Browser only** | **Nothing is stored**; no result is recorded | Not stored | n/a |
| Support check setting (on/off) | Privacy screen | Browser | `localStorage` | Until changed or deleted | “Delete everything” |
| Story Studio win (max 300 characters), theme, voice | User submits after consent | Browser check → our server → AI provider (only if a paid account is confirmed; otherwise demo templates) | **Not stored by our server** after the story is returned | Our server: none. Provider: see section 4 | n/a on our side |
| Story returned to the user | After Story Studio | Server → browser | `localStorage` only if the user presses “Keep on this device” | Until the user deletes it | As above |
| Reported story | User presses “Report story” | Server | Server memory (admin review) | Deleted after `SAFETY_LOG_RETENTION_DAYS` (default 90); immediately on server restart in this prototype | Studio admin; restart clears |
| IP address | Every request | Server (rate limiting) | Server memory only, 10-minute window | 10 minutes | Automatic |
| Hosting provider request logs | Every request | Vercel | Vercel runtime logs (request path, status, time, region, browser type; never request bodies) | 1 hour on the Hobby plan (Vercel docs, checked 24 November 2026) | Automatic |

## 3. Safety and system logs: what is (and isn’t) in them

| Log | Contains | Never contains | Retention |
|---|---|---|---|
| **Safety events** (Story Studio only) | Time, stage (input, output or provider), category (e.g. `distress`, `pii`, `injection`, `too_long`), action taken, provider name | What the user wrote. This is checked by an automated test (`tests/v2rules.test.js`) | 90 days (configurable); cleared on restart in this prototype |
| **Reported stories** | The AI-written story text and title, the reason chosen, time. The story may paraphrase the user’s Story Studio win, and the report dialog says the story text is shared | Private writing, identity | As above |
| **Usage statistics** | Counts, response times, tokens, estimated AI cost | Any text | Until restart |
| **Server console** | Start-up messages and unexpected errors (error message only) | Request bodies | Hosting provider’s log retention |
| **On-device support check** | Nothing. It keeps no log, counter or result | n/a | n/a |

## 4. External providers

| Provider | Role | Data it receives | Retention and access | Location |
|---|---|---|---|---|
| **Google Gemini API, paid tier** (only if the studio approves and `AI_PAID_TIER_CONFIRMED=true`) | Writes the Story Studio story | The user’s short win, theme and voice, plus approved world notes and the proverb meaning. Never private writing | **Not used to train models** on paid services. Prompts and responses are logged **“for a limited period of time”**, only to detect misuse and meet legal or regulatory duties (Google, *Gemini API Additional Terms*, checked 24 November 2026). No exact number of days is stated, so confirm it in the data processing terms before a pilot | May be stored or cached in **any country** where Google operates |
| **Google Gemini API, unpaid (free) tier** | **Not permitted** by the client | n/a | On unpaid services Google uses submitted content to improve its products, and human reviewers may read it | n/a |
| **Vercel** (current live prototype) | Runs the server and serves the screens | Requests to the server, including Story Studio text in transit | Runtime logs kept for 1 hour on the Hobby plan. Function memory is temporary | Server functions in **Sydney, Australia** (`syd1`); screens served from Vercel’s global network |
| **Render** (alternative host) | Runs the server | Requests to the server, including Story Studio text in transit | Platform logs per Render’s terms (studio to confirm) | Regions: Oregon, Ohio, Virginia, Frankfurt or Singapore. **No Australian region** (Render docs, checked 11 November 2026) |
| **The user’s browser** | Runs everything else | Private writing and kept items | Until deleted | The user’s device |

**Before a pilot:** sign the provider’s data processing terms, confirm paid billing, record retention in the privacy policy, and consider an Australian-hosted alternative if the privacy impact assessment requires it.

## 5. The on-device support check: how it works and how it should be reviewed
**How it works** (`public/js/support-check.js`):
- A short, readable list of phrases about self-harm, suicide and abuse, plus handling for tricky spellings such as “s u i c i d e”.
- It runs when a user finishes or keeps writing, and before a Story Studio win is sent. If a phrase matches, the support screen opens. A Story Studio win that matches is **not sent**.
- It has no network code, no storage and no scoring. An automated test fails the build if the file ever uses `fetch`, `localStorage` or similar.
- Users can switch it off in Privacy.

**Proposed review by a youth mental health professional (before any pilot):**
1. Review the phrase list for missed phrases and harmful false alarms. Use the list in `tests/support-check.test.js` and add the reviewer’s own cases.
2. Review the wording of the support screen and the choice and order of services (Lifeline, 13YARN, Kids Helpline, 000).
3. Advise whether the check should be **on by default**, as now, or offered as a choice on first use.
4. Advise on wording that avoids implying Quiet Wins is a counselling or crisis service.
5. Record the reviewer, date and changes in `docs/HANDOVER.md`, and re-run `npm test`.

## 6. Security measures in the prototype
- Strict Content Security Policy: the page can only load files from its own server, with no third-party scripts, fonts or trackers.
- Other security headers: `nosniff`, `no-referrer`, and a block on being framed by other sites.
- API keys only in environment variables. Admin and tester codes are checked with constant-time comparison.
- Request size limit (8 KB), per-user and daily rate limits.
- HTTPS on Vercel (and on Render, if used).
- **Pilot steps:** proper admin sign-in with multi-factor authentication, a database with encryption at rest, a privacy impact assessment, penetration testing, and the youth mental health review above.
