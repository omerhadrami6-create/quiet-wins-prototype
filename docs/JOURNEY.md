# The complete user journey (client feedback, point 3)

This journey works end to end in the prototype using a small set of sample content. Screenshots are in `docs/screenshots/`.

## Captain’s Choice → private writing → gentle ending → optional story gift

| Step | What the user sees and does | What happens behind the scenes | Screenshot |
|---|---|---|---|
| 1. Welcome | Reads the privacy promise and ticks “I am 18 or older” (plus the tester code during testing) | Confirmation kept for this browser session only | 01 |
| 2. Home | Chooses **Captain’s Choice**, **Private writing** or **Story Studio**. The first two are labelled “No AI · stays on this device” | Studio content loaded from `/api/content/public`. No user data | 02 |
| 3. Two small options | Exactly **two** options: one for the body (walk, stretch, water, a song) and one for the mind (a few minutes of writing, or a short story). Can ask for two different ones, or choose “Not today” | Options picked in the browser from approved activities | 03 |
| 4. The activity | Instructions and an optional timer (“only a guide, stop whenever you like”), then “I’m done” | Timer runs in the browser; screen readers hear only the start, one minute left, and the end | 04 |
| 5. Private timed writing | A gentle prompt (e.g. “What is one small thing you noticed just now?”), a 3–5 minute optional timer, and the note “Just for you. This stays on this device.” | Text stays in browser memory only | 05 |
| 6. On-device check | If the writing contains a phrase that suggests the person may need support, a support screen appears (Lifeline, 13YARN, Kids Helpline, 000) with “This check happened only on your device. Nothing was saved or sent.” Otherwise this step is invisible | `support-check.js` runs in the browser; nothing stored or sent | 11 |
| 7. Gentle ending | A short closing line, a proverb or Adinkra symbol with its meaning and source, and a choice: **Keep it on this device** or **Let it go** | “Keep” saves to this browser only; “Let it go” clears it | 06 |
| 8. Optional creative gift | “Make me a story” opens the **Story Studio consent screen**. The suggested win is based on the activity chosen (“Today my energy was low, but I still chose to do one small thing: a five-minute walk”), **never** on the private writing | Nothing sent until the user agrees | 07 |
| 9. Consent | Plain-English list: what is sent, what is never sent, who it goes to, how it’s checked, what happens afterwards. Must tick to continue | Consent held for this session only | 07 |
| 10. Story | User edits the win, picks voice and theme, presses “Send and create my story”. Gets a labelled short story with a proverb, plus Listen, Keep on this device, Share as image, Report | On-device check first, then the server pipeline (section 6 of the report) | 08–09 |

The **Story Studio** can also be chosen as one of the two Captain’s Choice options, or opened directly from Home.

## What is functional, what is simulated, and what is needed to make it fully operational

| Part | Status in the prototype | What is needed to make it fully operational |
|---|---|---|
| Welcome, adults-only confirmation, privacy promise | **Functional** | Final wording reviewed for the pilot privacy policy |
| Captain’s Choice (two options, activity, timer, private writing, gentle ending) | **Functional**, with sample activities, prompts and endings | Studio approval of activities, prompts and endings in the admin page |
| Private writing space (prompts, timer, keep, delete, download) | **Functional**, stored on the device only | None for a pilot; optional encrypted device storage later |
| On-device support check | **Functional**, with a draft phrase list | Review by a youth mental health professional (`PRIVACY.md` section 5) |
| Support screen and services | **Functional**, with draft wording | Professional review of wording and order of services |
| Proverbs and Adinkra symbols | **Functional**, with sample content marked “pending cultural review” | Cultural reviewer approves, edits or retires each item |
| Story Studio consent screen | **Functional** | Final wording once the AI provider and hosting are confirmed |
| Story Studio story writing | **Simulated (demo mode)**: stories are written from templates and nothing is sent to an AI service | A paid, no-training AI account approved by the studio, `AI_PAID_TIER_CONFIRMED=true`, a live red-team run, and quality testing |
| Server safety checks, rate limits, admin console, reports | **Functional** | Proper admin sign-in, a database (statistics and edits reset on restart today) |
| Narration (“Listen”) | **Functional**, using the browser’s built-in voice | Optional licensed voice. Never a clone of the author’s voice |
| Share as image | **Functional** | None |
| Mobile app (KOI team) | Not built here | Integrate using `docs/API.md` |
