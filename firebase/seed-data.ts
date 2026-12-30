/**
 * Idempotent Firebase Seed Script for Synaptron (IIIT Raichur)
 *
 * Seeds ONLY authentic, verified starter data:
 *  - Official 23 Avengers members (11 Core Team + 12 BUILDBOX Team) into `team/{id}` AND `roster/main`
 *  - Plain-English beginner FAQs into `faqs/{id}`
 *  - Official HackathonFinder link into `arena_links/{id}`
 *  - Does NOT fabricate fake events, fake hackathons, fake testimonials, or fake bios.
 *
 * Usage:
 *   Ensure FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY
 *   are set in your shell or .env.local, then run:
 *     npx tsx firebase/seed-data.ts
 */

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim()
  ?.replace(/^"|"$/g, "")
  .replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    "Missing FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, or FIREBASE_ADMIN_PRIVATE_KEY.\n" +
      "Copy .env.example to .env.local, fill in your Firebase Admin service account values, and re-run."
  );
  process.exit(1);
}

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      });

const db = getFirestore(app);

const CORE_TEAM = [
  { name: "Dinnepati Dwarkamai Reddy", badges: ["Founding Team Member", "Coordinator"] },
  { name: "Vishnu Preethi Devireddy", badges: ["Founding Team Member"] },
  { name: "Yogashree", badges: ["Founding Team Member"] },
  { name: "Vandita Singh" },
  { name: "Kaustav Polley" },
  { name: "Muttineni Sai Tejas" },
  { name: "Harman Kalra" },
  { name: "Kota Mani Kowshik" },
  { name: "Samriddhi Purwar" },
  { name: "Pasupuleti Ram Nageswamy" },
  { name: "Divyanshu Sidhwani" },
];

const BUILDBOX_TEAM = [
  { name: "Teja Abhiram Rongala" },
  { name: "Navya Vegireddy" },
  { name: "Abhiram Reddy" },
  { name: "Yogesh" },
  { name: "Gnani" },
  { name: "Sneha Latha Reddy" },
  { name: "Dharahasini" },
  { name: "Gaurav Vinod Wankhade" },
  { name: "Prakriti Pandey" },
  { name: "Dillikar Neha" },
  { name: "Varsha Yadav" },
  { name: "Sharath", badges: ["PR Team"] },
];

const STARTER_FAQS = [
  {
    id: "faq-about",
    category: "Basics",
    question: "What is Synaptron?",
    answer:
      "Synaptron is the robotics, research, and innovation club at IIIT Raichur. Think of it as a friendly workshop where students pitch ideas, build real hardware, write short research papers, and team up for hackathons—no prior experience needed.",
    keywords: ["what", "synaptron", "club", "about", "iiit", "raichur"],
  },
  {
    id: "faq-beginner",
    category: "Getting Started",
    question: "I'm a beginner—where do I start?",
    answer:
      "Welcome! You do not need to be an expert to join. Sign in with your college Google email, check Beacon for upcoming workshops, browse Uncharted/Skunkworks for ideas, and submit even a rough idea to get Mentor feedback.",
    keywords: ["beginner", "new", "start", "first", "year", "join", "experience", "help"],
  },
  {
    id: "faq-signin",
    category: "Account",
    question: "How do I join or sign in?",
    answer:
      "Click 'Sign in with College Email' and pick your IIIT Raichur Google account. Your profile and SynapStars balance are created automatically.",
    keywords: ["sign", "in", "login", "join", "register", "email", "google", "account", "college"],
  },
  {
    id: "faq-submit",
    category: "Submissions",
    question: "How do I submit an idea?",
    answer:
      "For research notes or papers, open Uncharted. For robotics, sensors, or hardware prototypes, open Skunkworks (you can include an optional public Tinkercad link). Mentors review and comment, and Admins award SynapStars.",
    keywords: ["submit", "idea", "paper", "research", "robotics", "project", "uncharted", "skunkworks"],
  },
  {
    id: "faq-stars",
    category: "SynapStars",
    question: "What are SynapStars?",
    answer:
      "SynapStars are contribution points earned when Admins approve your Uncharted research, Skunkworks ideas, or Mentor nominations. Thresholds: Explorer (0), Builder (25), Innovator (75), and Luminary (150).",
    keywords: ["synapstars", "stars", "points", "xp", "earn", "level", "explorer", "builder", "innovator", "luminary"],
  },
  {
    id: "faq-beacon",
    category: "Events",
    question: "How do Beacon events work?",
    answer:
      "Beacon is the club's noticeboard for upcoming workshops, build nights, talks, and deadlines. Mentors also add helpful resource links there.",
    keywords: ["beacon", "event", "events", "workshop", "session", "deadline", "upcoming"],
  },
  {
    id: "faq-arena",
    category: "Competitions",
    question: "What is Arena and HackathonFinder?",
    answer:
      "Arena lists college hackathons once announced, plus a direct link to HackathonFinder (hackathonfinder.in) for live national hackathons across India.",
    keywords: ["arena", "hackathon", "hackathons", "hackathonfinder", "competition", "contest"],
  },
  {
    id: "faq-tinkercad",
    category: "Skunkworks",
    question: "How do I add a Tinkercad link?",
    answer:
      "In Skunkworks, paste a public link from tinkercad.com (for example https://www.tinkercad.com/things/...). Only verified tinkercad.com links are embedded safely.",
    keywords: ["tinkercad", "cad", "circuit", "3d", "embed", "link", "hardware"],
  },
  {
    id: "faq-roles",
    category: "Team & Roles",
    question: "What is the difference between Student, Mentor, and Admin?",
    answer:
      "Students browse, submit ideas, ask doubts, and earn SynapStars. Mentors also review/comment on submissions, answer doubts, publish FAQs, add Beacon resources, and nominate students for stars. Admins/Owner grant final SynapStars, manage events/Arena links/team roster, and assign roles.",
    keywords: ["role", "roles", "mentor", "admin", "student", "owner", "permissions"],
  },
  {
    id: "faq-team",
    category: "Team & Roles",
    question: "Who is on the Synaptron team?",
    answer:
      "Visit the Avengers page to meet all 23 official selected members: 11 Core Team and 12 BUILDBOX Team.",
    keywords: ["avengers", "team", "members", "core", "buildbox", "coordinator", "roster"],
  },
];

const ARENA_LINKS = [
  {
    id: "link-hackathonfinder",
    title: "HackathonFinder",
    description:
      "Browse live national-level hackathons across India outside campus.",
    url: "https://hackathonfinder.in",
    category: "hackathon",
    pinned: true,
  },
];

async function run() {
  console.log(`Seeding Synaptron Firestore project: ${projectId}`);
  const batch = db.batch();

  // 1. Seed `team/{id}` (23 members) + legacy `roster/main`
  CORE_TEAM.forEach((member, idx) => {
    const ref = db.collection("team").doc(`core-${String(idx + 1).padStart(2, "0")}`);
    batch.set(
      ref,
      {
        order: idx + 1,
        name: member.name,
        group: "core",
        badges: member.badges || [],
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });

  BUILDBOX_TEAM.forEach((member, idx) => {
    const ref = db.collection("team").doc(`buildbox-${String(idx + 1).padStart(2, "0")}`);
    batch.set(
      ref,
      {
        order: idx + 1,
        name: member.name,
        group: "buildbox",
        badges: member.badges || [],
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });

  batch.set(
    db.collection("roster").doc("main"),
    {
      coreTeam: CORE_TEAM,
      buildboxTeam: BUILDBOX_TEAM,
      updatedBy: "seed-script",
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  // 2. Seed starter FAQs (only create/merge without overwriting custom edits)
  for (const faq of STARTER_FAQS) {
    const ref = db.collection("faqs").doc(faq.id);
    const existing = await ref.get();
    if (!existing.exists) {
      batch.set(ref, {
        question: faq.question,
        answer: faq.answer,
        keywords: faq.keywords,
        category: faq.category,
        published: true,
        createdBy: "seed-script",
        updatedBy: "seed-script",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  // 3. Seed official Arena / HackathonFinder link
  for (const link of ARENA_LINKS) {
    const ref = db.collection("arena_links").doc(link.id);
    const existing = await ref.get();
    if (!existing.exists) {
      batch.set(ref, {
        title: link.title,
        description: link.description,
        url: link.url,
        category: link.category,
        pinned: link.pinned,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  await batch.commit();
  console.log("Done! Seeded 23 team members, starter FAQs, and HackathonFinder link.");
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
