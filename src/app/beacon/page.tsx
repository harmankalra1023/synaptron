"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2, X } from "lucide-react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { StudioCard } from "@/components/StudioCard";
import { BeaconTowerArt } from "@/components/SectionArt";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type { ClubEvent } from "@/lib/types";
import { cn, sortByCreatedDesc } from "@/lib/utils";

const FILTER_PILLS = [
  { id: "all", label: "All ✨" },
  { id: "workshop", label: "🛠️ Workshops" },
  { id: "build", label: "🤖 Build Nights" },
  { id: "talk", label: "🎤 Talks" },
  { id: "deadline", label: "⏰ Deadlines" },
] as const;

export default function BeaconPage() {
  const { isAdmin, isMentorOrAdmin, isConfigured, user, getIdToken } = useAuth();
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTER_PILLS)[number]["id"]>("all");

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [suggestBusy, setSuggestBusy] = useState(false);
  const [suggestStatus, setSuggestStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestStatus(null);
    if (suggestion.trim().length < 6) {
      setSuggestStatus({ type: "err", text: "Write a bit more about the workshop you want (at least 6 characters)." });
      return;
    }
    if (!isConfigured || !user) {
      setSuggestStatus({
        type: "err",
        text: isConfigured
          ? "Please sign in with your college email to send a suggestion."
          : "You are in preview mode. Connect Firebase to send workshop suggestions straight to the team.",
      });
      return;
    }
    setSuggestBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: suggestion.trim(),
          category: "workshop_suggestion",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSuggestStatus({ type: "err", text: data.error || "Could not send suggestion. Please try again." });
        return;
      }
      setSuggestion("");
      setSuggestStatus({
        type: "ok",
        text: "Sent! Check My Doubts in your dashboard for our reply.",
      });
    } catch {
      setSuggestStatus({ type: "err", text: "Could not reach the server. Please try again." });
    } finally {
      setSuggestBusy(false);
    }
  };

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "events"),
      where("category", "==", "club_event")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClubEvent, "id">),
        }));
        setEvents(sortByCreatedDesc(docs));
        setLoading(false);
      },
      (err) => {
        console.error("[beacon] Failed loading events:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const visibleEvents = events.filter((ev) => {
    if (filter === "all") return true;
    const text = `${ev.title} ${ev.description}`.toLowerCase();
    if (filter === "workshop") return text.includes("workshop") || text.includes("hands-on");
    if (filter === "build") return text.includes("build") || text.includes("night") || text.includes("sprint");
    if (filter === "talk") return text.includes("talk") || text.includes("session") || text.includes("seminar");
    if (filter === "deadline") return text.includes("deadline") || text.includes("due") || text.includes("submit");
    return true;
  });

  return (
    <AppShell>
      <div className="space-y-8 max-w-4xl mx-auto">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6FC]">
                📡 Events
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#B8C0DC]">
              Upcoming workshops, build nights, meetups, and deadlines.
            </p>
          </div>

          {isMentorOrAdmin && (
            <Link href="/admin?tab=events" className="btn-secondary text-xs py-2 px-3.5">
              {isAdmin ? "Manage events" : "Add event notes"}
            </Link>
          )}
        </header>

        {/* Workshop Highlight Banner */}
        <div
          className="rounded-2xl border border-[#34D399]/25 px-6 py-4 backdrop-blur-xl"
          style={{
            background:
              "linear-gradient(120deg, rgba(52,211,153,0.12) 0%, rgba(0,242,254,0.08) 100%)",
          }}
        >
          <p className="text-sm sm:text-base font-medium text-[#F4F6FC] leading-relaxed">
            🔥 Hands-on workshops &amp; build sessions — come messy, try things
            out, and leave with something real you built.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                filter === pill.id
                  ? "border-[#34D399]/55 bg-[#34D399]/15 text-[#F4F6FC]"
                  : "border-white/[0.1] bg-white/[0.03] text-[#9CA6C4] hover:text-[#F4F6FC] hover:border-white/[0.2]"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {loading ? (
          <StudioCard accent="mint" lift={false} className="p-6 space-y-2 animate-pulse">
            <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
            <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
          </StudioCard>
        ) : visibleEvents.length === 0 ? (
          <StudioCard accent="mint" lift={false} className="p-10 sm:p-12 text-center space-y-4">
            <BeaconTowerArt />
            <div className="space-y-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F6FC]">
                😴 Pretty quiet on the radar right now
              </h2>
              <p className="text-sm sm:text-base text-[#B8C0DC] max-w-md mx-auto">
                We&apos;re cooking up the next workshop and build night. Got
                something you want to learn?
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSuggestStatus(null);
                  setSuggestOpen(true);
                }}
                className="btn-primary text-xs sm:text-sm py-2.5 px-4"
              >
                💡 Suggest a Workshop
              </button>
              <Link href="/skunkworks" className="btn-secondary text-xs sm:text-sm py-2.5 px-4">
                🛠️ Peek at Robotics Lab
              </Link>
            </div>
          </StudioCard>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {visibleEvents.map((event) => (
              <StudioCard key={event.id} accent="mint" className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#34D399]/15 border border-[#34D399]/35 px-2.5 py-0.5 font-semibold text-[#34D399]">
                      📅 {event.dateRange}
                    </span>
                    <span className="rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[#B8C0DC]">
                      📍 {event.locationMode}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#F4F6FC]">
                    {event.title}
                  </h2>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    {event.description}
                  </p>
                  {event.mentorNotes && (
                    <p className="text-xs text-[#9CA6C4] pt-1">
                      <strong className="text-[#F4F6FC]">Mentor notes:</strong>{" "}
                      {event.mentorNotes}
                    </p>
                  )}
                  {event.resourceLinks && event.resourceLinks.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {event.resourceLinks.map((rl) => (
                        <a
                          key={`${rl.label}-${rl.url}`}
                          href={rl.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#00F2FE] hover:underline"
                        >
                          {rl.label}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {event.url && (
                  <a
                    href={event.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary text-xs py-2 px-4 shrink-0"
                  >
                    Join event
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </StudioCard>
            ))}
          </div>
        )}
        {suggestOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div
              role="dialog"
              aria-label="Suggest a workshop"
              className="surface-card rounded-2xl max-w-md w-full p-6 space-y-4 border border-white/[0.14] bg-[#0B0D1F]/95"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F4F6FC]">
                    💡 Suggest a Workshop
                  </h2>
                  <p className="text-xs text-[#A8B0C8] mt-0.5">
                    Tell us what topic or tool you want to build together. Goes straight to the Synaptron team inbox.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSuggestOpen(false)}
                  className="rounded-full p-1 text-[#9CA6C4] hover:text-[#F4F6FC] hover:bg-white/[0.08]"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSuggestSubmit} className="space-y-3">
                <textarea
                  rows={4}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="e.g., Hands-on ESP32 Bluetooth bot workshop for beginners..."
                  className="surface-input resize-none"
                  required
                />
                {suggestStatus && (
                  <p className={cn("text-xs", suggestStatus.type === "ok" ? "text-[#34D399]" : "text-rose-300")}>
                    {suggestStatus.text}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setSuggestOpen(false)} className="btn-secondary text-xs py-2 px-3.5">
                    Close
                  </button>
                  <button type="submit" disabled={suggestBusy} className="btn-primary text-xs py-2 px-4">
                    {suggestBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {suggestBusy ? "Sending..." : "Send suggestion"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
