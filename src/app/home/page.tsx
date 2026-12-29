"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { SpotlightCard } from "@/components/SpotlightCard";
import { PortalTileArt, type PortalArtKind } from "@/components/PortalTileArt";
import { SynapStarCore } from "@/components/SynapStarCore";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type {
  SkunkworksPayload,
  SubmissionDoc,
  UnchartedPayload,
} from "@/lib/types";
import { cn, formatShortDate, getStarTier } from "@/lib/utils";

const SynaptronOrb3D = dynamic(
  () => import("@/components/SynaptronOrb3D").then((m) => m.SynaptronOrb3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[300px] sm:h-[360px] lg:h-[400px] w-full flex items-center justify-center">
        <div className="h-36 w-36 rounded-full border border-cyan-synapse/25" />
      </div>
    ),
  }
);

const EXPLORE_TILES: Array<{
  href: string;
  title: string;
  summary: string;
  accent: "cyan" | "violet";
  art: PortalArtKind;
}> = [
  {
    href: "/uncharted",
    title: "Uncharted",
    summary: "Share your research",
    accent: "cyan",
    art: "uncharted",
  },
  {
    href: "/skunkworks",
    title: "Skunkworks",
    summary: "Pitch robotics ideas",
    accent: "violet",
    art: "skunkworks",
  },
  {
    href: "/arena",
    title: "Arena",
    summary: "Find hackathons",
    accent: "cyan",
    art: "arena",
  },
  {
    href: "/beacon",
    title: "Beacon",
    summary: "Upcoming club events",
    accent: "violet",
    art: "beacon",
  },
];

const AVENGERS_INITIALS = ["DD", "VP", "YO", "HK", "VS", "SH"];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const { user, profile, synapStars } = useAuth();
  const [mySubmissions, setMySubmissions] = useState<SubmissionDoc[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);

  const tier = getStarTier(synapStars);

  useEffect(() => {
    if (!user) {
      setSubsLoading(false);
      return;
    }
    const services = getFirebaseClient();
    if (!services) {
      setSubsLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "submissions"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs: SubmissionDoc[] = snap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<SubmissionDoc, "id">),
        }));
        setMySubmissions(docs);
        setSubsLoading(false);
      },
      (err) => {
        console.warn("[Home] submissions listener warning:", err.message);
        setSubsLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  const approvedCount = mySubmissions.filter((s) => s.status === "approved").length;
  const waitingCount = mySubmissions.filter((s) => s.status === "pending").length;

  const nextLevelName =
    tier.name === "Explorer"
      ? "Builder"
      : tier.name === "Builder"
        ? "Innovator"
        : tier.name === "Innovator"
          ? "Luminary"
          : null;

  return (
    <AppShell>
      <div className="space-y-20 sm:space-y-24">
        {/* Hero with interactive 3D cyber-lotus */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.6rem] font-bold leading-[1.07] tracking-[-0.03em] text-ink-primary">
              Build bigger with{" "}
              <span className="synapse-text">Synaptron</span>
            </h1>

            <p className="text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed">
              We&apos;re IIIT Raichur&apos;s robotics, research &amp; innovation
              club. Pitch ideas, team up for hackathons, and earn SynapStars for
              what you build.
            </p>

            {profile?.displayName && (
              <p className="text-sm text-[#9AA4C7]">
                Hey {profile.displayName.split(" ")[0]}, glad you&apos;re here.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/uncharted" className="btn-synapse">
                Share research
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/skunkworks" className="btn-ghost">
                Pitch a robotics idea
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <SynaptronOrb3D />
          </motion.div>
        </section>

        {/* Explore Synaptron — Interactive spotlight tiles with subtle animated art */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="space-y-6"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary">
            Explore Synaptron
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {EXPLORE_TILES.map((tile, idx) => {
              const isCyan = tile.accent === "cyan";
              return (
                <motion.div
                  key={tile.href}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                >
                  <SpotlightCard accent={tile.accent} className="h-full">
                    <Link
                      href={tile.href}
                      className="group relative flex flex-col justify-between min-h-[180px] sm:min-h-[200px] p-6 sm:p-7"
                    >
                      <PortalTileArt kind={tile.art} />

                      <div className="relative z-10 flex justify-end">
                        <ArrowUpRight
                          className={cn(
                            "h-5 w-5 text-[#7E8AA8] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                            isCyan
                              ? "group-hover:text-cyan-synapse"
                              : "group-hover:text-[#E040FB]"
                          )}
                        />
                      </div>

                      <div className="relative z-10 pt-10 space-y-1.5">
                        <h3 className="font-display text-2xl sm:text-[1.8rem] font-semibold tracking-tight text-ink-primary">
                          {tile.title}
                        </h3>
                        <p className="text-sm sm:text-[15px] text-ink-secondary">
                          {tile.summary}
                        </p>
                      </div>
                    </Link>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </div>

          {/* Wide Avengers Team Strip with overlapping initials cluster */}
          <SpotlightCard accent="cyan" tilt={false}>
            <Link
              href="/avengers"
              className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 sm:px-7 py-5 overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(0,217,255,0.06) 0%, rgba(157,78,221,0.08) 50%, rgba(224,64,251,0.06) 100%)",
                }}
              />
              <div className="relative z-10 space-y-0.5">
                <h3 className="font-display text-xl font-semibold text-ink-primary">
                  Avengers
                </h3>
                <p className="text-sm text-ink-secondary">
                  Meet the 23-member team
                </p>
              </div>

              <div className="relative z-10 flex items-center gap-4">
                <div className="flex -space-x-2.5" aria-hidden="true">
                  {AVENGERS_INITIALS.map((init, i) => (
                    <span
                      key={init}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-navy-950 text-[10px] font-semibold text-ink-primary"
                      style={{
                        background:
                          i % 2 === 0
                            ? "linear-gradient(135deg, rgba(0,217,255,0.35), rgba(157,78,221,0.4))"
                            : "linear-gradient(135deg, rgba(157,78,221,0.42), rgba(224,64,251,0.38))",
                      }}
                    >
                      {init}
                    </span>
                  ))}
                  <span className="inline-flex h-8 px-2 items-center justify-center rounded-full border border-navy-950 bg-white/[0.1] text-[10px] font-medium text-ink-primary">
                    +17
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#9AA4C7] group-hover:text-cyan-synapse group-hover:translate-x-1 transition-all" />
              </div>
            </Link>
          </SpotlightCard>
        </motion.section>

        {/* Creative SynapStars Constellation Showcase */}
        <motion.section
          id="synapstars"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="scroll-mt-24 py-4"
        >
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 frost-surface rounded-2xl p-7 sm:p-10">
            <SynapStarCore stars={synapStars} />

            <div className="flex-1 space-y-5 text-center md:text-left w-full">
              <div className="space-y-2">
                <p className="text-sm font-medium text-cyan-synapse">
                  Your SynapStars
                </p>
                <div className="flex items-baseline justify-center md:justify-start gap-2.5">
                  <AnimatedCounter
                    value={synapStars}
                    className="font-display text-5xl sm:text-6xl font-bold text-ink-primary tabular-nums"
                  />
                  <span className="text-lg text-ink-secondary">
                    {synapStars === 1 ? "star" : "stars"}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-ink-secondary max-w-md mx-auto md:mx-0">
                  Submit a paper or robotics idea. Once the team checks it, your
                  stars show up here.
                </p>
              </div>

              <div className="space-y-2.5 max-w-md mx-auto md:mx-0">
                <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${Math.max(synapStars === 0 ? 4 : 6, tier.progress)}%` }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{
                      background:
                        "linear-gradient(90deg, #00D9FF 0%, #9D4EDD 55%, #E040FB 100%)",
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                  <span className="font-medium text-ink-primary">
                    {tier.next !== null && nextLevelName
                      ? `${Math.max(0, tier.next - synapStars)} stars to reach ${nextLevelName}`
                      : "You reached Luminary"}
                  </span>
                  <span className="text-[#9AA4C7] tabular-nums">
                    {approvedCount} checked · {waitingCount} waiting
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* My Submissions */}
        <motion.section
          id="my-submissions"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="scroll-mt-24 space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-primary">
            My submissions
          </h2>

          {subsLoading ? (
            <p className="text-sm text-ink-secondary py-4">Loading…</p>
          ) : mySubmissions.length === 0 ? (
            <div className="py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/[0.08]">
              <p className="text-sm sm:text-base text-ink-secondary max-w-lg">
                Nothing submitted yet. Drop your first idea in Uncharted or
                Skunkworks.
              </p>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/uncharted"
                  className="text-sm font-medium text-cyan-synapse hover:underline"
                >
                  Go to Uncharted →
                </Link>
                <Link
                  href="/skunkworks"
                  className="text-sm font-medium text-[#E040FB] hover:underline"
                >
                  Go to Skunkworks →
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {mySubmissions.map((sub) => {
                const isUncharted = sub.type === "uncharted";
                const title = isUncharted
                  ? (sub.payload as UnchartedPayload).title
                  : (sub.payload as SkunkworksPayload).ideaPitch;
                const link = isUncharted
                  ? (sub.payload as UnchartedPayload).link
                  : (sub.payload as SkunkworksPayload).tinkercadUrl;

                return (
                  <div
                    key={sub.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#9AA4C7]">
                        <span className={isUncharted ? "text-cyan-synapse font-medium" : "text-[#E040FB] font-medium"}>
                          {isUncharted ? "Uncharted" : "Skunkworks"}
                        </span>
                        <span>·</span>
                        <span>{formatShortDate(sub.createdAt)}</span>
                        {link && (
                          <>
                            <span>·</span>
                            <a
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-ink-secondary hover:text-cyan-synapse"
                            >
                              Link <ArrowUpRight className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-base font-medium text-ink-primary truncate">
                        {title}
                      </h3>

                      {sub.feedback && (
                        <p className="text-xs text-ink-secondary">
                          Team note: {sub.feedback}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-xs font-medium">
                      {sub.status === "pending" && (
                        <span className="text-amber-300">
                          Waiting for review — stars will be added after checking
                        </span>
                      )}
                      {sub.status === "approved" && (
                        <span className="text-emerald-300 tabular-nums">
                          Approved · +{sub.starsAwarded} {sub.starsAwarded === 1 ? "star" : "stars"}
                        </span>
                      )}
                      {sub.status === "needs_revision" && (
                        <span className="text-rose-300">Changes requested</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>
    </AppShell>
  );
}
