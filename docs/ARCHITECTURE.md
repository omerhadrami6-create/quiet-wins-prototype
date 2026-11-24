# Architecture and design decisions (v2)

![Data flow](diagrams/dataflow.png)

## Two zones
1. **The user’s device.** Captain’s Choice, private writing, the on-device support check, and everything the user keeps. No user writing leaves this zone except through the Story Studio, after consent.
2. **The studio-owned server.** Serves the screens and studio content, and runs the Story Studio pipeline. Optionally calls an AI provider, only with a confirmed paid, no-training account.

## Story Studio request flow
1. **Browser:** consent screen accepted → on-device support check → `POST /api/story` with `adultConfirmed` and `consent`.
2. **Server:** rate limits → input safety check (the shared distress and abuse check, plus personal details, sexual content, violence, hate, injection and off-task rules).
3. **Retrieval:** approved world notes and one proverb, chosen by theme and keywords.
4. **Prompt:** strict rules; the user’s text is fenced inside `<quiet_win>` tags.
5. **Gateway:** the configured provider, used only if `AI_PAID_TIER_CONFIRMED=true`. Otherwise demo mode.
6. **Output check:** length, therapy talk, relationship claims, pressure to return, links. One rewrite attempt, then the fallback, then a calm message. An unsafe draft is never shown.
7. **Label:** “Created with AI” or “Demo mode”. The proverb wording and source come from the library, never from the AI.

## How the concepts work together (client feedback, point 2)
- **Captain’s Choice is the front door** when energy is low: two small options, a private timed prompt, and a gentle ending with a proverb.
- **Private writing** is always available and always private.
- **Story Studio** appears in three places, always optional and always after consent: as one of the two Captain’s Choice options, as a “creative gift” at the end of Captain’s Choice, and from Home.
- **Culture runs through all three:** each ending offers a proverb or Adinkra symbol with its meaning and source, from the same reviewed library.

## Design decisions (and why)

| Decision | Why |
|---|---|
| Private writing never leaves the device; no server storage | Client requirement. Strongest privacy, and nothing to breach |
| On-device support check, using the same file on the server | Client allowed this one exception. One set of rules, tested once, with no network or storage code (enforced by a test) |
| Separate Story Studio consent screen, plus `consent: true` enforced by the server | Informed, deliberate choice; it can’t be bypassed by a buggy app |
| Paid-tier guard (`AI_PAID_TIER_CONFIRMED`) | Client requirement: no free-tier AI. The code refuses to call a live provider without it |
| Adults only (`adultConfirmed`) | Client decision for testing and the initial pilot |
| No accounts, cookies or analytics; no engagement metrics | The client does not want emotional expression to become an engagement target |
| The proverb is attached by the server from the library | Stops the AI inventing cultural content |
| Theme and keyword retrieval over a JSON library | Small library, transparent, no database. Same interface for pgvector later |
| Plain HTML, CSS and JS front end | No build step; easy for the KOI team to read or port |
| Browser speech for narration | Free and private. The author’s voice must never be cloned |
| Swappable AI adapters with automatic fallback to demo | Avoids lock-in; demos never break |

## Changes from the draft report

| Draft report | v2 prototype |
|---|---|
| Story Studio as the first product | Captain’s Choice as the main journey; Story Studio optional and integrated |
| Ages 15+, with an under-15 parent route | Adults only |
| Server-side memory store | Device-only storage, saved only when the user chooses |
| Free-tier AI for testing | No live AI without a paid, no-training, studio-approved account |
| Success target “second story within a month” | Removed. Measures are now respect, control, no pressure, usefulness, and support findability |
| Support: Kids Helpline, Lifeline | Lifeline, 13YARN, Kids Helpline, 000; wording pending professional review |
