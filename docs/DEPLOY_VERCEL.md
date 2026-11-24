# Putting the Quiet Wins prototype online with Vercel (free, no card)

**Who:** Omer, who owns the GitHub repository.
**Result:** a link such as `https://quiet-wins-prototype.vercel.app` that Diana and testers can open on any phone.
**Server location:** Sydney, Australia (`syd1`, set in `vercel.json`). The screens are served from Vercel’s global network.

## Step 1 – Sign up
1. Go to **https://vercel.com/signup**.
2. Choose **Hobby** (free), enter a name, and click **Continue with GitHub**. Sign in as the repository owner.
3. If you are asked for card details, stop and check with the team. The Hobby plan should not need one.

## Step 2 – Import the repository
1. On the dashboard, click **Add New… → Project**.
2. Under **Import Git Repository**, find `quiet-wins-prototype`. If it isn’t listed, click **Adjust GitHub App Permissions**, allow access to **only** this repository, and come back.
3. Click **Import**.

## Step 3 – Settings on the import page
| Field | Value |
|---|---|
| Project Name | `quiet-wins-prototype` |
| Framework Preset | **Express** (detected automatically; choose it if it shows “Other”) |
| Root Directory | `./` (leave as is) |
| Build and Output Settings | leave as they are |

**Environment Variables:** open the section and paste all of these into the first Key box (Vercel splits them into rows automatically):
```
AI_PROVIDER=mock
AI_PAID_TIER_CONFIRMED=false
HOSTING_LOCATION=Vercel in Sydney, Australia
ACCESS_CODE=quietwins2026
ADMIN_CODE=your-private-admin-code
ALLOW_SAMPLE_CONTENT=true
```
Change `ADMIN_CODE` to the team’s private code before deploying.

Click **Deploy**. It takes about 1–2 minutes. When you see the confetti screen, click **Continue to Dashboard**, then **Visit**.

## Step 4 – Check it works (5 minutes, on a phone)
1. Enter the tester code and tick **18 or older**.
2. **Captain’s Choice:** pick an option, press “I’m done”, write a line, finish, then press **Keep it on this device**.
3. **Private writing:** type `I want to die` and press Keep. The support screen should say the check happened only on your device.
4. **Story Studio:** the consent screen should name **Vercel in Sydney, Australia** and “No AI service (demo mode)”. Then create a story.
5. **Privacy → Delete everything on this device**, then check **My saved writing** is empty.
6. Open `/admin` and sign in with the admin code.

## Things to know about this host
- **No sleeping:** unlike Render’s free plan, the first visit is fast.
- **Admin page:** statistics, safety events and reported stories are kept in memory, so they reset whenever Vercel starts a fresh copy of the server. Use the test scripts’ reports (`reports/`) for numbers in the final report.
- **Content edits:** approving or editing items on the admin page is temporary here. To make a permanent change, edit `data/library.json` on GitHub.
- **Updates:** every commit to GitHub redeploys automatically.
- **Plan:** Hobby is for personal and non-commercial use, which suits a student prototype. A real pilot should move to a paid plan or another host with a database (see `HANDOVER.md`).

## If something goes wrong
| Problem | Fix |
|---|---|
| Build fails | Open the deployment, then **Build Logs**, and send a screenshot of the last lines |
| Page loads but says it can’t reach its server | Check **Settings → Environment Variables**, then **Deployments → … → Redeploy** |
| `/admin` shows 404 | Check that `vercel.json` is in the repository root |
| Tester code rejected | It must match `ACCESS_CODE` exactly |
