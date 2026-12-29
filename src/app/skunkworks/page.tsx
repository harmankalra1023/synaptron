"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Loader2 } from "lucide-react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { TinkercadPreview } from "@/components/TinkercadPreview";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { parseTinkercadUrl } from "@/lib/tinkercad";
import { skunkworksSchema } from "@/lib/validation";
import type { SkunkworksPayload, SubmissionDoc } from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

export default function SkunkworksPage() {
  const { isConfigured, getIdToken } = useAuth();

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

  const [featured, setFeatured] = useState<SubmissionDoc<SkunkworksPayload>[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setFeaturedLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "submissions"),
      where("type", "==", "skunkworks"),
      where("published", "==", true),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SubmissionDoc<SkunkworksPayload>, "id">),
        }));
        setFeatured(docs);
        setFeaturedLoading(false);
      },
      (err) => {
        console.warn("[Skunkworks] featured listener warning:", err.message);
        setFeaturedLoading(false);
      }
    );

    return () => unsub();
  }, []);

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

    if (!isConfigured) {
      setSubmitError(
        "You're in preview mode right now. Connect Firebase in .env.local to actually send your idea for review."
      );
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setSubmitError("You were signed out. Please sign in again.");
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
        setSubmitError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setSubmittedId(String(data.id || "submitted"));
    } catch {
      setSubmitError("Network issue while sending. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-10 max-w-4xl mx-auto"
      >
        <header className="space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            Skunkworks
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary max-w-xl leading-relaxed">
            Got a bot, drone, rover, or sensor build in mind? Pitch it here. You
            can also drop in a Tinkercad link to show how it looks.
          </p>
        </header>

        {/* Clean tabs */}
        <div className="flex items-center gap-6 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveTab("submit")}
            className={cn(
              "relative pb-3 text-sm font-medium transition",
              activeTab === "submit"
                ? "text-ink-primary"
                : "text-[#8C96B8] hover:text-ink-primary"
            )}
          >
            Pitch an idea
            {activeTab === "submit" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#E040FB]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("featured")}
            className={cn(
              "relative pb-3 text-sm font-medium transition",
              activeTab === "featured"
                ? "text-ink-primary"
                : "text-[#8C96B8] hover:text-ink-primary"
            )}
          >
            Featured ideas{" "}
            {featured.length > 0 && (
              <span className="text-xs text-[#8C96B8] ml-1 tabular-nums">
                ({featured.length})
              </span>
            )}
            {activeTab === "featured" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#E040FB]" />
            )}
          </button>
        </div>

        {activeTab === "submit" ? (
          submittedId ? (
            <div className="frost-surface rounded-2xl p-8 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-ink-primary">
                Got it!
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl">
                Your work is with the Synaptron team. You&apos;ll get your
                SynapStars once we check it.
              </p>
              <p className="text-xs text-[#8C96B8]">Reference: {submittedId}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/home#my-submissions" className="btn-synapse">
                  See status on Home
                </Link>
                <button type="button" onClick={resetForm} className="btn-ghost">
                  Pitch another idea
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="frost-surface rounded-2xl p-6 sm:p-8 space-y-6"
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
                <label htmlFor="s-pitch" className="block text-sm font-medium text-ink-primary">
                  Your idea in one line
                </label>
                <input
                  id="s-pitch"
                  type="text"
                  value={ideaPitch}
                  onChange={(e) => setIdeaPitch(e.target.value)}
                  placeholder="Give your build a short, catchy name or pitch"
                  className="synapse-input"
                  required
                />
                {fieldErrors.ideaPitch && (
                  <p className="text-xs text-rose-300">{fieldErrors.ideaPitch}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-problem" className="block text-sm font-medium text-ink-primary">
                  What problem does it solve?
                </label>
                <textarea
                  id="s-problem"
                  rows={3}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Why should we build this?"
                  className="synapse-input resize-y"
                  required
                />
                {fieldErrors.problemStatement && (
                  <p className="text-xs text-rose-300">{fieldErrors.problemStatement}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-how" className="block text-sm font-medium text-ink-primary">
                  How does it work?
                </label>
                <textarea
                  id="s-how"
                  rows={4}
                  value={howItWorks}
                  onChange={(e) => setHowItWorks(e.target.value)}
                  placeholder="Walk us through how the bot senses, thinks, and moves"
                  className="synapse-input resize-y"
                  required
                />
                {fieldErrors.howItWorks && (
                  <p className="text-xs text-rose-300">{fieldErrors.howItWorks}</p>
                )}
              </div>

              {/* Tinkercad showcase */}
              <div className="rounded-xl border border-cyan-synapse/25 bg-cyan-synapse/[0.04] p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor="s-tinkercad"
                    className="text-sm font-medium text-ink-primary"
                  >
                    ★ Tinkercad project showcase
                  </label>
                  <span className="text-xs text-[#9AA4C7]">Optional</span>
                </div>
                <p className="text-xs text-ink-secondary">
                  Got a circuit or 3D model on Tinkercad? Paste your share link
                  to preview it live right here.
                </p>
                <input
                  id="s-tinkercad"
                  type="url"
                  value={tinkercadUrl}
                  onChange={(e) => setTinkercadUrl(e.target.value)}
                  placeholder="https://www.tinkercad.com/things/..."
                  className="synapse-input"
                />
                {fieldErrors.tinkercadUrl && (
                  <p className="text-xs text-rose-300">{fieldErrors.tinkercadUrl}</p>
                )}

                {tinkercadUrl.trim() && (
                  <TinkercadPreview url={tinkercadUrl} title={ideaPitch || "Tinkercad preview"} />
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-hardware" className="block text-sm font-medium text-ink-primary">
                  Rough hardware list
                </label>
                <textarea
                  id="s-hardware"
                  rows={3}
                  value={roughHardware}
                  onChange={(e) => setRoughHardware(e.target.value)}
                  placeholder="ESP32, ultrasonic sensor, motors, frame, battery — whatever you think you need"
                  className="synapse-input resize-y"
                  required
                />
                {fieldErrors.roughHardware && (
                  <p className="text-xs text-rose-300">{fieldErrors.roughHardware}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="s-fund" className="block text-sm font-medium text-ink-primary">
                  Budget or parts you need help with{" "}
                  <span className="text-xs font-normal text-[#8C96B8]">(optional)</span>
                </label>
                <textarea
                  id="s-fund"
                  rows={2}
                  value={requiredFund}
                  onChange={(e) => setRequiredFund(e.target.value)}
                  placeholder="Rough cost or lab components you're missing"
                  className="synapse-input resize-y"
                />
                {fieldErrors.requiredFund && (
                  <p className="text-xs text-rose-300">{fieldErrors.requiredFund}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                <p className="text-xs text-[#9AA4C7]">
                  The team will review your pitch and award SynapStars once checked.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-synapse shrink-0"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Sending…" : "Send idea"}
                </button>
              </div>
            </form>
          )
        ) : (
          <section>
            {featuredLoading ? (
              <p className="py-10 text-center text-sm text-ink-secondary">
                Loading ideas…
              </p>
            ) : featured.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <p className="font-display text-lg font-medium text-ink-primary">
                  No featured ideas yet
                </p>
                <p className="text-sm text-ink-secondary max-w-md mx-auto">
                  Robotics ideas approved by the team will be shown here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                {featured.map((item) => {
                  const p = item.payload;
                  const tc = p.tinkercadUrl ? parseTinkercadUrl(p.tinkercadUrl) : null;
                  return (
                    <article key={item.id} className="py-6 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#9AA4C7]">
                        <span>
                          {item.userName} · {formatShortDate(item.createdAt)}
                        </span>
                        <span className="text-emerald-300 font-medium tabular-nums">
                          +{item.starsAwarded} stars
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-ink-primary">
                        {p.ideaPitch}
                      </h3>
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {p.problemStatement}
                      </p>
                      <p className="text-xs text-[#9AA4C7]">
                        Hardware: <span className="text-ink-secondary">{p.roughHardware}</span>
                      </p>
                      {tc?.isValid && tc.openUrl && (
                        <a
                          href={tc.openUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-cyan-synapse hover:underline pt-1"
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
          </section>
        )}
      </motion.div>
    </AppShell>
  );
}
