"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { StudioCard } from "@/components/StudioCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { BUILDBOX_TEAM, CORE_TEAM } from "@/lib/team";
import type { TeamMember } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #00F2FE, #7C3AED)",
  "linear-gradient(135deg, #7C3AED, #E81CFF)",
  "linear-gradient(135deg, #34D399, #00F2FE)",
  "linear-gradient(135deg, #FBBF24, #E81CFF)",
  "linear-gradient(135deg, #E81CFF, #00F2FE)",
];

function formatBadge(badge: string): string {
  const lower = badge.toLowerCase();
  if (lower.includes("founding")) return `⭐ ${badge}`;
  if (lower.includes("coordinator")) return `🎯 ${badge}`;
  if (lower.includes("pr")) return `📣 ${badge}`;
  return badge;
}

export default function AvengersPage() {
  const { isAdmin } = useAuth();
  const [coreTeam, setCoreTeam] = useState<TeamMember[]>(CORE_TEAM);
  const [buildboxTeam, setBuildboxTeam] = useState<TeamMember[]>(BUILDBOX_TEAM);
  const [activeTab, setActiveTab] = useState<"all" | "core" | "buildbox">("all");
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterError, setPosterError] = useState(false);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) return;
    const unsub = onSnapshot(
      doc(services.db, "roster", "official"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (Array.isArray(d.coreTeam) && d.coreTeam.length > 0) {
            setCoreTeam(d.coreTeam as TeamMember[]);
          }
          if (Array.isArray(d.buildboxTeam) && d.buildboxTeam.length > 0) {
            setBuildboxTeam(d.buildboxTeam as TeamMember[]);
          }
        }
      },
      () => {}
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!posterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [posterOpen]);

  const combined = [
    ...coreTeam.map((m, i) => ({ ...m, team: "Core Team" as const, idx: i + 1 })),
    ...buildboxTeam.map((m, i) => ({ ...m, team: "BUILDBOX Team" as const, idx: i + 1 })),
  ];

  const displayed =
    activeTab === "all"
      ? combined
      : activeTab === "core"
        ? combined.filter((m) => m.team === "Core Team")
        : combined.filter((m) => m.team === "BUILDBOX Team");

  return (
    <AppShell>
      <div className="space-y-8 max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6FC]">
              🦸 Avengers
            </h1>
            <p className="text-sm sm:text-base text-[#B8C0DC] max-w-xl">
              The 23 humans behind the bots, workshops, late-night debugging, and
              club chaos.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <Link href="/admin?tab=roster" className="btn-secondary text-xs py-2 px-3.5">
                Edit roster
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setPosterError(false);
                setPosterOpen(true);
              }}
              className="btn-primary text-xs sm:text-sm py-2 px-4"
            >
              🖼️ View Club Poster
            </button>
          </div>
        </header>

        {/* Interactive Pill Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${coreTeam.length + buildboxTeam.length})` },
              { id: "core", label: `⚡ Core Team (${coreTeam.length})` },
              { id: "buildbox", label: `🔧 BUILDBOX Team (${buildboxTeam.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs sm:text-sm font-medium transition",
                activeTab === t.id
                  ? "border-[#00F2FE]/55 bg-[#00F2FE]/12 text-[#F4F6FC]"
                  : "border-white/[0.1] bg-white/[0.03] text-[#9CA6C4] hover:text-[#F4F6FC]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Stylish Human Member Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((member, globalIdx) => {
            const isCore = member.team === "Core Team";
            const grad = AVATAR_GRADIENTS[globalIdx % AVATAR_GRADIENTS.length];
            return (
              <StudioCard
                key={`${member.team}-${member.name}-${member.idx}`}
                accent={isCore ? "cyan" : "magenta"}
                className="p-5 flex items-start gap-4"
              >
                <span className="absolute top-3.5 right-4 text-[10px] font-medium text-[#7B84A3] tabular-nums">
                  #{String(member.idx).padStart(2, "0")}
                </span>

                <div
                  className="h-12 w-12 shrink-0 rounded-full flex items-center justify-center font-display text-sm font-bold text-[#060711] shadow-lg"
                  style={{ background: grad }}
                >
                  {getInitials(member.name)}
                </div>

                <div className="min-w-0 space-y-1.5 pr-6">
                  <h2 className="font-display text-base font-semibold text-[#F4F6FC] leading-snug">
                    {member.name}
                  </h2>
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#9CA6C4]">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isCore ? "bg-[#00F2FE]" : "bg-[#E81CFF]"
                      )}
                    />
                    {member.team}
                  </p>
                  {member.badges && member.badges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {member.badges.map((badge) => (
                        <span
                          key={badge}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold border",
                            badge.toLowerCase().includes("founding")
                              ? "border-[#FBBF24]/45 bg-[#FBBF24]/12 text-[#FBBF24]"
                              : badge.toLowerCase().includes("coordinator")
                                ? "border-[#00F2FE]/45 bg-[#00F2FE]/12 text-[#00F2FE]"
                                : "border-[#E81CFF]/45 bg-[#E81CFF]/12 text-[#F5A8FF]"
                          )}
                        >
                          {formatBadge(badge)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </StudioCard>
            );
          })}
        </div>

        {/* Poster Modal */}
        {posterOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Synaptron Selected Members Poster"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setPosterOpen(false)}
          >
            <div
              className="relative max-w-3xl w-full max-h-[90vh] overflow-auto rounded-2xl border border-white/[0.14] bg-[#0B0D1F] p-4 sm:p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.08]">
                <span className="font-display text-sm font-semibold text-[#F4F6FC]">
                  🖼️ Selected Members Poster
                </span>
                <button
                  type="button"
                  onClick={() => setPosterOpen(false)}
                  className="rounded-full border border-white/[0.12] p-1.5 text-[#9CA6C4] hover:text-[#F4F6FC]"
                  aria-label="Close poster modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {posterError ? (
                <div className="py-12 px-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#F4F6FC]">
                    Poster image not added yet
                  </p>
                  <p className="text-xs text-[#9CA6C4]">
                    Drop your poster file at{" "}
                    <code className="text-[#00F2FE]">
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
      </div>
    </AppShell>
  );
}
