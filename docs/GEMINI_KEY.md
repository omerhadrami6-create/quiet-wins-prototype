# Connecting a live AI provider (only once the studio approves)

**Client requirement:** an external AI service may only be used on **paid, no-training terms**, with documented data handling and the studio’s written approval. **Do not use the free tier.** On unpaid services, Google uses submitted content to improve its products, and human reviewers may read it.

Until approval, leave `AI_PROVIDER=mock` and `AI_PAID_TIER_CONFIRMED=false`. Everything works in demo mode.

## Steps once approved (Gemini, paid tier)
1. Whoever will hold the account (ideally the studio, or Omer on its behalf) signs in at **https://aistudio.google.com**.
2. Create an API key (**Get API key**, then **Create API key**) and **set up billing** on the linked Google Cloud project, so the key runs on the paid tier.
3. Record in `docs/HANDOVER.md`: who owns the account, the date, and the terms checked (Gemini API Additional Terms and Usage policies).
4. In `.env` or Render’s environment settings:
   ```
   AI_PROVIDER=gemini
   GEMINI_API_KEY=your-key
   AI_PAID_TIER_CONFIRMED=true
   ```
5. Restart. The terminal should show `Story Studio AI: gemini (key found, paid tier confirmed)`, and the consent screen will name “Google Gemini API (paid tier)” with its data terms.
6. Run `npm run redteam -- --live <address> --code <code>`. Every critical case must pass before anyone else uses it.

## What Google’s paid terms say (checked 24 November 2026; re-check before use)
- Prompts and responses are **not used to improve Google’s products**.
- They are logged **“for a limited period of time”**, only to detect misuse and meet legal or regulatory duties. The terms give no exact number of days, so confirm it before a pilot.
- Data may be stored or cached **in any country** where Google operates.

## Keep the key safe
Never put the key in code, screenshots, the report or chat groups. `.env` is excluded from GitHub. If a key is exposed, delete it and create a new one.

## Model
The default is `gemini-2.5-flash-lite`, the low-cost model used for the report’s cost estimates. Newer models such as `gemini-3.5-flash-lite` also work: change `GEMINI_MODEL`.
