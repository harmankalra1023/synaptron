"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BUILDBOX_TEAM, CORE_TEAM } from "@/lib/team";
import type { TeamMember } from "@/lib/types";
import { cn } from "@/lib/utils";

function RosterSection({
  title,
  members,
  accent,
}: {
  title: string;
  members: TeamMember[];
  accent: "cyan" | "violet";
}) {
  const isCyan = accent === "cyan";

  return (
    <section className="space-y-4">
      <div className="flex items-baseline gap-3 border-b border-white/[0.08] pb-3">
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink-primary">
          {title}
        </h2>
        <span className="text-sm text-[#8C96B8] tabular-nums">
          {members.length}
        </span>
      </div>

      <ol className="divide-y divide-white/[0.06]">
        {members.map((member, idx) => (
          <li
            key={member.name}
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 px-2 py-3.5 rounded-lg hover:bg-white/[0.03] transition-colors"
          >
            <div className="flex items-baseline gap-4 min-w-0">
              <span
                className={cn(
                  "text-xs tabular-nums text-[#6B7499] w-6 shrink-0 transition-colors",
                  isCyan
                    ? "group-hover:text-cyan-synapse"
                    : "group-hover:text-[#E040FB]"
                )}
              >
                {idx + 1}
              </span>
              <span className="font-display text-[15px] sm:text-base font-medium text-ink-primary">
                {member.name}
              </span>
            </div>

            {member.badges && member.badges.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-10 sm:pl-0">
                {member.badges.map((badge) => (
                  <span
                    key={badge}
                    className={cn(
                      "text-xs font-medium",
                      isCyan ? "text-cyan-synapse" : "text-[#E040FB]"
                    )}
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function AvengersPage() {
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterError, setPosterError] = useState(false);

  useEffect(() => {
    if (!posterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [posterOpen]);

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-12 max-w-4xl mx-auto"
      >
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
              Avengers
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary">
              The people behind Synaptron.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPosterError(false);
              setPosterOpen(true);
            }}
            className="btn-ghost shrink-0 text-xs sm:text-sm"
          >
            View team poster
          </button>
        </header>

        <RosterSection title="Core Team" members={CORE_TEAM} accent="cyan" />
        <RosterSection
          title="BUILDBOX Team"
          members={BUILDBOX_TEAM}
          accent="violet"
        />

        {posterOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Synaptron Selected Members Poster"
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/90 p-4 backdrop-blur-md"
            onClick={() => setPosterOpen(false)}
          >
            <div
              className="relative max-w-3xl w-full max-h-[90vh] overflow-auto rounded-2xl border border-white/[0.12] bg-[#07061e] p-4 sm:p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.08]">
                <span className="text-sm font-medium text-ink-primary">
                  Selected members poster
                </span>
                <button
                  type="button"
                  onClick={() => setPosterOpen(false)}
                  className="rounded-lg border border-white/[0.12] p-1 text-ink-secondary hover:text-ink-primary transition"
                  aria-label="Close poster modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {posterError ? (
                <div className="py-12 px-6 text-center space-y-2">
                  <p className="text-sm font-medium text-ink-primary">
                    Poster file not added yet
                  </p>
                  <p className="text-xs text-ink-secondary max-w-sm mx-auto">
                    Drop your poster image at{" "}
                    <code className="text-cyan-synapse">
                      public/images/synaptron-team-poster.jpg
                    </code>{" "}
                    to show it here.
                  </p>
                </div>
              ) : (
                <img
                  src="/images/synaptron-team-poster.jpg"
                  alt="Synaptron IIIT Raichur Official Selected Members Poster"
                  onError={() => setPosterError(true)}
                  className="w-full h-auto rounded-xl object-contain"
                />
              )}
            </div>
          </div>
        )}
      </motion.div>
    </AppShell>
  );
}
