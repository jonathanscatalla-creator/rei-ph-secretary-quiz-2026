# Congratulations, Secretary!

A standalone, real-time Mentimeter-style live quiz web app for the opening check-in of the **REI Philippines Steering Committee** session.

Participants scan a QR code or open a link (no room code required), take the oath as Secretary of the Department of Energy, rank their instincts across **five facilitator-paced moves**, and unlock the **Cabinet Scoreboard** revealing their **Three Horizons** voice profile (`H1 — Stability`, `H2 — Transition`, `H3 — Transformation`).

---

## Quick Start (Zero-Config Local Demo Mode)

Works out of the box with **zero API keys**—browser tabs stay synced via `BroadcastChannel` + `localStorage`:

```bash
npm install
npm run dev
```

1. Open **Presenter / Projector View**: `http://localhost:3000/host` (default PIN: `REI2026`).
2. Open **Participant View** in a second tab: `http://localhost:3000`.
3. Click **Seed Demo Cabinet** in the Facilitator Dock to test with sample Steering Committee members, or join live in another tab and step through Moves 1–5 to the Scoreboard reveal.

---

## 3-Step Guide: Deploy to Vercel & Test the QR Code on a Phone

### Step 1 — Set up Supabase Realtime (Free Tier)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Copy your **Project URL** and **Anon / Publishable Key** from **Project Settings → API**.

### Step 2 — Deploy to Vercel
1. Push this directory to a GitHub repository and import it in [vercel.com/new](https://vercel.com/new).
2. Add these Environment Variables in Vercel (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_HOST_PIN` *(optional, defaults to `REI2026`)*
3. Click **Deploy**.

### Step 3 — Test the Live QR Code on Your Phone
1. Open `https://<your-vercel-domain>/host` on your laptop and unlock with `REI2026`.
2. Point your phone camera at the QR code on the Lobby screen and tap the link—it drops straight into the sign-in form with no room code.
3. Join as a Secretary on your phone, then click **Start Move 1 →** on your laptop to watch your phone sync in real time through Move 5 and the final **Cabinet Scoreboard** reveal.

---

## Key Safeguards Built In

- **Strict No-Spoiler Rule:** Zero mention of *"Three Horizons"*, *"H1 / H2 / H3"*, *"points"*, or *"scores"* during the Lobby or Moves 1–5; options A, B, and C use identical neutral styling.
- **Strict 20-Seat Concurrency Cap:** Atomic seat check (Postgres advisory lock in Supabase mode; atomic storage check in Local Demo mode). Returning participants reconnect seamlessly via `localStorage` without consuming a second seat.
- **15-Second Presence Heartbeat & Slot Recovery:** Facilitators can free any dropped or duplicate seat with a single click (`×`) in the Lobby roster or Facilitator Dock.
- **Landscape Scoreboard & Exports:** Toggle between Individual Scores (compact 20-seat landscape grid) and a Group Bar Graph of Primary vs. Secondary voices, plus one-click `.csv` and `.json` exports.
