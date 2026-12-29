"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { SynaptronLogo } from "@/components/SynaptronLogo";
import { SynapseBackground } from "@/components/SynapseBackground";
import { SetupNotice } from "@/components/SetupNotice";

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#040316"
        fillOpacity="0.88"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#040316"
        fillOpacity="0.88"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#040316"
        fillOpacity="0.88"
        d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4.01-3.11z"
      />
      <path
        fill="#040316"
        fillOpacity="0.88"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const {
    isConfigured,
    missingKeys,
    loading,
    signingIn,
    user,
    authError,
    allowedDomain,
    signInWithGoogle,
    clearAuthError,
  } = useAuth();

  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("setup") === "1") setShowSetup(true);
    }
  }, []);

  useEffect(() => {
    if (isConfigured && !loading && user) {
      router.replace("/home");
    }
  }, [isConfigured, loading, user, router]);

  if (!isConfigured && showSetup) {
    return (
      <div className="relative min-h-screen">
        <SynapseBackground intensity="subtle" />
        <SetupNotice missingKeys={missingKeys} />
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#07061e]/90 px-3 py-1.5 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setShowSetup(false)}
            className="text-xs font-medium text-ink-secondary hover:text-ink-primary px-2.5 py-1"
          >
            Back
          </button>
          <Link href="/home" className="btn-synapse text-xs py-1.5 px-4 rounded-full">
            Explore Synaptron
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen flex items-center justify-center px-4 py-12 overflow-hidden bg-navy-950">
      <SynapseBackground intensity="normal" />

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md flex flex-col items-center text-center"
      >
        <SynaptronLogo size="hero" className="mb-1" />

        <p className="font-display text-sm font-medium tracking-wide text-ink-secondary mt-1">
          Synaptron · IIIT Raichur
        </p>
        <p className="text-sm sm:text-base text-ink-primary/90 mt-2 mb-8">
          Build robots. Write research. Win hackathons.
        </p>

        <div className="w-full max-w-xs space-y-4">
          {isConfigured ? (
            <>
              <button
                type="button"
                onClick={() => signInWithGoogle(true)}
                disabled={signingIn || loading}
                className="btn-synapse w-full py-3.5 text-sm sm:text-[15px]"
              >
                {signingIn || loading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#040316]" />
                ) : (
                  <GoogleIcon />
                )}
                {signingIn
                  ? "Opening Google Sign-In…"
                  : loading
                    ? "Checking session…"
                    : "Sign in with College Email"}
              </button>

              {allowedDomain && (
                <p className="text-xs text-[#9AA4C7]">
                  Use your @{allowedDomain} Google account
                </p>
              )}

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border-l-2 border-rose-400 bg-rose-500/[0.08] px-3.5 py-2.5 text-left text-xs text-rose-200 space-y-1.5"
                >
                  <p>{authError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthError();
                      signInWithGoogle(true);
                    }}
                    className="font-medium text-cyan-synapse hover:underline"
                  >
                    Try another Google account
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <Link href="/home" className="btn-synapse w-full py-3.5 text-sm sm:text-[15px]">
                Explore Synaptron
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowSetup(true)}
                className="text-xs text-[#9AA4C7] hover:text-cyan-synapse transition"
              >
                Connect Firebase to turn on sign-in
              </button>
            </>
          )}
        </div>
      </motion.section>
    </main>
  );
}
