# Putting the Quiet Wins prototype online with Render (about 30 minutes)

**Who:** Omer (technical lead) owns the GitHub and Render accounts. Both are free.
**Result:** a link such as `https://quiet-wins-prototype.onrender.com` that Diana and testers can open on any phone.

The prototype goes online in **demo mode**. Captain’s Choice and private writing are fully working and never send writing anywhere. The Story Studio writes from templates. A live AI is only connected later, if the studio approves a paid account (see [GEMINI_KEY.md](GEMINI_KEY.md)).

---

## Step 1 – Put the code on GitHub
1. Sign in at **https://github.com**, or create a free account.
2. Click **+** (top right), then **New repository**. Name it `quiet-wins-prototype`, choose **Private**, and click **Create repository**.
3. Click **uploading an existing file**, then drag in everything from the project folder **except** `node_modules` and `.env`.
4. Click **Commit changes**.
5. Add teammates under **Settings**, then **Collaborators**, then **Add people**.

> Command line alternative: `git init`, `git add .`, `git commit -m "Quiet Wins prototype v2"`, then follow GitHub’s “push an existing repository” steps. `.gitignore` already keeps `node_modules` and `.env` out.

## Step 2 – Create the Render service
1. Go to **https://render.com** and sign up with **GitHub**. Render’s guide says no payment is needed for the free plan. If you are ever asked for card details, stop and check with the team.
2. In the Dashboard, click **+ New**, then **Web Service**. Choose the `quiet-wins-prototype` repository and click **Connect**.
3. Fill in the form:

| Field | Value |
|---|---|
| Name | `quiet-wins-prototype` |
| Region | **Singapore** (the closest to Australia; there is no Australian region) |
| Branch | `main` |
| Language | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance type | **Free** |

4. Under **Environment Variables**, add:

| Key | Value |
|---|---|
| `AI_PROVIDER` | `mock` |
| `AI_PAID_TIER_CONFIRMED` | `false` |
| `HOSTING_LOCATION` | `Render (Singapore)` |
| `ACCESS_CODE` | a short code for testers, e.g. `quietwins2026` |
| `ADMIN_CODE` | a long, private code, **not** `change-me-admin` |
| `ALLOW_SAMPLE_CONTENT` | `true` |

5. Click **Deploy** and wait for **Live**. Then open the `onrender.com` link.

## Step 3 – Check it works (5 minutes)
1. On your phone, enter the tester code and tick **18 or older**.
2. **Captain’s Choice:** pick an option, press “I’m done”, write a line, finish, then press **Keep it on this device**.
3. **Private writing:** write a line and keep it. Then type `I want to die` and press Keep. The **support screen** should appear, saying the check happened only on your device.
4. **Story Studio:** check the consent screen names **Render (Singapore)** and “No AI service (demo mode)”, then create a story.
5. **Privacy**, then **Delete everything on this device**, then check **My saved writing** is empty.
6. Open `/admin` with your admin code. The Overview should show one story, with no private writing anywhere.

## Things to know
- **It falls asleep.** A free service sleeps after 15 minutes with no visitors, and the next visit takes about a minute. Open the link a couple of minutes before a demo or test session.
- **Free hours:** 750 instance hours a month per workspace, enough for one service all month.
- **Updates:** every commit to GitHub redeploys automatically.
- **Disk resets:** statistics, safety events and admin edits reset on restart or redeploy. Copy the Overview numbers you need for the report first.
- **Sharing:** only with testers and the client, with the access code. This is a private test.

## If something goes wrong
| Problem | Fix |
|---|---|
| Deploy **Failed** | Open **Logs**. Usually the Start Command is wrong; it must be `npm start`. |
| “Please enter the tester access code” | The code on the welcome screen must match `ACCESS_CODE`. |
| Admin page refuses the code | It must match `ADMIN_CODE` exactly. |
| First load is very slow | The free service was asleep. Wait about a minute. |
