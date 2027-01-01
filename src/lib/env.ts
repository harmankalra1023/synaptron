export const OWNER_EMAIL = (
  process.env.NEXT_PUBLIC_OWNER_EMAIL || "harmankalra1.0.5@gmail.com"
)
  .trim()
  .toLowerCase();

export const DEFAULT_ADMIN_EMAILS = ["mc26b1009@iiitr.ac.in"] as const;

export const REQUIRED_CLIENT_FIREBASE_KEYS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

export const REQUIRED_ADMIN_FIREBASE_KEYS = [
  "FIREBASE_ADMIN_PROJECT_ID",
  "FIREBASE_ADMIN_CLIENT_EMAIL",
  "FIREBASE_ADMIN_PRIVATE_KEY",
] as const;

export function getClientFirebaseConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || "",
  };
}

export function getMissingClientFirebaseKeys(): string[] {
  const cfg = getClientFirebaseConfig();
  const entries: Array<[string, string]> = [
    ["NEXT_PUBLIC_FIREBASE_API_KEY", cfg.apiKey],
    ["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", cfg.authDomain],
    ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", cfg.projectId],
    ["NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", cfg.storageBucket],
    ["NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", cfg.messagingSenderId],
    ["NEXT_PUBLIC_FIREBASE_APP_ID", cfg.appId],
  ];
  return entries.filter(([, value]) => !value).map(([key]) => key);
}

export function isClientFirebaseConfigured(): boolean {
  return getMissingClientFirebaseKeys().length === 0;
}

export function getMissingAdminFirebaseKeys(): string[] {
  const missing: string[] = [];
  if (!process.env.FIREBASE_ADMIN_PROJECT_ID?.trim()) {
    missing.push("FIREBASE_ADMIN_PROJECT_ID");
  }
  if (!process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim()) {
    missing.push("FIREBASE_ADMIN_CLIENT_EMAIL");
  }
  if (!process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim()) {
    missing.push("FIREBASE_ADMIN_PRIVATE_KEY");
  }
  return missing;
}

export function getAllowedCollegeDomain(): string {
  return (process.env.NEXT_PUBLIC_ALLOWED_COLLEGE_DOMAIN || "iiitr.ac.in")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
}

export function getAdminEmailsServer(): string[] {
  const raw =
    process.env.ADMIN_EMAILS ||
    process.env.OWNER_EMAIL ||
    process.env.NEXT_PUBLIC_OWNER_EMAIL ||
    "harmankalra1.0.5@gmail.com";
  const parsed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (process.env.OWNER_EMAIL?.trim()) {
    parsed.push(process.env.OWNER_EMAIL.trim().toLowerCase());
  }
  for (const e of DEFAULT_ADMIN_EMAILS) {
    parsed.push(e);
  }
  if (!parsed.includes(OWNER_EMAIL)) {
    parsed.push(OWNER_EMAIL);
  }
  return Array.from(new Set(parsed));
}

export function isPrimaryOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

export function isAdminEmailClient(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

export function isAdminEmailServer(email?: string | null): boolean {
  if (!email) return false;
  return getAdminEmailsServer().includes(email.trim().toLowerCase());
}

export function isEmailAllowedForDomain(
  email: string,
  opts?: { isServer?: boolean }
): boolean {
  const normalized = email.trim().toLowerCase();
  // Always bypass college domain check for ADMIN_EMAILS / owner
  const adminCheck = opts?.isServer
    ? isAdminEmailServer(normalized)
    : isAdminEmailClient(normalized);
  if (adminCheck) return true;

  const domain = getAllowedCollegeDomain();
  if (!domain) return true; // Unlocked during dev testing
  return normalized.endsWith(`@${domain}`);
}

export function getAppUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const isProd =
    process.env.NODE_ENV === "production" ||
    (typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1");
  if (configured && !(isProd && configured.includes("localhost"))) {
    return configured;
  }
  return isProd
    ? "https://synaptron-student.vercel.app"
    : "http://localhost:3000";
}

export function getAdminSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_ADMIN_SITE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const isProd =
    process.env.NODE_ENV === "production" ||
    (typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1");
  if (configured && !(isProd && configured.includes("localhost"))) {
    return configured;
  }
  return isProd
    ? "https://synaptron-admin.vercel.app"
    : "http://localhost:3001";
}
