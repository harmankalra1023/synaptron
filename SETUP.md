# SETUP.md — Synaptron (IIIT Raichur)

Complete step-by-step free-tier deployment and configuration guide for **Synaptron**.

---

## 1. Prerequisites
- Node.js 20+ (`npm install`)
- A Google account for Firebase Console & (optional) Gmail SMTP App Password
- A Vercel account (free Hobby tier works great)

---

## 2. Create a Free Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Create a project**.
2. Name it e.g. `synaptron-iiitr` (Google Analytics is optional).
3. Inside the project, register a **Web App** (`</>` icon):
   - Copy the `firebaseConfig` values into `.env.local`:
     - `NEXT_PUBLIC_FIREBASE_API_KEY`
     - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
     - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
     - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
     - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
     - `NEXT_PUBLIC_FIREBASE_APP_ID`

---

## 3. Enable Google Sign-In (Firebase Authentication)
1. Go to **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Google**.
3. Pick a project support email (`harmankalra1.0.5@gmail.com`) and click **Save**.
4. Under **Settings → Authorized domains**, ensure:
   - `localhost` is listed (default).
   - After deploying to Vercel, add your production domain (e.g. `synaptron-iiitr.vercel.app` or your custom domain).

### College Email Domain Restriction
- In `.env.local`:
  - `NEXT_PUBLIC_ALLOWED_COLLEGE_DOMAIN=` — leave **blank** during testing so any verified Google account can sign in.
  - When ready for college-only launch, verify the exact official IIIT Raichur student email domain (for example `iiitr.ac.in`) and set `NEXT_PUBLIC_ALLOWED_COLLEGE_DOMAIN=iiitr.ac.in`.
  - **Note:** `ADMIN_EMAILS` (`harmankalra1.0.5@gmail.com`) **always bypasses** the college domain check so the owner can always sign in to review submissions.

---

## 4. Enable Cloud Firestore & Security Rules
1. Go to **Build → Firestore Database → Create database**.
2. Choose **Production mode** and select the region closest to you (e.g., `asia-south1` Mumbai).
3. Go to **Firestore Database → Rules**, paste the contents of `firestore.rules` from this repo, and click **Publish**.
4. (Optional) Deploy indexes via Firebase CLI or click the index creation link if Firestore ever prompts for a composite index:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```

---

## 5. Generate Firebase Admin Service Account Keys
Needed by Next.js API routes (`/api/auth/sync`, `/api/submissions`, `/api/admin/*`) to enforce secure server-side writes and atomic SynapStar transactions.

1. Go to **Project Settings → Service accounts**.
2. Click **Generate new private key** and download the JSON file.
   - **Never commit this JSON file to Git!**
3. Open the downloaded JSON and copy these 3 fields into `.env.local`:
   - `project_id` → `FIREBASE_ADMIN_PROJECT_ID`
   - `client_email` → `FIREBASE_ADMIN_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_ADMIN_PRIVATE_KEY` (keep the `\n` escape sequences inside double quotes, e.g. `"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`).

---

## 6. Configure Email Notifications (Optional)
Submissions **always save to Firestore and appear immediately in `/admin`** even if email env vars are left blank (a clean warning is logged server-side).

### Option A: Gmail SMTP with App Password (Free)
1. Turn on **2-Step Verification** on the sender Google account.
2. Go to [Google App Passwords](https://myaccount.google.com/apppasswords).
3. Create an App Password named `Synaptron Portal` and copy the 16-character password.
4. Add to `.env.local`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=your-sender@gmail.com
   SMTP_PASS=xxxx xxxx xxxx xxxx
   ```

### Option B: Resend (Drop-in alternative)
1. Create a free account at [resend.com](https://resend.com/) and create an API key.
2. Add to `.env.local`:
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   RESEND_FROM=Synaptron IIITR <onboarding@resend.dev>
   ```

---

## 7. Official Local Image Assets
Replace these files in `public/images/` with your official high-res club assets if needed:
- `public/images/synaptron-logo.jpg` — glowing cyan-to-magenta lotus/infinity synapse logo on dark navy background.
- `public/images/synaptron-team-poster.jpg` — official Selected Members poster (displayed inside the Avengers lightbox modal).

---

## 8. Run Locally
```bash
cp .env.example .env.local
# Fill in your values in .env.local
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## 9. Deploy to Vercel
1. Push this repository to GitHub (confirm `.env.local` and service account JSON are ignored by `.gitignore`).
2. Go to [vercel.com](https://vercel.com/) → **Add New Project** → import your repo.
3. Under **Environment Variables**, add every key from `.env.local`, and set:
   - `NEXT_PUBLIC_APP_URL=https://your-production-domain.vercel.app`
4. Click **Deploy**.
5. Copy your Vercel production hostname into **Firebase Console → Authentication → Settings → Authorized domains**.
6. Sign in with `harmankalra1.0.5@gmail.com` to confirm the **Admin** link appears in the navbar.
