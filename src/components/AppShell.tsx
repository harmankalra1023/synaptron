"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { StudioBackdrop } from "@/components/StudioBackdrop";
import { Navbar } from "@/components/Navbar";
import { AskSynaptronChat } from "@/components/AskSynaptronChat";
import { useAuth } from "@/components/providers/AuthProvider";

interface AppShellProps {
  children: React.ReactNode;
  allowPublic?: boolean;
}

export function AppShell({ children, allowPublic = true }: AppShellProps) {
  const router = useRouter();
  const { isConfigured, loading, user } = useAuth();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  useEffect(() => {
    if (!allowPublic && isConfigured && !loading && !user) {
      router.replace("/");
    }
  }, [allowPublic, isConfigured, loading, user, router]);

  if (!allowPublic && isConfigured && (loading || !user)) {
    return (
      <div className="min-h-screen flex flex-col relative bg-[#060711]">
        <StudioBackdrop />
        <Navbar />
        <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="space-y-4 max-w-lg animate-pulse">
            <div className="h-7 w-48 rounded-lg bg-white/[0.06]" />
            <div className="h-4 w-full rounded-lg bg-white/[0.04]" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative bg-[#060711] text-[#F4F6FC] overflow-x-clip">
      <StudioBackdrop />
      <Navbar />

      {!isConfigured && !bannerDismissed && (
        <div className="relative z-20 border-b border-white/[0.07] bg-white/[0.025] backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs text-[#B8C0DC]">
            <span>
              👀 You&apos;re browsing the live preview — sign-in and saving turn on once connected.{" "}
              <Link href="/?setup=1" className="text-[#00F2FE] font-medium hover:underline">
                Setup guide
              </Link>
            </span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="rounded-md p-1 text-[#7B84A3] hover:text-[#F4F6FC] shrink-0"
              aria-label="Dismiss preview banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 pb-28">
        {children}
      </main>

      <footer className="relative z-10 border-t border-white/[0.08] bg-[#060711]/70 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7B84A3]">
          <p>Made with late nights &amp; curiosity · Synaptron, IIIT Raichur</p>
          <p>🤖 Robotics · 🔬 Research · ⚡ Innovation</p>
        </div>
      </footer>

      <AskSynaptronChat />
    </div>
  );
}
