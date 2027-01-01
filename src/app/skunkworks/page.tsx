"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2 } from "lucide-react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { StudioCard } from "@/components/StudioCard";
import { TinkercadPreview } from "@/components/TinkercadPreview";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { parseTinkercadUrl } from "@/lib/tinkercad";
import { skunkworksSchema } from "@/lib/validation";
import type { SkunkworksPayload, SubmissionDoc } from "@/lib/types";
import { cn, formatShortDate, sortByCreatedDesc } from "@/lib/utils";

export default function SkunkworksPage() {
  const { isConfigured, user, getIdToken } = useAuth();

  const [activeTab, setActiveTab] = useState<"submit" | "featured">("submit");
  const [ideaPitch, setIdeaPitch] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [howItWorks, setHowItWorks] = useState("");
  const [tinkercadUrl, setTinkercadUrl] = useState("");
  const [roughHardware, setRoughHardware] = useState("");
  const [requiredFund, setRequiredFund] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submittedSnapshot, setSubmittedSnapshot] = useState<SkunkworksPayload | null>(null);

  const [featured, setFeatured] = useState<SubmissionDoc<SkunkworksPayload>[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  const [myIdeas, setMyIdeas] = useState<SubmissionDoc<SkunkworksPayload>[]>([]);
  const [myIdeasLoading, setMyIdeasLoading] = useState(true);
  const [myIdeasError, setMyIdeasError] = useState<string | null>(null);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setFeaturedLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "submissions"),
      where("type", "==", "skunkworks"),
      where("published", "==", true)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SubmissionDoc<SkunkworksPayload>, "id">),
        }));
        setFeatured(sortByCreatedDesc(docs));
        setFeaturedLoading(false);
      },
      (err) => {
        console.error("[skunkworks] Failed loading featured ideas:", err);
        setFeaturedLoading(false);
      }
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setMyIdeas([]);
      setMyIdeasLoading(false);
      return;
    }
    const services = getFirebaseClient();
    if (!services) {
      setMyIdeasLoading(false);
      return;
    }

    // Index-free single-field query — filter section & sort newest-first in JS
    const q = query(
      collection(services.db, "submissions"),
      where("userId", "==", user.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SubmissionDoc<SkunkworksPayload>, "id">),
          }))
          .filter((d) => d.type === "skunkworks");
        setMyIdeas(sortByCreatedDesc(docs));
        setMyIdeasError(null);
        setMyIdeasLoading(false);
      },
      (err) => {
        console.error("[skunkworks] Failed loading your ideas:", err);
        setMyIdeasError(err.message || "Could not load your submitted ideas.");
        setMyIdeasLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  const resetForm = () => {
    setIdeaPitch("");
    setProblemStatement("");
    setHowItWorks("");
    setTinkercadUrl("");
    setRoughHardware("");
    setRequiredFund("");
    setFieldErrors({});
    setSubmitError(null);
    setSubmittedId(null);
    setSubmittedSnapshot(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = skunkworksSchema.safeParse({
      ideaPitch,
      problemStatement,
      howItWorks,
      tinkercadUrl,
      roughHardware,
      requiredFund,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    if (!isConfigured || !user) {
      setSubmitError(
        isConfigured
          ? "Please sign in with your college email before submitting."
          : "You are in preview mode. Connect Firebase to send robotics ideas for review."
      );
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setSubmitError("Please sign in again and try sending.");
        return;
      }

      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "skunkworks",
          payload: parsed.data,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || "Could not send your idea. Please try again.");
        return;
      }

      setSubmittedSnapshot(parsed.data);
      setSubmittedId(String(data.id || "submitted"));
    } catch {
      setSubmitError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8 max-w-3xl mx-auto">
        <header className="space-y-2 border-b border-white/[0.08] pb-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F6FC] flex items-center gap-2.5">
            <span aria-hidden="true">🛠️</span>
            <span>Robotics Lab</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A8B0C8] max-w-2xl">
            Hands-on robotics, sensors, and scrappy hardware prototypes in the works.
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("submit")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium border transition",
              activeTab === "submit"
                ? "border-[#E81CFF]/50 bg-[#E81CFF]/12 text-[#F4F6FC] shadow-[0_0_20px_rgba(232,28,255,0.18)]"
                : "border-white/[0.09] bg-white/[0.03] text-[#A8B0C8] hover:text-[#F4F6FC] hover:border-white/[0.2]"
            )}
          >
            💡 Pitch an idea
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("featured")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium border transition",
              activeTab === "featured"
                ? "border-[#E81CFF]/50 bg-[#E81CFF]/12 text-[#F4F6FC] shadow-[0_0_20px_rgba(232,28,255,0.18)]"
                : "border-white/[0.09] bg-white/[0.03] text-[#A8B0C8] hover:text-[#F4F6FC] hover:border-white/[0.2]"
            )}
          >
            ⚡ Featured ({featured.length})
          </button>
        </div>

        {activeTab === "submit" ? (
          submittedId ? (
            <StudioCard accent="magenta" lift={false} className="p-7 space-y-5">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBBF24]/15 border border-[#FBBF24]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#FBBF24]">
                  ⏳ Pending review
                </span>
                <h2 className="font-display text-xl font-bold text-[#F4F6FC] pt-1">
                  {submittedSnapshot?.ideaPitch || "Idea submitted"}
                </h2>
                <p className="text-xs text-[#9CA6C4]">
                  🛠️ Robotics Lab · Reference: {submittedId}
                </p>
              </div>

              {submittedSnapshot && (
                <div className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-4 space-y-2 text-sm">
                  <p className="text-[#E8ECFA] leading-relaxed">
                    <strong className="text-[#F4F6FC]">Problem:</strong> {submittedSnapshot.problemStatement}
                  </p>
                  <p className="text-[#B8C0DC] text-xs leading-relaxed">
                    <strong className="text-[#F4F6FC]">How it works:</strong> {submittedSnapshot.howItWorks}
                  </p>
                  <p className="text-[#B8C0DC] text-xs">
                    <strong className="text-[#F4F6FC]">Hardware:</strong> {submittedSnapshot.roughHardware}
                  </p>
                  {submittedSnapshot.tinkercadUrl && (
                    <a
                      href={submittedSnapshot.tinkercadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E81CFF] hover:underline"
                    >
                      Open on Tinkercad
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              <p className="text-sm text-[#A8B0C8] leading-relaxed">
                Saved to Firestore! Check <strong className="text-[#F4F6FC]">My Submissions</strong> in your dashboard (or below on this page) for Mentor feedback, status updates, and SynapStars once approved.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/home#my-submissions" className="btn-primary">
                  Open Dashboard → My Submissions
                </Link>
                <button type="button" onClick={resetForm} className="btn-secondary">
                  Pitch another
                </button>
              </div>
            </StudioCard>
          ) : (
            <StudioCard accent="magenta" lift={false}>
              <form
                onSubmit={handleSubmit}
                className="p-6 sm:p-8 space-y-5"
                noValidate
              >
              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border-l-2 border-rose-400 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-200"
                >
                  {submitError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="s-pitch" className="block text-sm font-medium text-[#F3F4F6]">
                  Idea pitch
                </label>
                <input
                  id="s-pitch"
                  type="text"
                  value={ideaPitch}
                  onChange={(e) => setIdeaPitch(e.target.value)}
                  placeholder="Short name or one-line pitch"
                  className="surface-input"
                  required
                />
                {fieldErrors.ideaPitch && (
                  <p className="text-xs text-rose-300">{fieldErrors.ideaPitch}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-problem" className="block text-sm font-medium text-[#F3F4F6]">
                  Problem statement
                </label>
                <textarea
                  id="s-problem"
                  rows={3}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="What problem does this build solve?"
                  className="surface-input resize-y"
                  required
                />
                {fieldErrors.problemStatement && (
                  <p className="text-xs text-rose-300">{fieldErrors.problemStatement}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-how" className="block text-sm font-medium text-[#F3F4F6]">
                  How it works
                </label>
                <textarea
                  id="s-how"
                  rows={4}
                  value={howItWorks}
                  onChange={(e) => setHowItWorks(e.target.value)}
                  placeholder="Explain simply how the hardware, sensors, and logic fit together."
                  className="surface-input resize-y"
                  required
                />
                {fieldErrors.howItWorks && (
                  <p className="text-xs text-rose-300">{fieldErrors.howItWorks}</p>
                )}
              </div>

              <div className="rounded-lg border border-white/[0.1] bg-[#0B0D12]/60 p-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="s-tinkercad" className="text-sm font-medium text-[#F3F4F6]">
                    Tinkercad link
                  </label>
                  <span className="text-xs text-[#788096]">Optional</span>
                </div>
                <p className="text-xs text-[#A1A7B8]">
                  Paste a public link from tinkercad.com to preview your circuit
                  or 3D design inline.
                </p>
                <input
                  id="s-tinkercad"
                  type="url"
                  value={tinkercadUrl}
                  onChange={(e) => setTinkercadUrl(e.target.value)}
                  placeholder="https://www.tinkercad.com/things/..."
                  className="surface-input"
                />
                {fieldErrors.tinkercadUrl && (
                  <p className="text-xs text-rose-300">{fieldErrors.tinkercadUrl}</p>
                )}
                {tinkercadUrl.trim() && (
                  <TinkercadPreview url={tinkercadUrl} title={ideaPitch || "Tinkercad preview"} />
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-hardware" className="block text-sm font-medium text-[#F3F4F6]">
                  Rough hardware list
                </label>
                <textarea
                  id="s-hardware"
                  rows={3}
                  value={roughHardware}
                  onChange={(e) => setRoughHardware(e.target.value)}
                  placeholder="ESP32, Arduino, sensors, motors, frame, battery..."
                  className="surface-input resize-y"
                  required
                />
                {fieldErrors.roughHardware && (
                  <p className="text-xs text-rose-300">{fieldErrors.roughHardware}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-fund" className="block text-sm font-medium text-[#F3F4F6]">
                  Estimated budget or parts needed{" "}
                  <span className="text-xs font-normal text-[#788096]">(optional)</span>
                </label>
                <textarea
                  id="s-fund"
                  rows={2}
                  value={requiredFund}
                  onChange={(e) => setRequiredFund(e.target.value)}
                  placeholder="Rough cost or parts you need help finding"
                  className="surface-input resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                <p className="text-xs text-[#788096]">
                  Only tinkercad.com links are embedded. SynapStars are awarded after approval.
                </p>
                <button type="submit" disabled={submitting} className="btn-primary shrink-0">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Sending..." : "Submit idea 💡"}
                </button>
              </div>
              </form>
            </StudioCard>
          )
        ) : featuredLoading ? (
          <div className="surface-card rounded-2xl p-6 space-y-3 animate-pulse">
            <div className="h-4 w-1/2 rounded bg-white/[0.06]" />
            <div className="h-4 w-full rounded bg-white/[0.04]" />
          </div>
        ) : featured.length === 0 ? (
          <StudioCard accent="magenta" lift={false} className="p-10 text-center space-y-2">
            <p className="text-2xl" aria-hidden="true">🤖</p>
            <p className="text-base font-semibold text-[#F4F6FC]">
              No featured ideas yet
            </p>
            <p className="text-sm text-[#A8B0C8] max-w-md mx-auto">
              Robotics ideas approved and published by Admins will show up here. Got a prototype in mind? Pitch it!
            </p>
          </StudioCard>
        ) : (
          <div className="surface-card rounded-xl divide-y divide-white/[0.08]">
            {featured.map((item) => {
              const p = item.payload;
              const tc = p.tinkercadUrl ? parseTinkercadUrl(p.tinkercadUrl) : null;
              return (
                <article key={item.id} className="p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A7B8]">
                    <span>
                      {item.userName} · {formatShortDate(item.createdAt)}
                    </span>
                    <span className="text-emerald-400 tabular-nums">
                      +{item.starsAwarded} stars
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
                    {p.ideaPitch}
                  </h3>
                  <p className="text-sm text-[#A1A7B8] leading-relaxed">{p.problemStatement}</p>
                  <p className="text-xs text-[#788096]">
                    Hardware: <span className="text-[#A1A7B8]">{p.roughHardware}</span>
                  </p>
                  {tc?.isValid && tc.openUrl && (
                    <a
                      href={tc.openUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-sky-400 hover:underline pt-1"
                    >
                      Open on Tinkercad
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Author-only list so submitted pending ideas stay visible after refresh */}
        {user && (
          <section className="space-y-4 pt-4 border-t border-white/[0.08]">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#F4F6FC]">
                Your Submitted Ideas ({myIdeas.length})
              </h2>
              <Link href="/home#my-submissions" className="text-xs text-[#E81CFF] hover:underline">
                View all in Dashboard
              </Link>
            </div>

            {myIdeasError ? (
              <StudioCard accent="magenta" lift={false} className="p-5 border-rose-400/30 bg-rose-500/[0.08] text-xs text-rose-200">
                Could not load your ideas: {myIdeasError}
              </StudioCard>
            ) : myIdeasLoading ? (
              <StudioCard accent="magenta" lift={false} className="p-5 animate-pulse space-y-2">
                <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
                <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
              </StudioCard>
            ) : myIdeas.length === 0 ? (
              <StudioCard accent="magenta" lift={false} className="p-5 text-sm text-[#A8B0C8]">
                You haven&apos;t pitched any Robotics Lab ideas yet.
              </StudioCard>
            ) : (
              <StudioCard accent="magenta" lift={false} className="divide-y divide-white/[0.08]">
                {myIdeas.map((item) => (
                  <article key={item.id} className="p-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#9CA6C4]">
                        🛠️ Robotics Lab · {formatShortDate(item.createdAt)}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          item.status === "approved"
                            ? "text-[#34D399]"
                            : item.status === "needs_revision"
                              ? "text-rose-300"
                              : "text-[#FBBF24]"
                        )}
                      >
                        {item.status === "approved"
                          ? `✅ Approved (+${item.starsAwarded} stars)`
                          : item.status === "needs_revision"
                            ? "Changes requested"
                            : "⏳ Pending review"}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#F4F6FC]">
                      {item.payload.ideaPitch}
                    </h3>
                    <p className="text-xs text-[#A8B0C8] leading-relaxed">
                      {item.payload.problemStatement}
                    </p>
                    <p className="text-xs text-[#788096]">
                      Hardware: <span className="text-[#B8C0DC]">{item.payload.roughHardware}</span>
                    </p>
                    {item.feedback && (
                      <p className="text-xs text-[#E8ECFA] pt-1">
                        <strong>Team note:</strong> {item.feedback}
                      </p>
                    )}
                  </article>
                ))}
              </StudioCard>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
