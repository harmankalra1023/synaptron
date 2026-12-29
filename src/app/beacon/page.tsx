"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type { ClubEvent } from "@/lib/types";

function DriftingStars() {
  const reduced = useReducedMotion();
  const stars = [
    { x: 18, y: 26, r: 2.2, c: "#00D9FF", d: 0 },
    { x: 46, y: 14, r: 3.2, c: "#E040FB", d: 0.7 },
    { x: 78, y: 30, r: 2.4, c: "#9D4EDD", d: 1.2 },
    { x: 34, y: 48, r: 1.9, c: "#00D9FF", d: 1.7 },
    { x: 64, y: 44, r: 2.6, c: "#E040FB", d: 0.4 },
  ];

  return (
    <svg viewBox="0 0 96 64" className="h-16 w-24 mx-auto" aria-hidden="true">
      {stars.map((s, i) => (
        <motion.circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={s.c}
          animate={
            reduced
              ? undefined
              : {
                  y: [0, -6, 0],
                  opacity: [0.35, 1, 0.35],
                }
          }
          transition={{
            duration: 3.6 + i * 0.4,
            delay: s.d,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </svg>
  );
}

export default function BeaconPage() {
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
      where("category", "==", "club_event"),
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
        console.warn("[Beacon] events listener warning:", err.message);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-10 max-w-4xl mx-auto"
      >
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
              Beacon
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary max-w-xl">
              Upcoming build sessions, labs, and practical club events at IIIT
              Raichur.
            </p>
          </div>

          {isAdmin && (
            <Link
              href="/admin?tab=events"
              className="text-xs font-medium text-[#E040FB] hover:underline"
            >
              + Add event
            </Link>
          )}
        </header>

        {/* Personality Banner (single intentional 😎) */}
        <div className="frost-surface rounded-2xl px-6 py-5 border-l-2 border-l-[#E040FB]">
          <p className="font-display text-base sm:text-lg font-medium text-ink-primary leading-relaxed">
            Not another boring orientation — we&apos;re a hands-on club where
            you actually build things. 😎
          </p>
        </div>

        {/* Dynamic Events */}
        {loading ? (
          <p className="py-10 text-center text-sm text-ink-secondary">
            Checking upcoming events…
          </p>
        ) : events.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <DriftingStars />
            <p className="font-display text-xl font-medium text-ink-primary">
              No upcoming events right now.
            </p>
            <p className="text-sm text-ink-secondary max-w-sm mx-auto">
              Check back soon — we&apos;ll post our next session here first.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {events.map((event) => (
              <article
                key={event.id}
                className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs text-[#E040FB] font-medium">
                    {event.dateRange} · {event.locationMode}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-ink-primary">
                    {event.title}
                  </h2>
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
                    Join event
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </motion.div>
    </AppShell>
  );
}
