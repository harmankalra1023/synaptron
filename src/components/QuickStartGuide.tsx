"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

const STEPS = [
  { num: "1", label: "Explore sections", detail: "See what each corner of the club is for.", href: "/home#sections" },
  { num: "2", label: "Check Beacon events", detail: "Find the next workshop or meetup.", href: "/beacon" },
  { num: "3", label: "Submit an idea", detail: "Share a paper or robotics build.", href: "/skunkworks" },
  { num: "4", label: "Earn SynapStars", detail: "Get points when Admins approve your work.", href: "/home#synapstars" },
];

export function QuickStartGuide() {
  const { user } = useAuth();
  const storageKey = `synaptron_quickstart_dismissed_${user?.uid || "guest"}`;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(storageKey) !== "1") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [storageKey]);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // ignore
    }
  };

  if (!visible) return null;

  return (
    <section aria-label="Start here quick guide" className="surface-card rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[#F3F4F6]">Start Here</h2>
          <p className="text-xs sm:text-sm text-[#A1A7B8]">
            New to Synaptron? Here is the quickest way to get involved.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-md p-1.5 text-[#788096] hover:text-[#F3F4F6] hover:bg-white/[0.06] transition shrink-0"
          aria-label="Dismiss quick-start guide"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step) => (
          <Link
            key={step.num}
            href={step.href}
            className="group rounded-lg border border-white/[0.07] bg-[#0B0D12]/60 p-3.5 hover:border-sky-400/40 hover:bg-[#171B26] transition flex flex-col justify-between gap-2"
          >
            <div className="space-y-1">
              <span className="text-xs font-semibold text-sky-400">Step {step.num}</span>
              <p className="text-sm font-medium text-[#F3F4F6]">{step.label}</p>
              <p className="text-xs text-[#A1A7B8] leading-relaxed">{step.detail}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-[#788096] group-hover:text-sky-400 transition">
              Go <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
