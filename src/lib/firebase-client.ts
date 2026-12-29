import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getClientFirebaseConfig, isClientFirebaseConfigured } from "@/lib/env";

interface FirebaseClientServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let cachedServices: FirebaseClientServices | null = null;

export function getFirebaseClient(): FirebaseClientServices | null {
  if (typeof window === "undefined") return null;
  if (!isClientFirebaseConfigured()) return null;
  if (cachedServices) return cachedServices;

  const config = getClientFirebaseConfig();
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);

  cachedServices = { app, auth, db };
  return cachedServices;
}

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}
