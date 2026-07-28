# SyncCanvas: Complete Setup & Run Guide

This guide will walk you through setting up and running all four SyncCanvas applications from scratch.

---

## 0. Prerequisites
Before starting, ensure you have the following installed on your machine:
1. **Node.js** (v18 or higher) and **npm** (v9 or higher).
2. **Git** (optional, but recommended).
3. **Rust** (required for the Desktop app). Install from [rustup.rs](https://rustup.rs/).
4. **Android Studio** (optional, but required if you want to run the mobile app on a desktop Android emulator).

## 1. Database Setup (Supabase)
SyncCanvas uses Supabase for PostgreSQL database, Authentication, and Realtime broadcast channels.

1. Go to [supabase.com](https://supabase.com) and sign in or create an account.
2. Click **New Project** and create a project (e.g., "SyncCanvas").
3. Wait for the database to provision (takes ~2 minutes).
4. On the left sidebar, click on the **SQL Editor**.
5. Open the file `supabase/schema.sql` from the repository, copy its entire contents, and paste it into the SQL Editor.
6. Click **Run**. This will create the `profiles`, `boards`, and `two_factor_codes` tables, and set up Row Level Security (RLS) policies.
7. Go to **Project Settings** (the gear icon on the bottom left) -> **API**. Here you will find your **Project URL** and **anon public** key. You will need these for all the apps.
8. (Optional) If you want real email verification for signups, go to **Authentication** -> **Providers** -> **Email** and enable "Confirm email".

---

## 2. Web App (Next.js)

The web app is the core application where users can draw, manage boards, and sign up.

### Configuration
1. Open your terminal and navigate to the web folder:
   ```bash
   cd web
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```
3. Open `.env.local` in your code editor and fill in the following values:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase Anon Key.
   - `RESEND_API_KEY`: An API key from [resend.com](https://resend.com) (used for sending 2FA emails).
   - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY`: Keys from Google reCAPTCHA v2.
   - `NEXT_PUBLIC_APP_URL`: `http://localhost:3000` (for local development).

### Running the App
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 3. Mobile App (Android/iOS via Expo)

The mobile app allows you to view and draw on boards directly from your phone.

### Configuration
1. Open a new terminal tab and navigate to the mobile folder:
   ```bash
   cd mobile
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL`: Your Supabase Project URL.
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase Anon Key.

### Running the App
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Expo server:
   ```bash
   npx expo start
   ```
3. **To view on your phone**: Download the **Expo Go** app from the Google Play Store or Apple App Store. Scan the QR code displayed in your terminal using the Expo Go app.
4. **To view on an emulator**: Press `a` in the terminal to launch the app on an Android Emulator (requires Android Studio to be installed and an AVD set up).

---

## 4. Chrome Extension

The Chrome extension allows you to access your boards quickly and clip the current webpage (title + URL) to a special "Clipped notes" board.

### Configuration
1. Open a new terminal tab and navigate to the extension folder:
   ```bash
   cd chrome-extension
   ```
2. Open the file `src/config.ts` in your code editor.
3. Replace the placeholder values with your Supabase credentials:
   ```typescript
   export const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
   export const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
   export const APP_URL = 'http://localhost:3000'; // or your Vercel deployment URL
   ```

### Building and Loading
1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the extension bundle:
   ```bash
   npm run dist
   ```
   *(This creates a `dist/` folder containing the ready-to-use extension).*
3. Open Google Chrome and go to the URL: `chrome://extensions/`
4. Toggle **Developer mode** ON (in the top right corner).
5. Click **Load unpacked** (top left).
6. Select the `chrome-extension/dist` folder in your project directory.
7. The SyncCanvas extension is now installed. You can click its icon in the Chrome toolbar to open the popup, log in, and view your boards.

---

## 5. Desktop App (Tauri)

The desktop app wraps the web application in a native window and provides a custom native Rust command to export your boards as PNG images to your computer.

### Configuration
1. Open a new terminal tab and navigate to the desktop folder:
   ```bash
   cd desktop
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` and fill in:
   - `VITE_SUPABASE_URL`: Your Supabase Project URL.
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key.

### Running the App
*(Ensure you have Rust installed as mentioned in the prerequisites).*
1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Launch the Tauri desktop app in development mode:
   ```bash
   npm run tauri dev
   ```
3. The first time you run this, Rust will download and compile the necessary crates, which may take a few minutes. Once compiled, a native window will appear running SyncCanvas.
4. If you wish to build a standalone installer (`.msi` on Windows, `.app`/`.dmg` on Mac), you can run:
   ```bash
   npm run tauri build
   ```
