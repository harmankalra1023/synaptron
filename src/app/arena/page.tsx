"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { SpotlightCard } from "@/components/SpotlightCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type { ClubEvent } from "@/lib/types";

function RadarPulse() {
  const reduced = useReducedMotion();
  return (
    <div className="relative h-20 w-20 mx-auto flex items-center justify-center" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-full border border-cyan-synapse/50"
          initial={{ scale: 0.35, opacity: 0.65 }}
          animate={
            reduced
              ? { scale: 0.4 + i * 0.28, opacity: 0.3 - i * 0.08 }
              : { scale: [0.3, 1.15], opacity: [0.65, 0] }
          }
          transition={{
            duration: 3.4,
            delay: i * 1.1,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      ))}
      <span className="h-2.5 w-2.5 rounded-full bg-cyan-synapse shadow-[0_0_12px_rgba(0,217,255,0.75)]" />
    </div>
  );
}

function EventRow({ event }: { event: ClubEvent }) {
  return (
    <article className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
      <div className="space-y-1.5 max-w-2xl">
        <p className="text-xs text-cyan-synapse font-medium">
          {event.dateRange} · {event.locationMode}
        </p>
        <h3 className="font-display text-lg font-semibold text-ink-primary">
          {event.title}
        </h3>
        <p className="text-sm text-ink-secondary leading-relaxed">
          {event.description}
        </p>
      </div>
      {event.url && (
        <a
          href={event.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-medium text-cyan-synapse hover:underline shrink-0 pt-1"
        >
          See details
          <ArrowUpRight className="h-4 w-4" />
        </a>
      )}
    </article>
  );
}

export default function ArenaPage() {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "events"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClubEvent, "id">),
        }));
        setEvents(docs);
        setLoading(false);
      },
      (err) => {
        console.warn("[Arena] events listener warning:", err.message);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const collegeHackathons = events.filter(
    (e) => e.category === "college_hackathon"
  );
  const nationalHackathons = events.filter(
    (e) => e.category === "national_hackathon"
  );

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-14 max-w-4xl mx-auto"
      >
        <header className="space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            Arena
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary max-w-xl">
            Find hackathons at IIIT Raichur and across India.
          </p>
        </header>

        {/* College Hackathons */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink-primary">
              College Hackathons
            </h2>
            {isAdmin && (
              <Link
                href="/admin?tab=events"
                className="text-xs font-medium text-[#E040FB] hover:underline"
              >
                + Add hackathon
              </Link>
            )}
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-ink-secondary">
              Checking dates…
            </p>
          ) : collegeHackathons.length === 0 ? (
            <div className="py-10 text-center space-y-4">
              <RadarPulse />
              <p className="text-sm sm:text-base text-ink-secondary max-w-md mx-auto">
                Nothing scheduled yet. We&apos;ll post dates here as soon as
                they&apos;re announced.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {collegeHackathons.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>

        {/* Across India */}
        <section className="space-y-5">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink-primary border-b border-white/[0.08] pb-3">
            Across India
          </h2>

          <SpotlightCard accent="cyan" tilt={false}>
            <a
              href="https://hackathonfinder.in"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-7 sm:p-8"
            >
              <div className="space-y-2 max-w-lg">
                <h3 className="font-display text-2xl font-semibold text-ink-primary">
                  HackathonFinder
                </h3>
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  Looking for hackathons outside campus? Browse upcoming
                  national competitions on HackathonFinder.
                </p>
              </div>
              <span className="btn-synapse shrink-0">
                Visit HackathonFinder
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
          </SpotlightCard>

          {!loading && nationalHackathons.length > 0 && (
            <div className="divide-y divide-white/[0.08]">
              {nationalHackathons.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>
      </motion.div>
    </AppShell>
  );
}
