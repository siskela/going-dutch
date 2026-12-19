# 🥄 Eerste Hapjes

A mobile-first app for two parents to plan and track their baby's first solid foods, synced in real time between both phones.

- **What to try next**: walks a food list in Voedingscentrum order (slightly bitter veg first, then fruit, then other foods), one new food at a time. Peanut & egg are suggested once she's had enough veg/fruit, with a "before 8 months" date.
- **One-tap logging**: the big ＋ opens a sheet with the suggested food already picked, time = now, 3 spoonfuls, you as feeder. Tap a reaction, then Save.
- **Reflux vs reaction**: log reflux episodes separately (on solid-free days too). For a worrying symptom you mark the cause as *food / reflux / not sure*. Only food or not-sure flags the food as **Reacted**. History → *Reflux vs food* shows how often reflux followed each food within 2 h, compared with the overall rate.
- **Repeat tracking**: try counter, coloured acceptance dots, trend, "Offer again" nudges for rejected foods.
- **Allergen check**: weekly ✓/✕ for peanut & egg from first introduction until her first birthday. Home warns if a week was missed.
- **Status at a glance**: Not tried / Trying / Accepted / Reacted (pause & ask doctor), set automatically. You can override it, e.g. after the GP gives the OK. A new reaction flags the food again.
- **Safety tab**, always one tap away: red flags in two tiers (call 112 now / call the GP the same day) with call buttons, foods not before age 1, starting amounts, peanut & egg rules. The red flags also appear in the log sheet as soon as you tick a symptom.
- **Peanut & egg rule**: any reaction to them, even mild redness round the mouth, pauses the food until you've spoken to the doctor. For other foods, mild redness alone is just logged.
- **History**: timeline filterable by food and by reaction. **Export** a PDF report (summary, possible reactions, peanut & egg weeks, foods tried with Dutch names, full log) or a CSV for the consultatiebureau/GP.
- English UI with the **Dutch name** next to every food. **Dark mode** (auto, or set it in Settings) for night feeds.
- Photos, notes, a "Share summary" for the GP per food, JSON backup.
- Works offline: logs made without signal wait and sync when you're back online.

Nothing personal (names, dates) is in this repository. You enter it in the app, and it's stored in **your** Supabase project.

---

## Why Supabase

Supabase gives you a Postgres database, logins, real-time updates and photo storage on one free plan. The access rules are enforced in the database itself: only accounts in your household can read your data.

Firebase would work too. But since late 2024, new Firebase projects need the pay-as-you-go plan for photo storage, so you'd have to add a credit card.

**Honest caveats about the free plan:**
- A free project is **paused after 7 days without any activity**. Daily logging keeps it awake. If you take a break (holiday!), open the Supabase dashboard and click *Restore*. Your data is kept.
- Limits: 500 MB database (years of logs) and 1 GB file storage. The app shrinks photos to roughly 150–300 KB, so that's thousands of photos.
- Free projects have no automatic backups you can download. Use Settings → *Backup* in the app now and then.

## Setup (about 15 minutes, once)

### 1. Create the Supabase project
1. Go to **supabase.com** → *Start your project* → sign in (GitHub or email).
2. *New project*. Name: `hapjes`. Set a database password (save it in your password manager; the app doesn't need it). **Region: West EU (Ireland) or Central EU (Frankfurt)**, close to you and inside the EU.
3. Wait about a minute for it to finish.

### 2. Create the tables
1. Left menu → **SQL Editor** → *New query*.
2. Open [`supabase/schema.sql`](supabase/schema.sql), copy **all** of it, paste it in, click **Run**. You should see "Success. No rows returned".
   (It's safe to run again later, for example after an update.)

### 3. Logins
1. Left menu → **Authentication** → **Sign In / Providers** → *Email*: make sure it's enabled.
   - *Confirm email* ON (default): after creating an account you tap a link in an email, then sign in. Fine, but the free plan's built-in mail only sends a few emails per hour.
   - *Confirm email* OFF: you're signed in immediately. Simplest for a private family app.
2. **Authentication → URL Configuration** → *Site URL*: put the app's address (step 5), e.g. `https://<your-github-name>.github.io/going-dutch/hapjes/`. Confirmation and password-reset emails link there.

### 4. Get the two connection values
**Project Settings** (gear) → **API Keys** (older dashboards: *API*):
- **Project URL**, like `https://abcdefgh.supabase.co`
- **Publishable key** (`sb_publishable_…`) or, on older projects, the **anon public** key (`eyJ…`).

Both are designed to be public: the database rules from step 2 protect your data. **Never** use the `service_role` / secret key in the app.

### 5. Open the app
After this branch is merged into `main`, GitHub Pages publishes it at:
`https://<your-github-name>.github.io/going-dutch/hapjes/`

1. On your phone, open that address. Paste the Project URL and key → *Connect*.
2. *Create account* (email + password) → *Start fresh* → your first name, baby's name, date of birth. The start date fills in at 4 months.
3. Install it: in **Chrome**, menu ⋮ → *Add to Home screen* → *Install* (on some phones it says *Install app*). It then opens full-screen from its own icon, like a normal app.

### 6. Add your partner
1. In the app: ⚙️ Settings → **Invite your partner**. This shares a link containing the connection details and your invite code.
2. Your partner opens the link on their phone → *Create account* → *Join partner* (the code is already filled in) → their first name.
3. Done. Anything either of you logs shows up on the other phone within a second or two.

### 7. Lock the door (recommended)
Once you both have accounts: **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**. Now nobody else can even create an account on your project.

### Optional: bake the connection into the build
Instead of pasting the URL and key on each phone, add two repository **variables** on GitHub (Settings → Secrets and variables → Actions → *Variables*): `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`. The deploy workflow passes them to the build.

---

## Try it without Supabase
On the first screen, tap **"Try it first (demo)"**. Everything works, but data stays in that browser only and there's no syncing. Settings → *Leave demo* wipes it.

## About the PDF export
History → Export → *PDF report* shows a preview first. Then:
1. Tap **Save as PDF / print**. Chrome's print screen opens.
2. At the top, tap the printer name and pick **Save as PDF**.
3. Tap the round blue **PDF** button and choose where to save it (e.g. Downloads).

You can then share the file via WhatsApp or email, or just show it on your phone at the appointment. This works from the installed app as well as in Chrome.

## Updating
When a new version adds database changes (like the Dutch food names), run `supabase/schema.sql` again in the SQL Editor. It only adds what's missing, and your data stays.

## Changing things
| What | Where |
|---|---|
| Starter food list (names, order, tips, ages) | `src/data/library.js`, only used when a household is created. After that, edit foods in the app. |
| Safety texts | `src/data/safety.js` |
| Status / suggestion rules | `src/lib/logic.js` (tested in `test/logic.test.mjs`) |
| "Days per new food" (default 3) and "veg/fruit before peanut & egg" (default 6) | In the app: Settings → Suggestions |

```bash
npm install
npm run dev:hapjes      # local dev server
npm run test:hapjes     # logic tests
npm run build           # builds Going Dutch + this app into dist/
```

## Medical note
This app organises your notes. It doesn't diagnose anything. The safety texts follow Voedingscentrum's *eerste hapjes* advice as of when they were written. Check voedingscentrum.nl, and ask your consultatiebureau or GP, especially about reflux and anything that looks like a reaction.
