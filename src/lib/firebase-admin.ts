import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMissingAdminFirebaseKeys } from "@/lib/env";

interface FirebaseAdminServices {
  app: App;
  auth: Auth;
  db: Firestore;
}

let cachedAdmin: FirebaseAdminServices | null = null;

function formatPrivateKey(raw: string): string {
  // Handle quoted strings or literal `\n` escape sequences from .env files
  return raw.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
}

export function getFirebaseAdmin(): FirebaseAdminServices | null {
  if (cachedAdmin) return cachedAdmin;

  const missing = getMissingAdminFirebaseKeys();
  if (missing.length > 0) {
    return null;
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID!.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL!.trim();
  const privateKey = formatPrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY!.trim());

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
          projectId,
        });

  cachedAdmin = {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };

  return cachedAdmin;
}
