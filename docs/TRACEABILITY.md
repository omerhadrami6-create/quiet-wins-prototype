# Traceability: client feedback and requirements → code → evidence

Status key: ✅ done and tested · 🟡 done in the prototype, with a pilot step still needed · ⏳ depends on people outside the team · 📄 handled in the final report

## A. Client feedback (draft report review, November 2026)

| # | Client request | What we did | Evidence | Status |
|---|---|---|---|---|
| 1 | Compare Captain’s Choice and a private writing space with the Story Studio; add rejection criteria | Both built and working. Scoring and rejection criteria go in the final report | Screens 03–06 and 10 | 🟡 build ✅ · scoring 📄 |
| 2 | Show how the concepts work together, with a roadmap | Story Studio is one of the Captain’s Choice options and an optional gift at the end; proverbs link all three | `ARCHITECTURE.md`; `JOURNEY.md` | ✅ build · 📄 roadmap |
| 3 | One complete user journey; what is simulated, functional or needed | Captain’s Choice → private writing → ending → optional story, working end to end | `JOURNEY.md` table; screenshots 01–09 | ✅ |
| 4a | Private writing not stored on a server; on-device or no storage | Device only, and only when the user presses Keep | `privacy-check-report.md` 10/10 | ✅ |
| 4b | Not sent to AI or analysed; on-device check only | `support-check.js` runs in the browser; tests confirm it has no network or storage code and that only `createStory()` sends text | `support-check.test.js` | ✅ |
| 4c | How the check is reviewed by a youth mental health professional | Review process written | `PRIVACY.md` section 5 | ⏳ reviewer |
| 4d | Separate, informed consent for Story Studio | Consent screen (what is sent, what isn’t, to whom, checks, afterwards); server rejects requests without consent | `v2rules.test.js`; screenshot 07 | ✅ |
| 4e | Document data, processing, logs, retention, deletion, providers | Full inventory | `PRIVACY.md` sections 2–4 | ✅ |
| 5 | Remove the engagement target; measure respect, control, no pressure, usefulness, support findability; no tracking of support contact | No analytics; new measures | `TESTING_KIT.md` | ✅ · ⏳ testing |
| 6 | Adults only; remove the under-15 route | “I am 18 or older” confirmation; server requires `adultConfirmed` | `v2rules.test.js` | ✅ |
| 7 | Keep commercial options separate; label revenue as assumptions; separate AI cost from full cost | No paid features in the prototype; cost table splits AI from full operation | `HANDOVER.md` section 3 | ✅ · 📄 |
| 8 | Re-check statistics against primary sources; flag draft rules | For the final report | – | 📄 |
| 9 | Handover pack | Architecture, data flow, API and modules, code, setup, test results, privacy, providers and costs, limitations, IP, next steps, included vs funding | `HANDOVER.md` and linked docs | ✅ |
| – | Placeholder content only; nothing of the studio’s sent to AI | Only team-written samples; no manuscript, music, artwork or character content | `data/library.json` | ✅ |
| – | Akua Saaboa (pen name and a character) not used | Not used anywhere | `library.json` note | ✅ |
| – | Support services: Lifeline, 13YARN, Kids Helpline, 000 | Added; wording marked as draft pending professional review | `v2rules.test.js` | ✅ · ⏳ review |
| – | Paid, no-training AI only | Paid-tier guard in code | `v2rules.test.js` | ✅ |
| – | API and module specifications for the KOI team | Written | `API.md` | ✅ |

## B. Original requirements (draft report, section 5), as updated

| ID | Requirement | v2 status |
|---|---|---|
| FR1 | AI disclosure and labels | ✅ Consent screen plus a label on every story |
| FR2 | Age check | ✅ **Adults only** (the under-15 route is removed from scope) |
| FR3 | Write a short win (300 characters) | ✅ |
| FR4 | Voice and theme | ✅ Character voice still “coming soon” until the studio approves |
| FR5 | Story grounded in approved content | ✅ Retrieval plus rules; live AI quality ⏳ |
| FR6 | Approved proverb with source | ✅ Server-attached; cultural approval ⏳ |
| FR7 | Safety checks and support | ✅ Now also on the device |
| FR8 | Memory | ✅ Device only; keep, delete and download |
| FR9 | Admin | ✅ Now also covers activities, prompts and endings |
| FR10 | Narration | 🟡 Browser voice |
| FR11 | Swappable provider | ✅ Plus the paid-tier guard |
| FR12 | Report a story | ✅ The dialog says the story text is shared |
| FR13 | Share as image | ✅ |
| NFR1 | Red-team 100% of critical cases | ✅ Offline 27/27 · ⏳ live |
| NFR2–3 | Privacy, no training | ✅ Device-only private writing; paid tier enforced |
| NFR4 | Security | 🟡 Strict CSP, headers, rate limits; proper sign-in at pilot |
| NFR5 | Retention | ✅ Documented per category |
| NFR6 | Cultural approval | ⏳ |
| NFR7 | 90% of stories within 5 s | ✅ Server · ⏳ live AI |
| NFR8 | SUS of 68+ | ⏳ Testing |
| NFR9 | WCAG 2.2 AA | ✅ 0 automated violations on 15 screens · 🟡 manual |
| NFR10 | No dark patterns | ✅ No streaks, notifications, counters or engagement metrics |
| NFR11–12 | Portability, availability | ✅ |
