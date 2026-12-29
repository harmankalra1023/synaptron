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
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { RESEARCH_STATUS_OPTIONS, unchartedSchema } from "@/lib/validation";
import type {
  ResearchStatusOption,
  SubmissionDoc,
  UnchartedPayload,
} from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function UnchartedPage() {
  const { isConfigured, user, profile, getIdToken } = useAuth();

  const [activeTab, setActiveTab] = useState<"submit" | "showcase">("submit");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coAuthors, setCoAuthors] = useState("");
  const [date, setDate] = useState(todayISO);
  const [researchStatus, setResearchStatus] =
    useState<ResearchStatusOption>("In Progress");
  const [summary, setSummary] = useState("");
  const [link, setLink] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const [showcase, setShowcase] = useState<SubmissionDoc<UnchartedPayload>[]>([]);
  const [showcaseLoading, setShowcaseLoading] = useState(true);

  useEffect(() => {
    if (!author && (profile?.displayName || user?.displayName)) {
      setAuthor(profile?.displayName || user?.displayName || "");
    }
  }, [profile?.displayName, user?.displayName, author]);

  useEffect(() => {
    const services = getFirebaseClient();
    if (!services) {
      setShowcaseLoading(false);
      return;
    }

    const q = query(
      collection(services.db, "submissions"),
      where("type", "==", "uncharted"),
      where("published", "==", true),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SubmissionDoc<UnchartedPayload>, "id">),
        }));
        setShowcase(docs);
        setShowcaseLoading(false);
      },
      (err) => {
        console.warn("[Uncharted] showcase listener warning:", err.message);
        setShowcaseLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const resetForm = () => {
    setTitle("");
    setAuthor(profile?.displayName || user?.displayName || "");
    setCoAuthors("");
    setDate(todayISO());
    setResearchStatus("In Progress");
    setSummary("");
    setLink("");
    setFieldErrors({});
    setSubmitError(null);
    setSubmittedId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = unchartedSchema.safeParse({
      title,
      author,
      coAuthors,
      date,
      researchStatus,
      summary,
      link,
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
        "You're in preview mode right now. Connect Firebase in .env.local to actually send your paper for review."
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
          type: "uncharted",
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
            Uncharted
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary max-w-xl leading-relaxed">
            Share your research papers, ongoing projects, or early ideas with
            the club. Approved work earns SynapStars.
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
            Share your research
            {activeTab === "submit" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-cyan-synapse" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("showcase")}
            className={cn(
              "relative pb-3 text-sm font-medium transition",
              activeTab === "showcase"
                ? "text-ink-primary"
                : "text-[#8C96B8] hover:text-ink-primary"
            )}
          >
            Published papers{" "}
            {showcase.length > 0 && (
              <span className="text-xs text-[#8C96B8] ml-1 tabular-nums">
                ({showcase.length})
              </span>
            )}
            {activeTab === "showcase" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-cyan-synapse" />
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
                  Share another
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="u-title" className="block text-sm font-medium text-ink-primary">
                    Title of your research
                  </label>
                  <input
                    id="u-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What's your paper or study called?"
                    className="synapse-input"
                    required
                  />
                  {fieldErrors.title && (
                    <p className="text-xs text-rose-300">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-author" className="block text-sm font-medium text-ink-primary">
                    Author
                  </label>
                  <input
                    id="u-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Your name"
                    className="synapse-input"
                    required
                  />
                  {fieldErrors.author && (
                    <p className="text-xs text-rose-300">{fieldErrors.author}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-coauthors" className="block text-sm font-medium text-ink-primary">
                    Co-author(s){" "}
                    <span className="text-xs font-normal text-[#8C96B8]">(if any)</span>
                  </label>
                  <input
                    id="u-coauthors"
                    type="text"
                    value={coAuthors}
                    onChange={(e) => setCoAuthors(e.target.value)}
                    placeholder="Anyone else who worked on it?"
                    className="synapse-input"
                  />
                  {fieldErrors.coAuthors && (
                    <p className="text-xs text-rose-300">{fieldErrors.coAuthors}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-date" className="block text-sm font-medium text-ink-primary">
                    Date
                  </label>
                  <input
                    id="u-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="synapse-input [color-scheme:dark]"
                    required
                  />
                  {fieldErrors.date && (
                    <p className="text-xs text-rose-300">{fieldErrors.date}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-status" className="block text-sm font-medium text-ink-primary">
                    Status
                  </label>
                  <select
                    id="u-status"
                    value={researchStatus}
                    onChange={(e) =>
                      setResearchStatus(e.target.value as ResearchStatusOption)
                    }
                    className="synapse-input"
                    required
                  >
                    {RESEARCH_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} className="bg-navy-900">
                        {opt}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.researchStatus && (
                    <p className="text-xs text-rose-300">{fieldErrors.researchStatus}</p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="u-summary" className="block text-sm font-medium text-ink-primary">
                      Short summary
                    </label>
                    <span
                      className={cn(
                        "text-xs tabular-nums",
                        summary.length > 1000 ? "text-rose-300" : "text-[#8C96B8]"
                      )}
                    >
                      {summary.length} / 1000
                    </span>
                  </div>
                  <textarea
                    id="u-summary"
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="In a few lines, what did you explore or find?"
                    className="synapse-input resize-y"
                    required
                  />
                  {fieldErrors.summary && (
                    <p className="text-xs text-rose-300">{fieldErrors.summary}</p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="u-link" className="block text-sm font-medium text-ink-primary">
                    Link to your work
                  </label>
                  <input
                    id="u-link"
                    type="url"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="Paste a Google Drive PDF, GitHub, or paper link"
                    className="synapse-input"
                    required
                  />
                  {fieldErrors.link && (
                    <p className="text-xs text-rose-300">{fieldErrors.link}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                <p className="text-xs text-[#9AA4C7]">
                  The team will check your work and add SynapStars once approved.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-synapse shrink-0"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Sending…" : "Send research"}
                </button>
              </div>
            </form>
          )
        ) : (
          <section>
            {showcaseLoading ? (
              <p className="py-10 text-center text-sm text-ink-secondary">
                Loading papers…
              </p>
            ) : showcase.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <p className="font-display text-lg font-medium text-ink-primary">
                  No published papers yet
                </p>
                <p className="text-sm text-ink-secondary max-w-md mx-auto">
                  Papers approved and featured by the team will show up here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                {showcase.map((item) => {
                  const p = item.payload;
                  return (
                    <article key={item.id} className="py-6 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9AA4C7]">
                        <span className="text-cyan-synapse font-medium">
                          {p.researchStatus}
                        </span>
                        <span className="text-emerald-300 tabular-nums font-medium">
                          +{item.starsAwarded} stars
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-ink-primary">
                        {p.title}
                      </h3>
                      <p className="text-xs text-[#9AA4C7]">
                        By {p.author}
                        {p.coAuthors ? ` & ${p.coAuthors}` : ""} ·{" "}
                        {formatShortDate(p.date)}
                      </p>
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {p.summary}
                      </p>
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-cyan-synapse hover:underline pt-1"
                      >
                        Read paper
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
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
