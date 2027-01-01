"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { LogoHalo } from "@/components/LogoHalo";
import { StudioCard } from "@/components/StudioCard";
import { SectionArt } from "@/components/SectionArt";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type {
  DoubtDoc,
  SkunkworksPayload,
  SubmissionDoc,
  UnchartedPayload,
} from "@/lib/types";
import { cn, formatShortDate, getStarTier, sortByCreatedDesc } from "@/lib/utils";

const AVATAR_CLUSTER = [
  { init: "DD", bg: "linear-gradient(135deg,#00F2FE,#7C3AED)" },
  { init: "VP", bg: "linear-gradient(135deg,#7C3AED,#E81CFF)" },
  { init: "YO", bg: "linear-gradient(135deg,#FBBF24,#E81CFF)" },
  { init: "HK", bg: "linear-gradient(135deg,#34D399,#00F2FE)" },
  { init: "SH", bg: "linear-gradient(135deg,#E81CFF,#7C3AED)" },
];

const STAR_MILESTONES = [
  { label: "Explorer", emoji: "🌱", pts: 0 },
  { label: "Builder", emoji: "🔧", pts: 25 },
  { label: "Innovator", emoji: "⚡", pts: 75 },
  { label: "Luminary", emoji: "🌟", pts: 150 },
];

const EARN_PILLS = [
  { label: "💡 Pitch an idea", href: "/skunkworks" },
  { label: "🛠️ Join a build session", href: "/beacon" },
  { label: "📝 Share a write-up", href: "/uncharted" },
  { label: "🤝 Help a peer", href: "/home#synapstars" },
];

export default function HomePage() {
  const { user, profile, synapStars } = useAuth();
  const [mySubmissions, setMySubmissions] = useState<SubmissionDoc[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);
  const [myDoubts, setMyDoubts] = useState<DoubtDoc[]>([]);
  const [doubtsLoading, setDoubtsLoading] = useState(true);
  const [subsError, setSubsError] = useState<string | null>(null);
  const [doubtsError, setDoubtsError] = useState<string | null>(null);
  const [seenMap, setSeenMap] = useState<Record<string, string>>({});

  const tier = getStarTier(synapStars);

  useEffect(() => {
    if (!user || typeof window === "undefined") {
      setSeenMap({});
      return;
    }
    try {
      const raw = window.localStorage.getItem(`synaptron_seen_${user.uid}`);
      if (raw) setSeenMap(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const markSeen = (key: string, sig: string) => {
    if (!user || typeof window === "undefined") return;
    setSeenMap((prev) => {
      const next = { ...prev, [key]: sig };
      try {
        window.localStorage.setItem(`synaptron_seen_${user.uid}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!user) {
      setSubsLoading(false);
      setDoubtsLoading(false);
      return;
    }
    const services = getFirebaseClient();
    if (!services) {
      setSubsLoading(false);
      setDoubtsLoading(false);
      return;
    }

    const qSubs = query(
      collection(services.db, "submissions"),
      where("userId", "==", user.uid)
    );

    const unsubSubs = onSnapshot(
      qSubs,
      (snap) => {
        const docs = snap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<SubmissionDoc, "id">),
        }));
        setMySubmissions(sortByCreatedDesc(docs));
        setSubsError(null);
        setSubsLoading(false);
      },
      (err) => {
        console.error("[home] Failed loading submissions:", err);
        setSubsError(err.message || "Could not load your submissions right now.");
        setSubsLoading(false);
      }
    );

    const qDoubts = query(
      collection(services.db, "doubts"),
      where("userId", "==", user.uid)
    );

    const unsubDoubts = onSnapshot(
      qDoubts,
      (snap) => {
        const docs = snap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<DoubtDoc, "id">),
        }));
        setMyDoubts(sortByCreatedDesc(docs));
        setDoubtsError(null);
        setDoubtsLoading(false);
      },
      (err) => {
        console.error("[home] Failed loading doubts:", err);
        setDoubtsError(err.message || "Could not load your doubts right now.");
        setDoubtsLoading(false);
      }
    );

    return () => {
      unsubSubs();
      unsubDoubts();
    };
  }, [user]);

  const approvedCount = mySubmissions.filter((s) => s.status === "approved").length;
  const waitingCount = mySubmissions.filter((s) => s.status === "pending").length;

  return (
    <AppShell>
      <div className="space-y-16 sm:space-y-20">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center pt-2">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6 order-2 lg:order-1"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#E8ECFA] shadow-[0_0_24px_rgba(0,242,254,0.08)]">
              👋 Hey{profile?.displayName ? ` ${profile.displayName.split(" ")[0]}` : ""}, welcome to IIIT Raichur&apos;s builder club
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.08] tracking-tight">
              <span className="studio-gradient-text">Synaptron</span>
              <span className="block text-2xl sm:text-3xl font-semibold text-[#F4F6FC] mt-2.5 leading-snug">
                Where curious students build cool stuff together.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#B8C0DC] leading-relaxed max-w-xl">
              Got a half-baked bot idea, a paper you want to geek out on, or
              just wanna learn by breaking things? Pull up a chair—no prior
              experience needed.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="#sections" className="btn-primary py-3">
                Explore the Club ✨
              </Link>
              <Link
                href={user ? "#synapstars" : "/skunkworks"}
                className="btn-secondary py-3"
              >
                {user ? "Open Dashboard" : "Pitch an Idea 💡"}
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="lg:col-span-6 flex items-center justify-center order-1 lg:order-2"
          >
            <LogoHalo />
          </motion.div>
        </section>

        {/* Balanced 6-Slot Bento Grid (Zero orphan slot!) */}
        <section id="sections" className="scroll-mt-24 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F6FC]">
              Explore the club ✨
            </h2>
            <p className="text-sm sm:text-base text-[#9CA6C4]">
              Pick a room and jump right in—everything&apos;s open to beginners.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Research */}
            <Link href="/uncharted" className="block h-full">
              <StudioCard accent="cyan" className="h-full p-6 flex flex-col justify-between min-h-[210px]">
                <SectionArt kind="uncharted" />
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#00F2FE]/12 border border-[#00F2FE]/30 text-xl">
                  🔭
                </span>
                <div className="pt-8 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC] flex items-center justify-between">
                    Research
                    <ArrowUpRight className="h-4 w-4 text-[#7B84A3] group-hover:text-[#00F2FE] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    Deep dives, research papers, and technical explorations written by students.
                  </p>
                </div>
              </StudioCard>
            </Link>

            {/* 2. Robotics Lab */}
            <Link href="/skunkworks" className="block h-full">
              <StudioCard accent="magenta" className="h-full p-6 flex flex-col justify-between min-h-[210px]">
                <SectionArt kind="skunkworks" />
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E81CFF]/12 border border-[#E81CFF]/30 text-xl">
                  🛠️
                </span>
                <div className="pt-8 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC] flex items-center justify-between">
                    Robotics Lab
                    <ArrowUpRight className="h-4 w-4 text-[#7B84A3] group-hover:text-[#E81CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    Hands-on robotics, sensors, and scrappy hardware prototypes in the works.
                  </p>
                </div>
              </StudioCard>
            </Link>

            {/* 3. Hackathons */}
            <Link href="/arena" className="block h-full">
              <StudioCard accent="amber" className="h-full p-6 flex flex-col justify-between min-h-[210px]">
                <SectionArt kind="arena" />
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBBF24]/12 border border-[#FBBF24]/30 text-xl">
                  🏆
                </span>
                <div className="pt-8 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC] flex items-center justify-between">
                    Hackathons
                    <ArrowUpRight className="h-4 w-4 text-[#7B84A3] group-hover:text-[#FBBF24] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    Coding battles, problem sprints, and quick links to live hackathons via HackathonFinder.
                  </p>
                </div>
              </StudioCard>
            </Link>

            {/* 4. Events */}
            <Link href="/beacon" className="block h-full">
              <StudioCard accent="mint" className="h-full p-6 flex flex-col justify-between min-h-[210px]">
                <SectionArt kind="beacon" />
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#34D399]/12 border border-[#34D399]/30 text-xl">
                  📡
                </span>
                <div className="pt-8 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC] flex items-center justify-between">
                    Events
                    <ArrowUpRight className="h-4 w-4 text-[#7B84A3] group-hover:text-[#34D399] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    Workshops, build nights, talks, and deadlines so you never miss what&apos;s happening.
                  </p>
                </div>
              </StudioCard>
            </Link>

            {/* 5. Avengers */}
            <Link href="/avengers" className="block h-full">
              <StudioCard accent="violet" className="h-full p-6 flex flex-col justify-between min-h-[210px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C3AED]/20 border border-[#A78BFA]/35 text-xl">
                    🦸
                  </span>
                  <div className="flex -space-x-2" aria-hidden="true">
                    {AVATAR_CLUSTER.map((a) => (
                      <span
                        key={a.init}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0B0D1F] text-[10px] font-bold text-[#060711]"
                        style={{ background: a.bg }}
                      >
                        {a.init}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-8 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC] flex items-center justify-between">
                    Avengers
                    <ArrowUpRight className="h-4 w-4 text-[#7B84A3] group-hover:text-[#A78BFA] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-sm text-[#B8C0DC] leading-relaxed">
                    Meet the 23 real humans running the show — 11 Core Team &amp; 12 BUILDBOX Team.
                  </p>
                </div>
              </StudioCard>
            </Link>

            {/* 6. New to Synaptron? (fills slot 6 cleanly on desktop!) */}
            <StudioCard
              accent="multi"
              lift={false}
              className="h-full p-6 flex flex-col justify-between min-h-[210px]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-50"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(0,242,254,0.08) 0%, rgba(124,58,237,0.12) 50%, rgba(232,28,255,0.08) 100%)",
                }}
              />
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">🧭</span>
                  <h3 className="font-display text-xl font-bold text-[#F4F6FC]">
                    New to Synaptron?
                  </h3>
                </div>

                <ol className="space-y-2 text-sm">
                  <li>
                    <Link
                      href="/uncharted"
                      className="flex items-center gap-2.5 text-[#E8ECFA] hover:text-[#00F2FE] transition"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#00F2FE]/20 text-[11px] font-bold text-[#00F2FE]">
                        1
                      </span>
                      Peek around
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/beacon"
                      className="flex items-center gap-2.5 text-[#E8ECFA] hover:text-[#34D399] transition"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#34D399]/20 text-[11px] font-bold text-[#34D399]">
                        2
                      </span>
                      Drop into a workshop
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/skunkworks"
                      className="flex items-center gap-2.5 text-[#E8ECFA] hover:text-[#E81CFF] transition"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#E81CFF]/20 text-[11px] font-bold text-[#E81CFF]">
                        3
                      </span>
                      Pitch something &amp; grab SynapStars
                    </Link>
                  </li>
                </ol>
              </div>
              <p className="relative z-10 text-xs text-[#B8C0DC] pt-3">
                Zero experience required. Just show up curious.
              </p>
            </StudioCard>
          </div>
        </section>

        {/* SynapStars Progression Banner */}
        <section id="synapstars" className="scroll-mt-24 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F6FC]">
              SynapStars ⭐
            </h2>
            <p className="text-sm sm:text-base text-[#9CA6C4]">
              Points you earn for building, sharing, and helping your peers.
            </p>
          </div>

          <StudioCard accent="amber" lift={false} className="p-6 sm:p-8 space-y-7">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full blur-xl opacity-55"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(0,242,254,0.45), rgba(232,28,255,0.32) 65%, transparent)",
                    }}
                  />
                  <Image
                    src="/images/synapstar-emblem-transparent.png"
                    alt="SynapStar emblem"
                    width={896}
                    height={830}
                    className="relative h-20 w-20 object-contain drop-shadow-[0_0_16px_rgba(0,242,254,0.35)]"
                  />
                </div>

                <div>
                  <div className="flex items-baseline gap-2.5">
                    <AnimatedCounter
                      value={synapStars}
                      className="font-display text-5xl sm:text-6xl font-bold studio-gradient-text tabular-nums"
                    />
                    <span className="text-base font-medium text-[#B8C0DC]">
                      {synapStars === 1 ? "star" : "stars"}
                    </span>
                  </div>
                  <p className="text-xs text-[#9CA6C4] mt-0.5 tabular-nums">
                    {user
                      ? `${approvedCount} checked · ${waitingCount} waiting`
                      : "Everyone starts at zero"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#B8C0DC] max-w-md leading-relaxed">
                {user
                  ? `You're currently ${tier.name}. ${
                      tier.next !== null
                        ? `${Math.max(0, tier.next - synapStars)} more stars to level up!`
                        : "You've reached the top tier!"
                    }`
                  : "Sign in with your college email to track your stars. Everyone starts at zero—your first idea gets you moving."}
              </p>
            </div>

            {/* Milestone Track with Emoji Checkpoints */}
            <div className="space-y-3">
              <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(synapStars === 0 ? 5 : 8, tier.progress)}%`,
                    background:
                      "linear-gradient(90deg, #00F2FE 0%, #7C3AED 50%, #E81CFF 100%)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {STAR_MILESTONES.map((m) => {
                  const unlocked = synapStars >= m.pts;
                  return (
                    <div
                      key={m.label}
                      className={cn(
                        "rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs transition",
                        unlocked
                          ? "border-[#00F2FE]/40 bg-[#00F2FE]/[0.09] text-[#F4F6FC]"
                          : "border-white/[0.07] bg-white/[0.02] text-[#9CA6C4]"
                      )}
                    >
                      <span className="font-medium truncate">
                        {m.emoji} {m.label}
                      </span>
                      <span className="tabular-nums opacity-80">{m.pts}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SynapStars Redeemable Perks */}
            <div className="space-y-3 pt-3 border-t border-white/[0.07]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#F4F6FC]">
                  🎁 Redeem your SynapStars for real perks
                </p>
                <p className="text-xs text-[#9CA6C4]">
                  Build more, unlock official IIIT Raichur merch &amp; club goodies.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { emoji: "🧥", title: "IIIT Raichur Hoodie", sub: "Official campus merch" },
                  { emoji: "🧴", title: "IIIT Raichur Water Bottle", sub: "Custom club edition" },
                  { emoji: "🎁", title: "Club Goodies & Merch", sub: "Stickers, tees & more" },
                ].map((perk) => (
                  <div
                    key={perk.title}
                    className="rounded-xl border border-white/[0.09] bg-white/[0.03] px-4 py-3 flex items-center gap-3 hover:border-[#00F2FE]/40 transition"
                  >
                    <span className="text-2xl shrink-0" aria-hidden="true">
                      {perk.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F4F6FC] truncate">
                        {perk.title}
                      </p>
                      <p className="text-xs text-[#9CA6C4] truncate">{perk.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* How to earn pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.07]">
              <span className="text-xs text-[#9CA6C4] mr-1">How to earn:</span>
              {EARN_PILLS.map((pill) => (
                <Link
                  key={pill.label}
                  href={pill.href}
                  className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#E8ECFA] hover:border-[#00F2FE]/45 hover:bg-[#00F2FE]/[0.08] transition"
                >
                  {pill.label}
                </Link>
              ))}
            </div>
          </StudioCard>
        </section>

        {/* My Submissions */}
        <section id="my-submissions" className="scroll-mt-24 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#F4F6FC]">
            My submissions
          </h2>

          {!user ? (
            <StudioCard accent="cyan" lift={false} className="p-6 text-sm text-[#B8C0DC]">
              Sign in with your college email to see your submitted ideas and star rewards.
            </StudioCard>
          ) : subsError ? (
            <StudioCard accent="cyan" lift={false} className="p-6 border-rose-400/30 bg-rose-500/[0.08] text-sm text-rose-200">
              Could not load your submissions: {subsError}
            </StudioCard>
          ) : subsLoading ? (
            <StudioCard accent="cyan" lift={false} className="p-6 animate-pulse space-y-2">
              <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
              <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
            </StudioCard>
          ) : mySubmissions.length === 0 ? (
            <StudioCard
              accent="cyan"
              lift={false}
              className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <p className="text-sm text-[#B8C0DC]">
                Nothing submitted yet! Drop your first paper in Research or a build idea in Robotics Lab.
              </p>
              <div className="flex items-center gap-3 shrink-0">
                <Link href="/uncharted" className="btn-secondary text-xs py-2 px-3.5">
                  🔭 Research
                </Link>
                <Link href="/skunkworks" className="btn-secondary text-xs py-2 px-3.5">
                  🛠️ Robotics Lab
                </Link>
              </div>
            </StudioCard>
          ) : (
            <StudioCard accent="cyan" lift={false} className="divide-y divide-white/[0.08]">
              {mySubmissions.map((sub) => {
                const isU = sub.type === "uncharted";
                const title = isU
                  ? (sub.payload as UnchartedPayload).title
                  : (sub.payload as SkunkworksPayload).ideaPitch;
                const sig = `${sub.status}|${sub.starsAwarded}|${sub.feedback || ""}|${(sub.mentorComments || []).length}`;
                const hasUpdate =
                  (sub.status !== "pending" || Boolean(sub.feedback) || (sub.mentorComments || []).length > 0) &&
                  seenMap[`sub_${sub.id}`] !== sig;
                return (
                  <div
                    key={sub.id}
                    onClick={() => hasUpdate && markSeen(`sub_${sub.id}`, sig)}
                    className={cn(
                      "p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition",
                      hasUpdate && "cursor-pointer bg-[#00F2FE]/[0.03] hover:bg-[#00F2FE]/[0.06]"
                    )}
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#9CA6C4] flex flex-wrap items-center gap-2">
                        <span>{isU ? "🔭 Research" : "🛠️ Robotics Lab"} · {formatShortDate(sub.createdAt)}</span>
                        {hasUpdate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#00F2FE]/15 border border-[#00F2FE]/40 px-2 py-0.5 text-[10px] font-semibold text-[#00F2FE]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#00F2FE] animate-pulse" />
                            New reply
                          </span>
                        )}
                      </p>
                      <h3 className="text-sm sm:text-base font-semibold text-[#F4F6FC] truncate">
                        {title}
                      </h3>
                      {sub.feedback && (
                        <p className="text-xs text-[#B8C0DC]">Note: {sub.feedback}</p>
                      )}
                      {(sub.mentorComments || []).length > 0 && (
                        <div className="space-y-0.5 pt-1">
                          {(sub.mentorComments || []).map((c) => (
                            <p key={c.id} className="text-xs text-[#9CA6C4]">
                              <strong className="text-[#E8ECFA]">{c.authorName}:</strong> {c.text}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-xs font-semibold flex flex-col items-end gap-1">
                      {sub.status === "pending" && <span className="text-[#FBBF24]">⏳ Waiting for review</span>}
                      {sub.status === "approved" && (
                        <span className="text-[#34D399] tabular-nums">
                          ✅ +{sub.starsAwarded} stars
                        </span>
                      )}
                      {sub.status === "needs_revision" && <span className="text-rose-300">Changes requested</span>}
                      {hasUpdate && (
                        <span className="text-[10px] font-normal text-[#7B84A3]">Click to mark read</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </StudioCard>
          )}
        </section>

        {/* My Doubts & Workshop Suggestions */}
        <section id="my-doubts" className="scroll-mt-24 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-[#F4F6FC]">
              My doubts &amp; suggestions
            </h2>
            <p className="text-xs text-[#9CA6C4]">
              Mentor &amp; Admin replies show up live right here.
            </p>
          </div>

          {!user ? (
            <StudioCard accent="violet" lift={false} className="p-6 text-sm text-[#B8C0DC]">
              Sign in with your college email to view your doubts, workshop suggestions, and live replies.
            </StudioCard>
          ) : doubtsError ? (
            <StudioCard accent="violet" lift={false} className="p-6 border-rose-400/30 bg-rose-500/[0.08] text-sm text-rose-200">
              Could not load your doubts: {doubtsError}
            </StudioCard>
          ) : doubtsLoading ? (
            <StudioCard accent="violet" lift={false} className="p-6 animate-pulse space-y-2">
              <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
              <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
            </StudioCard>
          ) : myDoubts.length === 0 ? (
            <StudioCard accent="violet" lift={false} className="p-6 text-sm text-[#B8C0DC]">
              No doubts or workshop suggestions yet. Ask a Mentor via{" "}
              <strong className="text-[#F4F6FC]">Ask Synaptron</strong> or suggest a topic on{" "}
              <Link href="/beacon" className="text-[#00F2FE] hover:underline">Events</Link>.
            </StudioCard>
          ) : (
            <StudioCard accent="violet" lift={false} className="divide-y divide-white/[0.08]">
              {myDoubts.map((d) => {
                const sig = `${d.status}|${d.answer || ""}`;
                const hasReply =
                  (d.status === "answered" || d.status === "in_progress" || Boolean(d.answer)) &&
                  seenMap[`doubt_${d.id}`] !== sig;
                return (
                  <div
                    key={d.id}
                    onClick={() => hasReply && markSeen(`doubt_${d.id}`, sig)}
                    className={cn(
                      "p-5 space-y-2 transition",
                      hasReply && "cursor-pointer bg-[#E81CFF]/[0.03] hover:bg-[#E81CFF]/[0.06]"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#9CA6C4] flex flex-wrap items-center gap-2">
                        <span>
                          {d.category === "workshop_suggestion" ? "💡 Workshop Idea" : "💬 Doubt"} · {formatShortDate(d.createdAt)}
                        </span>
                        {hasReply && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E81CFF]/15 border border-[#E81CFF]/40 px-2 py-0.5 text-[10px] font-semibold text-[#F4F6FC]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#E81CFF] animate-pulse" />
                            New reply
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          d.status === "answered"
                            ? "text-[#34D399]"
                            : d.status === "in_progress"
                              ? "text-[#00F2FE]"
                              : "text-[#FBBF24]"
                        )}
                      >
                        {d.status === "answered"
                          ? "✅ Answered"
                          : d.status === "in_progress"
                            ? "🛠️ In Progress"
                            : "⏳ Open"}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F4F6FC]">{d.question}</p>
                    {d.answer && (
                      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#E8ECFA] leading-relaxed">
                        <span className="font-semibold text-[#00F2FE]">
                          {d.answeredByName || "Synaptron Team"}:
                        </span>{" "}
                        {d.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </StudioCard>
          )}
        </section>
      </div>
    </AppShell>
  );
}
