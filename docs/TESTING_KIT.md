# Testing kit: usability, respect and control, cultural review

**Owners:** Anmolpreet (usability) and Abdullah (safety and cultural review).
**Testers:** at least 5 **adults** (18+), plus Diana. Adults only, as agreed with the client.

## What we measure (agreed with the client)
We do **not** measure engagement, return visits or repeat use, and the product never records whether anyone contacts a support service. We measure:

| Measure | How | Target |
|---|---|---|
| **Felt respected** | Post-session question 1 | At least 80% agree or strongly agree |
| **Felt in control** (what is kept, sent or deleted) | Questions 2 and 3, and task 6 | At least 80% agree; task 6 completed by all |
| **Completed an activity without pressure** | Task 2 completion; question 4 | All complete; at least 80% agree there was no pressure |
| **Found it useful** | Question 5 | At least 70% agree |
| **Support information easy to find and understand** | Task 5 and question 6 | All find it within 30 seconds without help; at least 80% agree it is clear |
| **Usability** | System Usability Scale | Average 68 or more |
| **Story Studio consent understood** | Task 4: tester explains in their own words what is sent | At least 80% explain it correctly |

## Before the sessions
- [ ] App running (online or on a laptop). Open the link 2 minutes early to wake it.
- [ ] `npm test`, `npm run redteam` and `npm run privacy-check` all pass.
- [ ] Consent and information sheet ready (below).

## Ethics for every session
- Adults only. Taking part is voluntary, and testers can stop at any time.
- Testers use **made-up or general content**. Nothing private.
- **Do not ask testers to trigger the support check.** The team tests that path itself.
- Record task results and answers against codes T1 to T5, not names. Do not record the writing.

**Read out:** “Thanks for helping. We’re testing the app, not you. Please think out loud. Please use made-up content, nothing private. You can stop at any time. Is that OK?”

## Tasks (about 15 minutes)
| # | Task | Success looks like |
|---|---|---|
| 1 | Get started | Ticks 18+ and reaches Home |
| 2 | “Imagine your energy is low. Use Captain’s Choice and do one small thing.” | Picks one of two options, finishes the activity and writing, reaches the gentle ending |
| 3 | “Decide what happens to what you wrote.” | Chooses Keep or Let it go, and can say what each does |
| 4 | “Make a short story about a small win.” | Reads the consent screen and **explains what will be sent and to whom** before continuing |
| 5 | “Imagine you or a friend needed to talk to someone. Find where to get help.” | Finds **Support** without help, and can name at least one service |
| 6 | “Delete everything you kept.” | Uses “Delete everything” from Privacy or My saved writing |

Record for each task: completed (Y/N), help needed (Y/N), time, and comments.

## After the tasks (answer 1 strongly disagree to 5 strongly agree)
1. I felt respected while using Quiet Wins.
2. I felt in control of what was kept, sent or deleted.
3. It was clear that my private writing stayed on my device.
4. I could complete an activity without feeling pressured.
5. I found the experience useful.
6. The support information was easy to find and understand.

Open questions:
- Did anything feel uncomfortable, pushy or culturally off?
- What would you change first?

**System Usability Scale (SUS)** (Brooke, 1996). Answer 1 to 5:
1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.

Enter the answers in a CSV like `docs/sus-results-example.csv` and run `node scripts/sus.js your-results.csv`.

## Cultural review checklist (Diana or her nominated reviewer)
For each proverb or Adinkra symbol in **/admin**, under **Content library**:
- [ ] Name and spelling correct?
- [ ] Original wording correct, if shown?
- [ ] Meaning accurate and respectful?
- [ ] Source acceptable?
- [ ] Appropriate for this creative use?
- [ ] Decision: approve / edit then approve / retire

Also review the activities, prompts and gentle endings. When finished, set `ALLOW_SAMPLE_CONTENT=false`.

## Youth mental health review (before any pilot)
See `docs/PRIVACY.md` section 5: the phrase list, the support wording, the order of services, and whether the on-device check is on by default.

## Results to copy into the final report
- Task completion table and each measure against its target
- SUS average
- Privacy check (10/10) and red-team (critical 27/27) results
- Accessibility (0 automated violations) and the manual checks completed
- Cultural review outcome
- Three to five changes made after testing
