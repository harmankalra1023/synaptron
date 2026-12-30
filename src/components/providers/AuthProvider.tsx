"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import {
  getAllowedCollegeDomain,
  getMissingClientFirebaseKeys,
  isAdminEmailClient,
  isClientFirebaseConfigured,
  isEmailAllowedForDomain,
} from "@/lib/env";
import { createGoogleProvider, getFirebaseClient } from "@/lib/firebase-client";
import type { UserProfile, UserRole } from "@/lib/types";

interface AuthContextValue {
  isConfigured: boolean;
  missingKeys: string[];
  loading: boolean;
  signingIn: boolean;
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  isMentor: boolean;
  isMentorOrAdmin: boolean;
  isPrimaryOwner: boolean;
  synapStars: number;
  pendingCount: number;
  authError: string | null;
  allowedDomain: string;
  clearAuthError: () => void;
  signInWithGoogle: (forceAccountSelection?: boolean) => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = isClientFirebaseConfigured();
  const missingKeys = useMemo(() => getMissingClientFirebaseKeys(), []);
  const allowedDomain = getAllowedCollegeDomain();

  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncingUidRef = useRef<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const syncWithBackend = useCallback(async (firebaseUser: User) => {
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch("/api/auth/sync", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403 && data.code === "DOMAIN_NOT_ALLOWED") {
          const services = getFirebaseClient();
          if (services) await signOut(services.auth);
          setAuthError(
            data.error ||
              "Please sign in using your official IIIT Raichur Google account."
          );
          return false;
        }
        // If Admin SDK isn't configured yet, keep client session readable & log clean hint
        if (res.status === 503) {
          console.warn(
            "[AuthProvider] /api/auth/sync returned 503 (Firebase Admin env vars may be missing):",
            data.missingKeys || data.error
          );
          return true;
        }
        console.warn("[AuthProvider] sync error:", data.error);
      } else if (data.profile) {
        setProfile(data.profile as UserProfile);
      }
      return true;
    } catch (err) {
      console.warn("[AuthProvider] Unable to reach /api/auth/sync:", err);
      return true;
    }
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const services = getFirebaseClient();
    if (!services) {
      setLoading(false);
      return;
    }

    // Handle redirect fallback result cleanly on mobile browsers
    getRedirectResult(services.auth).catch((err) => {
      if (err && err.code && err.code !== "auth/popup-closed-by-user") {
        setAuthError(
          err instanceof Error ? err.message : "Could not complete Google Sign-In."
        );
      }
    });

    let unsubProfile: (() => void) | null = null;
    let unsubPending: (() => void) | null = null;

    const cleanupListeners = () => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubPending) {
        unsubPending();
        unsubPending = null;
      }
    };

    const unsubAuth = onAuthStateChanged(services.auth, async (firebaseUser) => {
      cleanupListeners();

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setPendingCount(0);
        syncingUidRef.current = null;
        setLoading(false);
        return;
      }

      const email = (firebaseUser.email || "").trim().toLowerCase();

      // Immediate client-side domain enforcement (admin ALWAYS bypasses)
      if (!email || !isEmailAllowedForDomain(email, { isServer: false })) {
        await signOut(services.auth);
        setUser(null);
        setProfile(null);
        setPendingCount(0);
        setAuthError(
          allowedDomain
            ? `Access is restricted to @${allowedDomain} accounts. Please select your IIIT Raichur Google account.`
            : "Please sign in with a valid Google account."
        );
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      setAuthError(null);

      // Default profile while Firestore listener attaches
      const optimisticAdmin =
        isAdminEmailClient(email) && firebaseUser.emailVerified;
      setProfile((prev) =>
        prev && prev.uid === firebaseUser.uid
          ? prev
          : {
              uid: firebaseUser.uid,
              email,
              displayName:
                firebaseUser.displayName || email.split("@")[0] || "Member",
              photoURL: firebaseUser.photoURL,
              role: optimisticAdmin ? "admin" : "student",
              synapStars: 0,
            }
      );

      // Real-time user profile listener (live SynapStars updates!)
      const userDocRef = doc(services.db, "users", firebaseUser.uid);
      unsubProfile = onSnapshot(
        userDocRef,
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setProfile({
              uid: snap.id,
              email: String(d.email || email),
              displayName: String(
                d.displayName || firebaseUser.displayName || email.split("@")[0]
              ),
              photoURL: (d.photoURL as string | null) ?? firebaseUser.photoURL ?? null,
              role:
                optimisticAdmin || d.role === "admin"
                  ? "admin"
                  : d.role === "mentor"
                    ? "mentor"
                    : "student",
              isPrimaryOwner: optimisticAdmin,
              synapStars: typeof d.synapStars === "number" ? d.synapStars : 0,
            });
          }
        },
        (err) => {
          console.warn("[AuthProvider] profile snapshot warning:", err.message);
        }
      );

      // Pending count badge strictly for verified owner/admin
      if (optimisticAdmin) {
        const pendingQ = query(
          collection(services.db, "submissions"),
          where("status", "==", "pending")
        );
        unsubPending = onSnapshot(
          pendingQ,
          (snap) => setPendingCount(snap.size),
          (err) => {
            console.warn("[AuthProvider] pending badge warning:", err.message);
          }
        );
      }

      if (syncingUidRef.current !== firebaseUser.uid) {
        syncingUidRef.current = firebaseUser.uid;
        await syncWithBackend(firebaseUser);
      }

      setLoading(false);
    });

    return () => {
      cleanupListeners();
      unsubAuth();
    };
  }, [isConfigured, allowedDomain, syncWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    if (!isConfigured) return;
    const services = getFirebaseClient();
    if (!services) return;

    setSigningIn(true);
    setAuthError(null);
    const provider = createGoogleProvider();

    try {
      await signInWithPopup(services.auth, provider);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: unknown }).code)
          : "";

      if (code === "auth/popup-blocked") {
        // Clean redirect fallback for mobile / strict popup blockers
        try {
          await signInWithRedirect(services.auth, provider);
          return;
        } catch (redirErr) {
          setAuthError(
            redirErr instanceof Error
              ? redirErr.message
              : "Popup was blocked by your browser. Please allow popups and try again."
          );
        }
      } else if (code === "auth/popup-closed-by-user") {
        // User intentionally dismissed popup — no scary error
        setAuthError(null);
      } else if (code === "auth/unauthorized-domain") {
        setAuthError(
          "This domain is not authorized in Firebase Auth yet. Add it under Authentication → Settings → Authorized domains."
        );
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : "Google Sign-In failed. Please try again."
        );
      }
    } finally {
      setSigningIn(false);
    }
  }, [isConfigured]);

  const signOutUser = useCallback(async () => {
    const services = getFirebaseClient();
    if (!services) return;
    await signOut(services.auth);
    setUser(null);
    setProfile(null);
    setPendingCount(0);
    setAuthError(null);
    syncingUidRef.current = null;
  }, []);

  const getIdToken = useCallback(async () => {
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, [user]);

  const isPrimaryOwner = Boolean(
    user && isAdminEmailClient(user.email) && user.emailVerified
  );
  const role: UserRole = isPrimaryOwner
    ? "admin"
    : profile?.role === "admin"
      ? "admin"
      : profile?.role === "mentor"
        ? "mentor"
        : "student";
  const isAdmin = role === "admin";
  const isMentor = role === "mentor";
  const isMentorOrAdmin = role === "mentor" || role === "admin";

  const value: AuthContextValue = useMemo(
    () => ({
      isConfigured,
      missingKeys,
      loading,
      signingIn,
      user,
      profile,
      role,
      isAdmin,
      isMentor,
      isMentorOrAdmin,
      isPrimaryOwner,
      synapStars: profile?.synapStars ?? 0,
      pendingCount,
      authError,
      allowedDomain,
      clearAuthError,
      signInWithGoogle,
      signOutUser,
      getIdToken,
    }),
    [
      isConfigured,
      missingKeys,
      loading,
      signingIn,
      user,
      profile,
      role,
      isAdmin,
      isMentor,
      isMentorOrAdmin,
      isPrimaryOwner,
      pendingCount,
      authError,
      allowedDomain,
      clearAuthError,
      signInWithGoogle,
      signOutUser,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
