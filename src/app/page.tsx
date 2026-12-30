"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { StudioBackdrop } from "@/components/StudioBackdrop";
import { LogoHalo } from "@/components/LogoHalo";
import { SetupNotice } from "@/components/SetupNotice";
import { useAuth } from "@/components/providers/AuthProvider";

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#060711"
        fillOpacity="0.88"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#060711"
        fillOpacity="0.88"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#060711"
        fillOpacity="0.88"
        d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4.01-3.11z"
      />
      <path
        fill="#060711"
        fillOpacity="0.88"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function LandingPage() {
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
      <div className="min-h-screen relative bg-[#060711]">
        <StudioBackdrop />
        <div className="relative z-10">
          <SetupNotice missingKeys={missingKeys} />
        </div>
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#0B0D1F]/95 px-3 py-1.5 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setShowSetup(false)}
            className="text-xs font-medium text-[#9CA6C4] hover:text-[#F4F6FC] px-3 py-1"
          >
            Back
          </button>
          <Link href="/home" className="btn-primary text-xs py-1.5 px-4 rounded-full">
            Explore the Club ✨
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen bg-[#060711] text-[#F4F6FC] flex items-center justify-center px-4 sm:px-6 py-12 overflow-hidden">
      <StudioBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6 space-y-6 order-2 lg:order-1 text-center lg:text-left"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#E8ECFA] shadow-[0_0_24px_rgba(0,242,254,0.1)]">
            👋 Hey, welcome to IIIT Raichur&apos;s builder club
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
            <span className="studio-gradient-text">Synaptron</span>
            <span className="block text-2xl sm:text-3xl lg:text-[2.1rem] font-semibold text-[#F4F6FC] mt-2">
              Where curious students build cool stuff together.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#B8C0DC] leading-relaxed max-w-xl mx-auto lg:mx-0">
            Got a half-baked bot idea, a paper you want to geek out on, or just
            wanna learn by breaking things? Pull up a chair—no prior experience
            needed.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
            {isConfigured ? (
              <>
                <button
                  type="button"
                  onClick={() => signInWithGoogle(true)}
                  disabled={signingIn || loading}
                  className="btn-primary py-3"
                >
                  {signingIn || loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#060711]" />
                  ) : (
                    <GoogleIcon />
                  )}
                  {signingIn ? "Opening Sign-In..." : "Sign in with College Email"}
                </button>
                <Link href="/home" className="btn-secondary py-3">
                  Explore the Club ✨
                </Link>
              </>
            ) : (
              <>
                <Link href="/home" className="btn-primary py-3">
                  Explore the Club ✨
                </Link>
                <Link href="/skunkworks" className="btn-secondary py-3">
                  Pitch an Idea 💡
                </Link>
              </>
            )}
          </div>

          {allowedDomain && isConfigured && (
            <p className="text-xs text-[#7B84A3]">
              Use your @{allowedDomain} Google account
            </p>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border-l-2 border-rose-400 bg-rose-500/[0.08] px-4 py-3 text-left text-xs text-rose-200 max-w-md mx-auto lg:mx-0 space-y-1.5"
            >
              <p>{authError}</p>
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  signInWithGoogle(true);
                }}
                className="font-semibold text-[#00F2FE] hover:underline"
              >
                Try another Google account
              </button>
            </div>
          )}

          {!isConfigured && (
            <button
              type="button"
              onClick={() => setShowSetup(true)}
              className="text-xs text-[#7B84A3] hover:text-[#00F2FE] transition"
            >
              Connect Firebase to enable sign-in →
            </button>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.08 }}
          className="lg:col-span-6 flex items-center justify-center order-1 lg:order-2"
        >
          <LogoHalo />
        </motion.div>
      </div>
    </main>
  );
}
