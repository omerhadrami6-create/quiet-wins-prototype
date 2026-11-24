# Accessibility check (NFR9: WCAG 2.2 Level AA), prototype v2

- **Tool:** axe-core 4.10.2 automated scan in Chromium (Playwright)
- **Rules:** WCAG 2.0, 2.1 and 2.2, levels A and AA
- **Run:** 11 November 2026, demo mode, phone-sized screen (390 × 844); desktop for admin

| Screen | Rules passed | Violations |
|---|---|---|
| Welcome (adults only, privacy promise) | 23 | 0 |
| Home | 18 | 0 |
| Captain’s Choice: two options | 18 | 0 |
| Captain’s Choice: activity and timer | 18 | 0 |
| Captain’s Choice: private timed writing | 20 | 0 |
| Captain’s Choice: gentle ending | 18 | 0 |
| Story Studio: consent | 22 | 0 |
| Story Studio: write | 20 | 0 |
| Story Studio: story | 18 | 0 |
| Private writing | 20 | 0 |
| Support (on-device check) | 18 | 0 |
| Saved on this device | 18 | 0 |
| Privacy and settings | 20 | 0 |
| Admin: overview | 23 | 0 |
| Admin: content library | 26 | 0 |

**Result: 0 automated violations on 15 screens.**

**Built-in features:**
- A support button on every screen.
- Real buttons and labels, with focus moved to each new screen’s heading.
- A screen-reader announcement area. The timer is announced at start, at one minute left and at the end, not every second.
- Visible focus outlines and contrast of at least 4.5:1.
- Touch targets of 40–48 px.
- Support for reduced motion.
- No time limits: timers are optional guides.

**Still to do by hand:** a keyboard-only walkthrough, a screen-reader pass (VoiceOver or NVDA) and a check at 200% zoom.
