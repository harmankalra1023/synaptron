"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { SynapseBackground } from "@/components/SynapseBackground";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const { isConfigured, loading, user } = useAuth();

  useEffect(() => {
    if (isConfigured && !loading && !user) {
      router.replace("/");
    }
  }, [isConfigured, loading, user, router]);

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex flex-col relative overflow-x-clip">
        <SynapseBackground intensity="normal" />
        <Navbar />
        <div className="relative z-20 border-b border-white/[0.06] bg-navy-950/55 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span>
              You&apos;re browsing in preview mode. Connect Firebase to turn on
              sign-in, submissions, and live SynapStars.
            </span>
            <Link
              href="/?setup=1"
              className="text-cyan-synapse font-medium hover:underline shrink-0"
            >
              How to connect
            </Link>
          </div>
        </div>
        <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {children}
        </main>
        <footer className="relative z-10 border-t border-white/[0.07] bg-navy-950/55 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7E8AA8]">
            <p>Synaptron · IIIT Raichur</p>
            <p>Together, let&apos;s build bigger.</p>
          </div>
        </footer>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-navy-950 gap-3">
        <SynapseBackground intensity="subtle" />
        <Loader2 className="h-5 w-5 animate-spin text-cyan-synapse relative z-10" />
        <p className="text-sm text-ink-secondary relative z-10">
          Opening Synaptron…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip">
      <SynapseBackground intensity="normal" />
      <Navbar />
      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {children}
      </main>
      <footer className="relative z-10 border-t border-white/[0.07] bg-navy-950/55 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7E8AA8]">
          <p>Synaptron · IIIT Raichur</p>
          <p>Together, let&apos;s build bigger.</p>
        </div>
      </footer>
    </div>
  );
}
