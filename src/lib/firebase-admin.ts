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
  // Handle quoted strings, CRLF, real newlines, and literal `\n` escape sequences
  return raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n");
}

export function getFirebaseAdmin(): FirebaseAdminServices | null {
  if (cachedAdmin) return cachedAdmin;

  const missing = getMissingAdminFirebaseKeys();
  if (missing.length > 0) {
    console.error(
      `[firebase-admin] Missing required env variable(s): ${missing.join(", ")}`
    );
    return null;
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID!.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL!.trim();
  const privateKey = formatPrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY!);

  if (
    !privateKey.includes("BEGIN PRIVATE KEY") ||
    !privateKey.includes("END PRIVATE KEY")
  ) {
    console.error(
      "[firebase-admin] FIREBASE_ADMIN_PRIVATE_KEY looks malformed (expected PEM block with BEGIN/END PRIVATE KEY)."
    );
    return null;
  }

  try {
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
  } catch (err) {
    console.error(
      "[firebase-admin] Initialization failed. Check FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY formatting:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return null;
  }
}
