import type { FaqDoc } from "@/lib/types";

export const STARTER_QUESTIONS = [
  "How do I submit an idea?",
  "What are SynapStars?",
  "I'm a beginner—where do I start?",
  "How do Beacon events work?",
] as const;

export const DEFAULT_FAQS: FaqDoc[] = [
  {
    id: "default-about",
    category: "Basics",
    question: "What is Synaptron?",
    answer:
      "Synaptron is the robotics, research, and innovation club at IIIT Raichur. Think of it as a friendly workshop where students pitch ideas, build real hardware, write short research papers, and team up for hackathons—no prior experience needed.",
    keywords: ["what", "synaptron", "club", "about", "iiit", "raichur"],
  },
  {
    id: "default-beginner",
    category: "Getting Started",
    question: "I'm a beginner—where do I start?",
    answer:
      "Welcome! You do not need to be an expert to join. Here is the easiest path:\n1. Sign in with your college Google email.\n2. Open Beacon to see the next hands-on workshop or meetup.\n3. Read a few topics in Uncharted or Skunkworks to see what people build.\n4. When you have even a rough idea—like an automatic plant waterer or a short study note—submit it! Mentors will give you friendly feedback.",
    keywords: ["beginner", "new", "start", "first", "year", "join", "noob", "experience", "help"],
  },
  {
    id: "default-signin",
    category: "Account",
    question: "How do I join or sign in?",
    answer:
      "Click 'Sign in with College Email' on the home or login page and pick your IIIT Raichur Google account. There is no long registration form—once you sign in, your personal dashboard and SynapStars balance are created automatically.",
    keywords: ["sign", "in", "login", "join", "register", "email", "google", "account", "college"],
  },
  {
    id: "default-submit",
    category: "Submissions",
    question: "How do I submit an idea?",
    answer:
      "It depends on what you want to share:\n• For a research paper, study, or tech note → open Uncharted and fill in the short form (title, author, date, status, summary, and link).\n• For a robot, sensor, drone, or hardware build → open Skunkworks and describe the problem, how it works, rough parts, and an optional Tinkercad link.\nOnce you send it, a Mentor can leave helpful comments and an Admin reviews it and awards SynapStars.",
    keywords: ["submit", "idea", "paper", "research", "robotics", "project", "upload", "send", "uncharted", "skunkworks"],
  },
  {
    id: "default-stars",
    category: "SynapStars",
    question: "What are SynapStars?",
    answer:
      "SynapStars are simple contribution points—kind of like XP in a game. You earn them when Admins approve your Research, Robotics Lab ideas, or club contributions nominated by Mentors. As your stars grow, you move from Explorer (0) to Builder (25), Innovator (75), and Luminary (150).\n\nPerks: You can redeem SynapStars for official IIIT Raichur hoodies, IIIT Raichur water bottles, and other exclusive club goodies!",
    keywords: ["synapstars", "stars", "points", "xp", "earn", "reward", "perks", "hoodie", "bottle", "water", "goodies", "merch", "redeem", "level", "builder", "innovator", "luminary", "explorer"],
  },
  {
    id: "default-beacon",
    category: "Events",
    question: "How do Beacon events work?",
    answer:
      "Beacon is the club's noticeboard for upcoming workshops, build sessions, and deadlines. Whenever a new event is announced, it shows up on the Beacon page with the date, place, and any resource links added by Mentors.",
    keywords: ["beacon", "event", "events", "workshop", "session", "deadline", "upcoming", "when", "schedule"],
  },
  {
    id: "default-arena",
    category: "Competitions",
    question: "What is Arena and HackathonFinder?",
    answer:
      "Arena lists coding and robotics competitions. College hackathons hosted at IIIT Raichur appear at the top once announced, and below that you get a quick link to HackathonFinder (hackathonfinder.in) to explore national hackathons across India.",
    keywords: ["arena", "hackathon", "hackathons", "hackathonfinder", "competition", "contest", "coding"],
  },
  {
    id: "default-tinkercad",
    category: "Skunkworks",
    question: "How do I add a Tinkercad link?",
    answer:
      "In Skunkworks, there is an optional Tinkercad field. Open your public circuit or 3D design on tinkercad.com, copy the link (usually https://www.tinkercad.com/things/...), and paste it in. We safely show an interactive preview and a direct link button.",
    keywords: ["tinkercad", "cad", "circuit", "3d", "embed", "link", "hardware", "simulation"],
  },
  {
    id: "default-roles",
    category: "Team & Roles",
    question: "What is the difference between Student, Mentor, and Admin?",
    answer:
      "• Student: Explore everything, submit to Uncharted/Skunkworks, ask the chatbot or a Mentor doubts, and earn SynapStars.\n• Mentor: Everything a Student can do, plus comment on/flag submissions, answer student doubts, publish helpful FAQs, add notes to Beacon events, and nominate students for SynapStars.\n• Admin (Owner): Approves final SynapStars, edits Beacon/Arena events, updates the Avengers team roster, manages roles, and moderates content.",
    keywords: ["role", "roles", "mentor", "admin", "student", "owner", "difference", "who", "permissions"],
  },
  {
    id: "default-team",
    category: "Team & Roles",
    question: "Who is on the Synaptron team?",
    answer:
      "Open the Avengers page to see all 23 official selected members: 11 in the Core Team and 12 in the BUILDBOX Team. You can also search for any member by name using Ctrl+K.",
    keywords: ["avengers", "team", "members", "core", "buildbox", "coordinator", "roster", "who"],
  },
];

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "do", "does", "did", "can",
  "could", "to", "for", "of", "in", "on", "at", "by", "with", "i", "my", "me",
  "we", "our", "you", "your", "it", "this", "that", "and", "or", "if", "be",
  "am", "hi", "hey", "hello", "please", "tell", "about", "im",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function findBestFaqMatches(
  query: string,
  faqs: FaqDoc[],
  limit = 3
): Array<{ faq: FaqDoc; score: number }> {
  const qLower = query.trim().toLowerCase();
  if (!qLower) return [];

  const qTokens = tokenize(qLower);

  const scored = faqs.map((faq) => {
    const questionLower = faq.question.toLowerCase();
    const answerLower = faq.answer.toLowerCase();
    const kwLower = (faq.keywords || []).map((k) => k.toLowerCase());

    let score = 0;

    if (questionLower === qLower) score += 20;
    else if (questionLower.includes(qLower)) score += 10;

    for (const token of qTokens) {
      if (kwLower.includes(token)) score += 4;
      if (questionLower.includes(token)) score += 3;
      if (answerLower.includes(token)) score += 1;
    }

    return { faq, score };
  });

  return scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
