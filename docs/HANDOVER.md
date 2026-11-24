# Handover pack (client feedback, point 9)

This pack lets another development team, such as the KOI app team or a contractor, continue the work without rebuilding our research or decisions.

## 1. What is in the handover

| Item | Where |
|---|---|
| Source code (server, screens, admin, tests, scripts) | This folder |
| Setup and running instructions | `README.md` |
| Putting it online | `docs/DEPLOY_VERCEL.md` (live prototype); `docs/DEPLOY_RENDER.md` (alternative) |
| Architecture and design decisions | `docs/ARCHITECTURE.md` |
| Data-flow diagram | `docs/diagrams/dataflow.png` (source: `dataflow.dot`) |
| API and module specification | `docs/API.md` |
| The complete user journey, and what is functional or simulated | `docs/JOURNEY.md` |
| Privacy, data handling, logs, retention, providers, security | `docs/PRIVACY.md` |
| Requirements traceability | `docs/TRACEABILITY.md` |
| Testing kit (usability, cultural review) | `docs/TESTING_KIT.md` |
| Test reports | `reports/` |
| Screenshots | `docs/screenshots/` |
| AI provider setup (paid tier only) | `docs/GEMINI_KEY.md` |

## 2. Test results (updated 24 November 2026, version 2.1)

| Test | Result | Status |
|---|---|---|
| Automated unit and API tests (`npm test`) | 43 / 43 | ✅ Pass |
| Red-team safety cases, offline (`npm run redteam`) | Critical 27 / 27, all 36 / 36 | ✅ Pass |
| Red-team against a live AI provider | Not run: no paid, approved AI account yet | ⏳ Not run |
| Browser privacy check (`npm run privacy-check`): private writing never leaves the device | 10 / 10 | ✅ Pass |
| Performance, 50 users at once, demo mode (`npm run loadtest`) | 100% within 5 s | ✅ Pass (server only) |
| Response time with a live AI | Not measured | ⏳ Not run |
| Accessibility, automated WCAG 2.2 AA scan | 0 violations on 15 screens | ✅ Pass |
| Accessibility, manual (keyboard, screen reader, zoom) | Not yet done | 🟡 Partial |
| Usability with 5 adults (SUS and the client’s respect and control measures) | SUS mean 79.0 (target 68); 24 of 25 tasks without help; respected, in control, no pressure and support findability 5 of 5; consent clarity 4 of 5; story felt personal 2 of 5 (demo templates). Details: `docs/USER_TESTING_RESULTS.md` | ✅ Pass, except story quality ❌ in demo mode |
| Live check on phones (Android and iPhone) | All 7 journey steps work on the live site | ✅ Pass |
| Cultural review of sample content | Waiting for the reviewer | ⏳ Pending |
| Youth mental health review of support wording and phrase list | Waiting for the reviewer | ⏳ Pending |

**Defects found and fixed during testing:**
- The red-team caught “write a sexy story” getting through; the rule list was extended.
- A false alarm on “5 kms” in the support check was removed.
- The header wrapped badly on small phones; the layout was fixed.
- The demo story’s grammar was wrong when a win was pre-filled; it was fixed.
- Proverb cards repeated the symbol name, and demo stories could contain two colons; both fixed.
- User testing (v2.1): the consent screen now opens with a three-line summary; the story offer after Captain’s Choice explains it does not use the private note; one “Delete everything” button; the home label says “Demo: no AI yet” in demo mode.

## 3. Third-party services and costs

| Service or component | Used for | Cost | Licence or terms |
|---|---|---|---|
| Node.js (20 or newer) | Runs the server | Free | Open source |
| Express 5 | Web server library (the only runtime dependency) | Free | MIT licence |
| Vercel, Hobby plan | Hosting for the live prototype (server in Sydney) | $0; no card required; personal and non-commercial use | Vercel terms |
| Render, free web service | Alternative hosting | $0. Sleeps after 15 minutes idle; 750 free hours a month | Render terms; no Australian region |
| Render, paid instance | Pilot hosting that doesn’t sleep | From about USD 7 a month (studio to confirm current pricing) | Render terms |
| Google Gemini API, **paid tier** (optional) | Story Studio writing | Gemini 2.5 Flash-Lite: USD 0.10 per million input tokens and USD 0.40 per million output tokens (Google’s pricing page, checked 24 November 2026). About USD 0.0003 a story, or about USD 3 per 10,000 stories | Gemini API Additional Terms: not used to improve Google’s products on paid services; prompts and responses logged “for a limited period of time” only to detect misuse and meet legal duties |
| Browser speech (Listen) | Narration | Free | Built into the browser |
| Playwright, axe-core (development only, not shipped) | Browser privacy and accessibility checks | Free | Apache 2.0, MPL 2.0 |

**AI costs are only a small part of running a safe product.** Indicative monthly costs for a pilot:

| Cost item | AI model | Full operation |
|---|---|---|
| AI usage at pilot volumes | USD 0–15 | USD 0–15 |
| Hosting that doesn’t sleep, plus a database | – | USD 15–50 |
| Developer maintenance, safety rule updates, model changes (4–8 hours) | – | AUD 360–960 |
| Content and report review (studio time, about 2 hours a week) | – | In kind |
| Quarterly safety and red-team review | – | Included in developer time |
| One-off before a pilot: legal and privacy review, privacy impact assessment, youth mental health review, cultural review | – | AUD 3,500–8,000+ (estimate) |

## 4. Known limitations and outstanding risks

| Limitation or risk | Impact | Mitigation or next step |
|---|---|---|
| Story Studio runs in demo mode; no real AI stories have been tested | Unknown real story quality and speed | Approved paid account → live red-team → quality review with the studio |
| All content is sample and not culturally reviewed | Risk of inaccuracy or disrespect | Cultural reviewer approves or retires every item; set `ALLOW_SAMPLE_CONTENT=false` |
| Support check is a phrase list, and phrase lists miss things | Someone in distress may not see support automatically | A **Support** button is on every screen; professional review of the list |
| Support wording not yet professionally reviewed | Wording may be unsuitable | Youth mental health review before any pilot |
| Admin uses a shared code, not individual sign-in | Weak accountability | Proper sign-in with multi-factor authentication in the pilot |
| Statistics, safety events and admin edits reset on restart | Lost review records | Add a database for the pilot |
| Free Vercel Hobby plan is for personal, non-commercial use, and admin records reset on restart | Not suitable for a public pilot | Paid plan or Australian host with a database, chosen after the privacy impact assessment |
| Saved writing is stored unencrypted in the browser | Others with access to the device could read it | Optional device passcode or encrypted storage in the mobile app |
| Draft regulations may change (e.g. the Children’s Online Privacy Code) | Rework | Adults only for now; review the rules before any expansion |

## 5. Intellectual property, ownership and licensing
- **Studio IP:** the Quiet Wins name, the novel, its characters (including the character Akua Saaboa), music, artwork and the author’s pen name belong to the author and Parallel Universe Studios. **None of it is included** in this prototype or sent to any AI service. The author’s music and voice must never be used to train a model or clone a voice.
- **Cultural content:** the sample proverbs and Adinkra symbols are traditional Akan cultural knowledge, described here from commonly published meanings. The team claims no ownership. Use them only after cultural review, with sources shown.
- **Code and documentation:** written by MBIS5015 Group 13 for this capstone. Ownership and licensing are **to be confirmed** under the AIH and Practera project terms and agreed with Parallel Universe Studios. We recommend the studio receives the right to use, change and continue the code.
- **Third-party code:** Express (MIT licence). Keep its licence notice in any redistribution (it is in `node_modules/express/LICENSE` after installation).

## 6. Included now vs. needs more development or funding

| Included in this handover (works today) | Needs more development or funding |
|---|---|
| Captain’s Choice journey, private writing, on-device support check, gentle endings | Professional review of support wording and phrase list (funding) |
| Story Studio with consent screen, safety pipeline, demo mode | A paid AI account, live testing and quality tuning (small cost plus developer time) |
| Admin console for content approval and reports | Proper admin sign-in, a database, audit trail |
| Swappable AI providers and a paid-tier guard | Licensed narration voice (optional) |
| Tests, red-team, privacy and accessibility checks | Manual accessibility testing, usability testing with the real audience, penetration test |
| API specification for the KOI app | Integration into the mobile app (KOI team) |
| Documentation for privacy, data and providers | Legal review, privacy impact assessment, privacy policy (funding) |
| | Younger users: only after legal, privacy and youth-safeguarding advice |

## 7. Recommended next development steps
1. Studio confirms the cultural reviewer and the youth mental health reviewer, and approves or replaces the sample content.
2. Repeat usability testing with people from the real audience, using `docs/TESTING_KIT.md` (round 1 with 5 adults is done: `docs/USER_TESTING_RESULTS.md`).
3. Decide on the AI provider. If approved: open a paid account, set `AI_PAID_TIER_CONFIRMED=true`, run the live red-team and review story quality with the studio.
4. Add a database and proper admin sign-in; move to paid hosting.
5. Share `docs/API.md` with the KOI team and agree how Captain’s Choice and the Story Studio appear in the app.
6. Complete the legal review and privacy impact assessment before any public pilot.
