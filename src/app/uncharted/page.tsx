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
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { RESEARCH_STATUS_OPTIONS, unchartedSchema } from "@/lib/validation";
import type {
  ResearchStatusOption,
  SubmissionDoc,
  UnchartedPayload,
} from "@/lib/types";
import { cn, formatShortDate, sortByCreatedDesc } from "@/lib/utils";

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
  const [submittedSnapshot, setSubmittedSnapshot] = useState<UnchartedPayload | null>(null);

  const [showcase, setShowcase] = useState<SubmissionDoc<UnchartedPayload>[]>([]);
  const [showcaseLoading, setShowcaseLoading] = useState(true);

  const [myIdeas, setMyIdeas] = useState<SubmissionDoc<UnchartedPayload>[]>([]);
  const [myIdeasLoading, setMyIdeasLoading] = useState(true);
  const [myIdeasError, setMyIdeasError] = useState<string | null>(null);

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
      where("published", "==", true)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SubmissionDoc<UnchartedPayload>, "id">),
        }));
        setShowcase(sortByCreatedDesc(docs));
        setShowcaseLoading(false);
      },
      (err) => {
        console.error("[uncharted] Failed loading published papers:", err);
        setShowcaseLoading(false);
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
            ...(d.data() as Omit<SubmissionDoc<UnchartedPayload>, "id">),
          }))
          .filter((d) => d.type === "uncharted");
        setMyIdeas(sortByCreatedDesc(docs));
        setMyIdeasError(null);
        setMyIdeasLoading(false);
      },
      (err) => {
        console.error("[uncharted] Failed loading your submissions:", err);
        setMyIdeasError(err.message || "Could not load your submitted papers.");
        setMyIdeasLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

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
    setSubmittedSnapshot(null);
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

    if (!isConfigured || !user) {
      setSubmitError(
        isConfigured
          ? "Please sign in with your college email before submitting."
          : "You are in preview mode. Connect Firebase to send submissions for review."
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
          type: "uncharted",
          payload: parsed.data,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || "Could not send your submission. Please try again.");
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
            <span aria-hidden="true">🔭</span>
            <span>Uncharted</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A8B0C8] max-w-2xl">
            Deep dives, research papers, and rabbit-hole explorations written by students.
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("submit")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium border transition",
              activeTab === "submit"
                ? "border-[#00F2FE]/50 bg-[#00F2FE]/12 text-[#F4F6FC] shadow-[0_0_20px_rgba(0,242,254,0.18)]"
                : "border-white/[0.09] bg-white/[0.03] text-[#A8B0C8] hover:text-[#F4F6FC] hover:border-white/[0.2]"
            )}
          >
            ✍️ Submit research
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("showcase")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium border transition",
              activeTab === "showcase"
                ? "border-[#00F2FE]/50 bg-[#00F2FE]/12 text-[#F4F6FC] shadow-[0_0_20px_rgba(0,242,254,0.18)]"
                : "border-white/[0.09] bg-white/[0.03] text-[#A8B0C8] hover:text-[#F4F6FC] hover:border-white/[0.2]"
            )}
          >
            📚 Published ({showcase.length})
          </button>
        </div>

        {activeTab === "submit" ? (
          submittedId ? (
            <StudioCard accent="cyan" lift={false} className="p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBBF24]/15 border border-[#FBBF24]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#FBBF24]">
                    ⏳ Pending review
                  </span>
                  <h2 className="font-display text-xl font-bold text-[#F4F6FC] pt-1">
                    {submittedSnapshot?.title || "Research submitted"}
                  </h2>
                  <p className="text-xs text-[#9CA6C4]">
                    🔭 Uncharted · Reference: {submittedId}
                  </p>
                </div>
              </div>

              {submittedSnapshot && (
                <div className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-4 space-y-2 text-sm">
                  <p className="text-xs text-[#A8B0C8]">
                    <strong className="text-[#F4F6FC]">Author:</strong> {submittedSnapshot.author}
                    {submittedSnapshot.coAuthors ? `, ${submittedSnapshot.coAuthors}` : ""} ·{" "}
                    <strong className="text-[#F4F6FC]">Stage:</strong> {submittedSnapshot.researchStatus}
                  </p>
                  <p className="text-[#E8ECFA] leading-relaxed">{submittedSnapshot.summary}</p>
                  <a
                    href={submittedSnapshot.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#00F2FE] hover:underline"
                  >
                    {submittedSnapshot.link}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              )}

              <p className="text-sm text-[#A8B0C8] leading-relaxed">
                Saved to Firestore! Check <strong className="text-[#F4F6FC]">My Submissions</strong> in your dashboard (or below on this page) for Mentor comments, status updates, and SynapStars once approved.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/home#my-submissions" className="btn-primary">
                  Open Dashboard → My Submissions
                </Link>
                <button type="button" onClick={resetForm} className="btn-secondary">
                  Submit another
                </button>
              </div>
            </StudioCard>
          ) : (
            <StudioCard accent="cyan" lift={false}>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="u-title" className="block text-sm font-medium text-[#F3F4F6]">
                    Title
                  </label>
                  <input
                    id="u-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What is your research or exploration about?"
                    className="surface-input"
                    required
                  />
                  {fieldErrors.title && (
                    <p className="text-xs text-rose-300">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-author" className="block text-sm font-medium text-[#F3F4F6]">
                    Author
                  </label>
                  <input
                    id="u-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Your name"
                    className="surface-input"
                    required
                  />
                  {fieldErrors.author && (
                    <p className="text-xs text-rose-300">{fieldErrors.author}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-coauthors" className="block text-sm font-medium text-[#F3F4F6]">
                    Co-author(s) <span className="text-xs font-normal text-[#788096]">(optional)</span>
                  </label>
                  <input
                    id="u-coauthors"
                    type="text"
                    value={coAuthors}
                    onChange={(e) => setCoAuthors(e.target.value)}
                    placeholder="Teammates, if any"
                    className="surface-input"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-date" className="block text-sm font-medium text-[#F3F4F6]">
                    Date
                  </label>
                  <input
                    id="u-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="surface-input [color-scheme:dark]"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="u-status" className="block text-sm font-medium text-[#F3F4F6]">
                    Status
                  </label>
                  <select
                    id="u-status"
                    value={researchStatus}
                    onChange={(e) => setResearchStatus(e.target.value as ResearchStatusOption)}
                    className="surface-input"
                  >
                    {RESEARCH_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} className="bg-[#12151D]">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="u-summary" className="block text-sm font-medium text-[#F3F4F6]">
                      Short summary
                    </label>
                    <span className="text-xs text-[#788096] tabular-nums">
                      {summary.length} / 1000
                    </span>
                  </div>
                  <textarea
                    id="u-summary"
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Summarize what you explored or learned in a few simple lines."
                    className="surface-input resize-y"
                    required
                  />
                  {fieldErrors.summary && (
                    <p className="text-xs text-rose-300">{fieldErrors.summary}</p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="u-link" className="block text-sm font-medium text-[#F3F4F6]">
                    Link
                  </label>
                  <input
                    id="u-link"
                    type="url"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="Google Drive PDF, GitHub repo, or paper URL"
                    className="surface-input"
                    required
                  />
                  {fieldErrors.link && (
                    <p className="text-xs text-rose-300">{fieldErrors.link}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                <p className="text-xs text-[#788096]">
                  Reviewed by Mentors and Admins. SynapStars are awarded after approval.
                </p>
                <button type="submit" disabled={submitting} className="btn-primary shrink-0">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Sending..." : "Submit research ✨"}
                </button>
              </div>
              </form>
            </StudioCard>
          )
        ) : showcaseLoading ? (
          <div className="surface-card rounded-2xl p-6 space-y-3 animate-pulse">
            <div className="h-4 w-1/2 rounded bg-white/[0.06]" />
            <div className="h-4 w-full rounded bg-white/[0.04]" />
          </div>
        ) : showcase.length === 0 ? (
          <StudioCard accent="cyan" lift={false} className="p-10 text-center space-y-2">
            <p className="text-2xl" aria-hidden="true">🔭</p>
            <p className="text-base font-semibold text-[#F4F6FC]">
              No published papers yet
            </p>
            <p className="text-sm text-[#A8B0C8] max-w-md mx-auto">
              Approved submissions that Admins choose to feature will show up here. Be the first to drop one!
            </p>
          </StudioCard>
        ) : (
          <div className="surface-card rounded-xl divide-y divide-white/[0.08]">
            {showcase.map((item) => {
              const p = item.payload;
              return (
                <article key={item.id} className="p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A7B8]">
                    <span>{p.researchStatus}</span>
                    <span className="text-emerald-400 tabular-nums">
                      +{item.starsAwarded} stars
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
                    {p.title}
                  </h3>
                  <p className="text-xs text-[#788096]">
                    {p.author}
                    {p.coAuthors ? `, ${p.coAuthors}` : ""} · {formatShortDate(p.date)}
                  </p>
                  <p className="text-sm text-[#A1A7B8] leading-relaxed">{p.summary}</p>
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-sky-400 hover:underline pt-1"
                  >
                    Open link
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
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
              <Link href="/home#my-submissions" className="text-xs text-[#00F2FE] hover:underline">
                View all in Dashboard
              </Link>
            </div>

            {myIdeasError ? (
              <StudioCard accent="cyan" lift={false} className="p-5 border-rose-400/30 bg-rose-500/[0.08] text-xs text-rose-200">
                Could not load your submissions: {myIdeasError}
              </StudioCard>
            ) : myIdeasLoading ? (
              <StudioCard accent="cyan" lift={false} className="p-5 animate-pulse space-y-2">
                <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
                <div className="h-4 w-2/3 rounded bg-white/[0.04]" />
              </StudioCard>
            ) : myIdeas.length === 0 ? (
              <StudioCard accent="cyan" lift={false} className="p-5 text-sm text-[#A8B0C8]">
                You haven&apos;t submitted any Uncharted research yet.
              </StudioCard>
            ) : (
              <StudioCard accent="cyan" lift={false} className="divide-y divide-white/[0.08]">
                {myIdeas.map((item) => (
                  <article key={item.id} className="p-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#9CA6C4]">
                        {item.payload.researchStatus} · {formatShortDate(item.createdAt)}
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
                      {item.payload.title}
                    </h3>
                    <p className="text-xs text-[#A8B0C8] leading-relaxed">
                      {item.payload.summary}
                    </p>
                    {item.payload.link && (
                      <a
                        href={item.payload.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#00F2FE] hover:underline"
                      >
                        Open link <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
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
