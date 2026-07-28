# SyncCanvas

A real-time collaborative whiteboard built with Next.js, Supabase, Expo, and Tauri.

> **Demo**: Draw together across web, Android, Chrome extension, and desktop — all sharing the same Supabase backend.

---

## Repository Layout

```
synccanvas/
├── web/                  Next.js 14 app (Vercel)
├── chrome-extension/     Manifest V3 extension (esbuild)
├── mobile/               Expo app (Android / iOS)
├── desktop/              Tauri v2 + Vite app (Windows / macOS / Linux)
├── supabase/
│   └── schema.sql        Run once in Supabase SQL editor
├── docs/
│   ├── REALTIME.md       Real-time architecture write-up
│   └── PROPOSAL.md       Two-week project proposal
└── README.md             This file
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 18 |
| npm | ≥ 9 |
| Rust | ≥ 1.77 (for desktop) |
| Android Studio | Latest (for mobile) |
| Expo CLI | Included via npx |

---

## 1. Supabase Setup (one-time)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → paste the contents of `supabase/schema.sql` → **Run**.
3. In **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. In **Authentication → Email**, enable **"Confirm email"** if you want email verification.

---

## 2. Web App (`web/`)

### Setup

```bash
cd web
cp .env.example .env.local
# Fill in all values in .env.local
npm install
```

### Environment variables (`web/.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
RESEND_API_KEY=re_xxxx                          # from resend.com
RESEND_FROM_EMAIL=SyncCanvas <onboarding@resend.dev>
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lxx...          # from Google reCAPTCHA v2
RECAPTCHA_SECRET_KEY=6Lxx...                    # server-only
NEXT_PUBLIC_APP_URL=http://localhost:3000        # change to Vercel URL after deploy
```

### Run locally

```bash
npm run dev
# Open http://localhost:3000
```

### Deploy to Vercel

1. Push to a **public GitHub repository**.
2. Import the repo into [vercel.com](https://vercel.com) → set **Root Directory** to `web`.
3. Add all environment variables from `.env.local` in Vercel's dashboard.
4. Deploy. Update `NEXT_PUBLIC_APP_URL` to your Vercel domain.

---

## 3. Chrome Extension (`chrome-extension/`)

### Setup & Build

```bash
cd chrome-extension

# Edit src/config.ts — fill in your Supabase URL and anon key
# SUPABASE_URL = 'https://xxxx.supabase.co'
# SUPABASE_ANON_KEY = 'your_anon_key'
# APP_URL = 'https://your-vercel-domain.vercel.app'

npm install
npm run dist           # builds to dist/
```

### Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** → select the `chrome-extension/dist/` folder
4. The SyncCanvas icon appears in your toolbar

### What it does

- **Logged out**: Email + password sign-in
- **Logged in**: See your boards, click to open them in the web app
- **+ New board**: Creates a board and opens it in a new tab
- **📎 Clip page**: Adds a sticky note with the current page title + URL to your "Clipped notes" board

---

## 4. Android App (`mobile/`)

### Setup

```bash
cd mobile
cp .env.example .env
# Fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
npm install
```

### Run

```bash
# On a physical device or emulator:
npx expo start

# Press 'a' to open on Android emulator
# Or scan the QR code with the Expo Go app on your phone
```

### Build APK (optional)

```bash
npx eas build --platform android --profile preview
```

---

## 5. Desktop App (`desktop/`)

### Prerequisites

- Install **Rust** via [rustup.rs](https://rustup.rs)
- On Windows: install [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (usually pre-installed on Windows 11)
- On Linux: install WebKitGTK: `sudo apt install libwebkit2gtk-4.1-dev`

### Setup

```bash
cd desktop
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
```

### Run in development

```bash
npm run tauri dev
```

### Build installer

```bash
npm run tauri build
# Output in desktop/src-tauri/target/release/bundle/
```

### Native PNG Export

The desktop app has a real Rust command `export_board_png` that writes canvas PNG bytes to disk. Click **Export PNG** in any board → choose a save location in the native file picker → the file is written directly by Rust using `std::fs::write`.

---

## 6. Real-time Architecture

See [`docs/REALTIME.md`](docs/REALTIME.md) for a full write-up.

**TL;DR**:
- **Broadcast**: draw events go peer-to-peer via Supabase Realtime (sub-100ms)
- **Postgres**: elements are debounce-saved (~1.6s) for durability
- **Presence**: cursor positions tracked via Supabase Presence gossip protocol
- **No custom server**: incompatible with Vercel serverless — Supabase handles all WebSocket infrastructure

---

## 7. Acceptance Checklist

- [ ] Sign up (with reCAPTCHA) → log in → 2FA email code → dashboard
- [ ] Create / rename / delete a board from the dashboard
- [ ] Open same board in two browser sessions → live cursors + drawings update without refresh
- [ ] roughjs shapes look hand-sketched (not geometric)
- [ ] Chrome extension: log in, see boards, create a board, clip a page
- [ ] Android app: log in, see boards, open one, draw — appears live on web session
- [ ] Desktop app: log in, draw, export PNG via native Rust command with file picker

---

## 8. Environment Variables Quick Reference

| Platform | File | Variable |
|---|---|---|
| Web | `.env.local` | `NEXT_PUBLIC_SUPABASE_URL` |
| Web | `.env.local` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Web | `.env.local` | `RESEND_API_KEY` *(server-only)* |
| Web | `.env.local` | `RESEND_FROM_EMAIL` |
| Web | `.env.local` | `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` |
| Web | `.env.local` | `RECAPTCHA_SECRET_KEY` *(server-only)* |
| Web | `.env.local` | `NEXT_PUBLIC_APP_URL` |
| Mobile | `.env` | `EXPO_PUBLIC_SUPABASE_URL` |
| Mobile | `.env` | `EXPO_PUBLIC_SUPABASE_ANON_KEY` |
| Desktop | `.env` | `VITE_SUPABASE_URL` |
| Desktop | `.env` | `VITE_SUPABASE_ANON_KEY` |
| Extension | `src/config.ts` | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `APP_URL` |

> ⚠️ Never commit `.env.local`, `.env`, or any file containing real secret values. Only `.env.example` files are committed.

---

## 9. Tech Stack

| Layer | Technology |
|---|---|
| Web frontend | Next.js 14 (App Router, TypeScript, Tailwind CSS) |
| Web canvas | roughjs (hand-drawn rendering) |
| Backend | Supabase (Postgres + Auth + Realtime) |
| Transactional email | Resend |
| Auth (signup) | Google reCAPTCHA v2 + Supabase Auth + custom 2FA OTP |
| Chrome extension | Manifest V3, esbuild |
| Mobile | Expo (managed workflow), React Native SVG |
| Desktop | Tauri v2, Vite, TypeScript, roughjs |
| Icons | lucide-react |
| Deployment | Vercel (web), EAS Build (mobile), Tauri bundler (desktop) |
