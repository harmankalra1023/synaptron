# AGENTS.md — Synaptron (IIIT Raichur)

## Project Identity
- Name: **Synaptron** — Technical Club of **IIIT Raichur**
- Domains: Robotics · Research · Innovation · Impact
- Taglines: "Together, Let's Build Bigger!" | "Think • Build • Innovate"
- Admin / Owner Email: `harmankalra1.0.5@gmail.com`

## Core Architecture Rules
1. **Never fake authentication or database writes.** Use real Firebase Authentication (Google Sign-In with `prompt: "select_account"`) and Cloud Firestore for persistence and live real-time updates.
2. **Never let clients modify `synapStars` or `role`.** Only the verified owner account (`harmankalra1.0.5@gmail.com`, `email_verified: true`) may review submissions, change submission status, award SynapStars, or manage Arena/Beacon events. Enforce this in both Firestore Security Rules (`firestore.rules`) AND server-side API route verification using Firebase Admin SDK.
3. **Always bypass the college email domain check for `ADMIN_EMAILS`** (which includes `harmankalra1.0.5@gmail.com`), so the owner can always sign in to review submissions even when `ALLOWED_COLLEGE_DOMAIN` is restricted to the college domain.
4. **Atomic SynapStar awards:** Use a Firestore transaction when approving/awarding a submission so stars cannot be double-credited on duplicate clicks, and record every award in `starTransactions`.
5. **No fabricated content:** Do NOT invent fake upcoming hackathons, fake club events, fake testimonials, or fake member roles/bios. Beacon and Arena (College Hackathons) MUST initially show clean empty states ("No upcoming events right now").
6. **Exact member roster:** Preserve all 23 names and badges from the official poster verbatim. Never rename, omit, or add placeholder members.
7. **Design discipline:** Minimalist, clean, dark deep-space navy (`#040316`–`#070522`) with restrained cyan (`#00D9FF`) and violet-magenta (`#B12BFF`) accents matching the official logo. Cool and modern, **not** cluttered or overly flashy—appropriate for an official engineering college club website.
8. **Safe external embeds:** Only embed Tinkercad iframes after validating the URL hostname is `tinkercad.com` or `www.tinkercad.com`, and always include a fallback "Open on Tinkercad" button.
9. **Secrets & config hygiene:** Never hardcode API keys, service account JSON, or SMTP passwords. Put placeholders in `.env.example`, read them from `process.env`, and render a clear setup checklist screen if environment variables are missing instead of crashing.
