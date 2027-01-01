"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { StudioCard } from "@/components/StudioCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type { ClubEvent } from "@/lib/types";

function EventItem({ event }: { event: ClubEvent }) {
  return (
    <article className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
      <div className="space-y-1.5 max-w-2xl">
        <p className="text-xs font-medium text-sky-400">
          {event.dateRange} · {event.locationMode}
        </p>
        <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
          {event.title}
        </h3>
        <p className="text-sm text-[#A1A7B8] leading-relaxed">
          {event.description}
        </p>
        {event.mentorNotes && (
          <p className="text-xs text-[#A1A7B8] pt-1">
            <span className="font-medium text-[#F3F4F6]">Mentor note:</span>{" "}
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
                className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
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
          className="btn-secondary text-xs py-1.5 px-3 shrink-0"
        >
          Details
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
    </article>
  );
}

interface ArenaLinkDoc {
  id: string;
  title: string;
  description: string;
  url: string;
  category: "hackathon" | "practice" | "competition";
  pinned?: boolean;
}

export default function ArenaPage() {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [arenaLinks, setArenaLinks] = useState<ArenaLinkDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setLoading(false);
      return;
    }

    const q = query(collection(services.db, "events"), orderBy("createdAt", "desc"));
    const unsubEvents = onSnapshot(
      q,
      (snap) => {
        setEvents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClubEvent, "id">),
          }))
        );
        setLoading(false);
      },
      () => setLoading(false)
    );

    const linksQ = query(collection(services.db, "arena_links"));
    const unsubLinks = onSnapshot(
      linksQ,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ArenaLinkDoc, "id">),
        }));
        docs.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
        setArenaLinks(docs);
      },
      () => {}
    );

    return () => {
      unsubEvents();
      unsubLinks();
    };
  }, []);

  const collegeHackathons = events.filter((e) => e.category === "college_hackathon");
  const nationalHackathons = events.filter((e) => e.category === "national_hackathon");

  return (
    <AppShell>
      <div className="space-y-10 max-w-4xl mx-auto">
        <header className="space-y-2 border-b border-white/[0.08] pb-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F6FC] flex items-center gap-2.5">
            <span aria-hidden="true">🏆</span>
            <span>Hackathons</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A8B0C8] max-w-2xl">
            Coding battles, problem sprints, and quick links to live hackathons via HackathonFinder.
          </p>
        </header>

        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#F4F6FC]">
              College Hackathons
            </h2>
            {isAdmin && (
              <Link href="/admin?tab=events" className="text-xs font-medium text-[#00F2FE] hover:underline">
                Manage events
              </Link>
            )}
          </div>

          {loading ? (
            <div className="surface-card rounded-2xl p-6 space-y-2 animate-pulse">
              <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
              <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
            </div>
          ) : collegeHackathons.length === 0 ? (
            <StudioCard accent="amber" lift={false} className="p-9 text-center space-y-2">
              <p className="text-2xl" aria-hidden="true">⏳</p>
              <p className="text-base font-semibold text-[#F4F6FC]">
                No upcoming college hackathons right now — check back soon!
              </p>
              <p className="text-sm text-[#A8B0C8]">
                Dates and registration links will pop up here as soon as we announce the next one.
              </p>
            </StudioCard>
          ) : (
            <div className="surface-card rounded-2xl divide-y divide-white/[0.08]">
              {collegeHackathons.map((event) => (
                <EventItem key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F4F6FC]">
            National Hackathons
          </h2>

          <a
            href="https://hackathonfinder.in"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <StudioCard accent="amber" className="p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-xl">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F6FC] flex items-center gap-2">
                    <span aria-hidden="true">🚀</span>
                    <span>Connect to HackathonFinder</span>
                  </h3>
                  <p className="text-sm text-[#A8B0C8] leading-relaxed">
                    Hunting for competitions outside campus? Browse live national hackathons across India on hackathonfinder.in.
                  </p>
                </div>
                <span className="btn-primary shrink-0">
                  Visit HackathonFinder
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </StudioCard>
          </a>

          {arenaLinks.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {arenaLinks
                .filter((l) => !l.url.includes("hackathonfinder.in"))
                .map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <StudioCard accent="cyan" className="p-5 h-full">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-[11px] uppercase tracking-wider text-[#00F2FE]/80 font-medium">
                            {link.category}
                          </p>
                          <h3 className="font-display text-base font-bold text-[#F4F6FC]">
                            {link.title}
                          </h3>
                          <p className="text-xs text-[#A8B0C8] leading-relaxed">
                            {link.description}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#A8B0C8] shrink-0" />
                      </div>
                    </StudioCard>
                  </a>
                ))}
            </div>
          )}

          {!loading && nationalHackathons.length > 0 && (
            <div className="surface-card rounded-2xl divide-y divide-white/[0.08]">
              {nationalHackathons.map((event) => (
                <EventItem key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
