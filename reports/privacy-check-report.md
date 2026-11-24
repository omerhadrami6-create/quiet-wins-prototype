# Privacy check report (browser test)

- **Run:** 2026-11-11 12:55 UTC, Chromium, phone-sized screen, demo mode
- **Result:** 10 / 10 checks passed
- **Network requests inspected:** 7

| Check | Result | Detail |
|---|---|---|
| Captain's Choice writing is kept on the device when the user chooses “Keep” | ✅ Pass | found in this browser's storage |
| On-device check shows support information when needed | ✅ Pass | support screen with 'checked only on your device' note |
| Story Studio shows the consent screen before anything is sent | ✅ Pass | consent screen visible |
| Consent cannot be skipped | ✅ Pass | error shown when the box is not ticked |
| “Delete everything” removes all saved writing and stories | ✅ Pass | remaining keys: [] |
| Captain's Choice writing never appears in any network request | ✅ Pass | 7 requests inspected |
| Private writing never appears in any network request | ✅ Pass | 7 requests inspected |
| Writing that triggered the support check never appears in any network request | ✅ Pass | 7 requests inspected |
| The Story Studio win is sent only to POST /api/story, after consent | ✅ Pass | POST /api/story |
| The page makes no requests to any other website (no trackers, fonts or analytics) | ✅ Pass | none |

Requests the page made:

- GET /
- GET /css/app.css
- GET /js/support-check.js
- GET /js/app.js
- GET /api/config
- GET /api/content/public
- POST /api/story
