"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Loader2, Pencil, Search, Trash2 } from "lucide-react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { TinkercadPreview } from "@/components/TinkercadPreview";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import type {
  ClubEvent,
  EventCategory,
  SkunkworksPayload,
  SubmissionDoc,
  SubmissionStatus,
  UnchartedPayload,
  UserProfile,
} from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

type AdminTab = "queue" | "members" | "events";

const STAR_CHIPS = [5, 10, 20, 50];

const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  college_hackathon: "College Hackathon (Arena)",
  national_hackathon: "National Hackathon (Arena)",
  club_event: "Club Event (Beacon)",
};

function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: "success" | "error"; message: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={cn(
        "fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border bg-[#07061e]/95 px-4 py-3 text-xs shadow-2xl backdrop-blur-xl flex items-start gap-3",
        toast.type === "success"
          ? "border-emerald-400/40 text-emerald-200"
          : "border-rose-400/40 text-rose-200"
      )}
    >
      <span className="flex-1 leading-relaxed">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="opacity-70 hover:opacity-100 shrink-0 font-medium"
      >
        Dismiss
      </button>
    </div>
  );
}

function SubmissionReviewCard({
  submission,
  userStars,
  onReview,
}: {
  submission: SubmissionDoc;
  userStars: number;
  onReview: (
    submissionId: string,
    action: "approve" | "needs_revision",
    starsAwarded: number,
    published: boolean,
    feedback: string
  ) => Promise<void>;
}) {
  const [stars, setStars] = useState<number>(
    submission.starsAwarded > 0 ? submission.starsAwarded : 10
  );
  const [published, setPublished] = useState<boolean>(Boolean(submission.published));
  const [feedback, setFeedback] = useState<string>(submission.feedback || "");
  const [busyAction, setBusyAction] = useState<"approve" | "needs_revision" | null>(
    null
  );

  useEffect(() => {
    setStars(submission.starsAwarded > 0 ? submission.starsAwarded : 10);
    setPublished(Boolean(submission.published));
    setFeedback(submission.feedback || "");
  }, [submission.id, submission.starsAwarded, submission.published, submission.feedback]);

  const isUncharted = submission.type === "uncharted";
  const u = submission.payload as UnchartedPayload;
  const s = submission.payload as SkunkworksPayload;

  const trigger = async (action: "approve" | "needs_revision") => {
    setBusyAction(action);
    try {
      await onReview(
        submission.id,
        action,
        action === "approve" ? Math.max(0, Math.min(500, Math.round(stars || 0))) : 0,
        action === "approve" ? published : false,
        feedback.trim()
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article className="frost-surface rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#9AA4C7]">
            <span className={isUncharted ? "text-cyan-synapse font-medium" : "text-[#E040FB] font-medium"}>
              {isUncharted ? "Uncharted" : "Skunkworks"}
            </span>
            <span>·</span>
            {submission.status === "pending" && (
              <span className="text-amber-300">Waiting</span>
            )}
            {submission.status === "approved" && (
              <span className="text-emerald-300 tabular-nums">
                Approved · +{submission.starsAwarded} stars
              </span>
            )}
            {submission.status === "needs_revision" && (
              <span className="text-rose-300">Changes requested</span>
            )}
            {submission.published && (
              <>
                <span>·</span>
                <span className="text-cyan-synapse">Public</span>
              </>
            )}
            <span>·</span>
            <span>{formatShortDate(submission.createdAt)}</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-semibold text-ink-primary">
            {isUncharted ? u.title : s.ideaPitch}
          </h3>
        </div>

        <div className="text-left sm:text-right text-xs space-y-0.5 shrink-0">
          <p className="text-ink-primary font-medium">{submission.userName}</p>
          <p className="text-[#9AA4C7]">{submission.userEmail}</p>
          <p className="text-cyan-synapse tabular-nums">
            {userStars} {userStars === 1 ? "star" : "stars"} total
          </p>
        </div>
      </div>

      <div className="px-6 py-5 space-y-4 text-sm">
        {isUncharted ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-[#8C96B8] mb-0.5">Author</dt>
              <dd className="text-ink-primary">{u.author}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8C96B8] mb-0.5">Co-author(s)</dt>
              <dd className="text-ink-secondary">{u.coAuthors || "None"}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8C96B8] mb-0.5">Date</dt>
              <dd className="text-ink-primary">{u.date}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8C96B8] mb-0.5">Status</dt>
              <dd className="text-ink-primary">{u.researchStatus}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#8C96B8] mb-0.5">Summary</dt>
              <dd className="text-ink-secondary whitespace-pre-line leading-relaxed">
                {u.summary}
              </dd>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
              <span className="text-xs text-[#8C96B8] truncate max-w-md">
                {u.link}
              </span>
              <a
                href={u.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-synapse hover:underline shrink-0"
              >
                Open link
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </dl>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-[#8C96B8] mb-0.5">Problem</p>
              <p className="text-ink-secondary whitespace-pre-line leading-relaxed">
                {s.problemStatement}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8C96B8] mb-0.5">How it works</p>
              <p className="text-ink-secondary whitespace-pre-line leading-relaxed">
                {s.howItWorks}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.06]">
              <div>
                <p className="text-xs text-[#8C96B8] mb-0.5">Hardware</p>
                <p className="text-ink-secondary whitespace-pre-line">
                  {s.roughHardware}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8C96B8] mb-0.5">Budget / parts needed</p>
                <p className="text-ink-secondary whitespace-pre-line">
                  {s.requiredFund || "None mentioned"}
                </p>
              </div>
            </div>
            {s.tinkercadUrl && (
              <TinkercadPreview
                url={s.tinkercadUrl}
                title={`Tinkercad — ${s.ideaPitch}`}
                compact
              />
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-4 border-t border-white/[0.08] bg-navy-950/45 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-1.5">
            <label className="text-xs font-medium text-ink-secondary block">
              Give SynapStars (0–500)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="number"
                min={0}
                max={500}
                value={stars}
                onChange={(e) => setStars(Number(e.target.value))}
                className="synapse-input w-20 py-1.5 text-center tabular-nums font-semibold"
              />
              {STAR_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setStars(chip)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    stars === chip
                      ? "border-cyan-synapse text-cyan-synapse bg-cyan-synapse/10"
                      : "border-white/[0.12] text-[#9AA4C7] hover:text-ink-primary"
                  )}
                >
                  +{chip}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-1.5">
            <label className="text-xs font-medium text-ink-secondary block">
              Note for student (optional)
            </label>
            <input
              type="text"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Nice build! Or share what to improve…"
              className="synapse-input py-1.5"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
          <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#00D9FF]"
            />
            Show publicly on the club page
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => trigger("needs_revision")}
              className="btn-ghost text-xs py-2 px-3.5 border-rose-400/30 text-rose-200 hover:bg-rose-500/10"
            >
              {busyAction === "needs_revision" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Ask for changes
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => trigger("approve")}
              className="btn-synapse text-xs py-2 px-4"
            >
              {busyAction === "approve" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Approve &amp; give stars
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function AdminConsoleInner() {
  const searchParams = useSearchParams();
  const { isAdmin, loading, getIdToken, allowedDomain } = useAuth();

  const initialTab = (searchParams.get("tab") as AdminTab) || "queue";
  const [activeTab, setActiveTab] = useState<AdminTab>(
    ["queue", "members", "events"].includes(initialTab) ? initialTab : "queue"
  );
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [submissions, setSubmissions] = useState<SubmissionDoc[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | SubmissionStatus>("pending");
  const [typeFilter, setTypeFilter] = useState<"all" | "uncharted" | "skunkworks">("all");

  const [members, setMembers] = useState<UserProfile[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [adjustingUid, setAdjustingUid] = useState<string | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(5);
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustBusy, setAdjustBusy] = useState(false);

  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evCategory, setEvCategory] = useState<EventCategory>("club_event");
  const [evTitle, setEvTitle] = useState("");
  const [evDateRange, setEvDateRange] = useState("");
  const [evLocationMode, setEvLocationMode] = useState("");
  const [evDescription, setEvDescription] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [evBusy, setEvBusy] = useState(false);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const services = getFirebaseClient();
    if (!services) return;

    const subsQ = query(
      collection(services.db, "submissions"),
      orderBy("createdAt", "desc")
    );
    const unsubSubs = onSnapshot(
      subsQ,
      (snap) => {
        setSubmissions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SubmissionDoc, "id">),
          }))
        );
        setSubsLoading(false);
      },
      (err) => {
        console.warn("[Admin] submissions listener warning:", err.message);
        setSubsLoading(false);
      }
    );

    const eventsQ = query(
      collection(services.db, "events"),
      orderBy("createdAt", "desc")
    );
    const unsubEvents = onSnapshot(
      eventsQ,
      (snap) => {
        setEvents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClubEvent, "id">),
          }))
        );
      },
      (err) => {
        console.warn("[Admin] events listener warning:", err.message);
      }
    );

    return () => {
      unsubSubs();
      unsubEvents();
    };
  }, [isAdmin]);

  const fetchMembers = useCallback(async () => {
    if (!isAdmin) return;
    setMembersLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.users)) {
        setMembers(data.users as UserProfile[]);
      }
    } finally {
      setMembersLoading(false);
    }
  }, [isAdmin, getIdToken]);

  useEffect(() => {
    if (isAdmin) fetchMembers();
  }, [isAdmin, fetchMembers]);

  const memberStarMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) map.set(m.uid, m.synapStars);
    return map;
  }, [members]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      if (statusFilter !== "all" && sub.status !== statusFilter) return false;
      if (typeFilter !== "all" && sub.type !== typeFilter) return false;
      return true;
    });
  }, [submissions, statusFilter, typeFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.displayName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.uid.toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const handleReview = async (
    submissionId: string,
    action: "approve" | "needs_revision",
    starsAwarded: number,
    published: boolean,
    feedback: string
  ) => {
    const token = await getIdToken();
    if (!token) {
      showToast("error", "You were signed out. Please sign in again.");
      return;
    }

    const res = await fetch("/api/admin/review", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        submissionId,
        action,
        starsAwarded,
        published,
        feedback,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast("error", data.error || "Couldn't save your review.");
      return;
    }

    if (action === "approve") {
      showToast(
        "success",
        `Awarded +${data.result?.starsAwarded ?? starsAwarded} SynapStars to ${data.result?.userName || "member"}`
      );
    } else {
      showToast(
        "success",
        `Asked ${data.result?.userName || "member"} for changes`
      );
    }
    fetchMembers();
  };

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingUid) return;
    setAdjustBusy(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch("/api/admin/stars", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: adjustingUid,
          delta: Math.round(adjustDelta),
          reason: adjustReason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast("error", data.error || "Couldn't update stars.");
        return;
      }
      const d = data.result?.appliedDelta ?? adjustDelta;
      showToast(
        "success",
        `Updated ${d >= 0 ? `+${d}` : d} stars for ${data.result?.displayName || "member"}`
      );
      setAdjustingUid(null);
      setAdjustDelta(5);
      setAdjustReason("");
      fetchMembers();
    } finally {
      setAdjustBusy(false);
    }
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setEvCategory("club_event");
    setEvTitle("");
    setEvDateRange("");
    setEvLocationMode("");
    setEvDescription("");
    setEvUrl("");
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEvBusy(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const payload = {
        category: evCategory,
        title: evTitle.trim(),
        dateRange: evDateRange.trim(),
        locationMode: evLocationMode.trim(),
        description: evDescription.trim(),
        url: evUrl.trim(),
      };
      const res = await fetch("/api/admin/events", {
        method: editingEventId ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(editingEventId ? { id: editingEventId, ...payload } : payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast("error", data.error || "Couldn't save event.");
        return;
      }
      showToast("success", editingEventId ? "Event updated." : "Event posted.");
      resetEventForm();
    } finally {
      setEvBusy(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/events?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast("success", "Event removed.");
      if (editingEventId === id) resetEventForm();
    } else {
      showToast("error", "Couldn't remove event.");
    }
  };

  const startEditEvent = (ev: ClubEvent) => {
    setEditingEventId(ev.id);
    setEvCategory(ev.category);
    setEvTitle(ev.title);
    setEvDateRange(ev.dateRange);
    setEvLocationMode(ev.locationMode);
    setEvDescription(ev.description);
    setEvUrl(ev.url || "");
  };

  if (!loading && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-16">
        <div className="frost-surface rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-ink-primary">
            Access restricted
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Only the club owner account can review submissions, award
            SynapStars, or post Arena and Beacon events. (HTTP 403)
          </p>
          <div className="pt-2">
            <Link href="/home" className="btn-ghost text-xs">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingTotal = submissions.filter((s) => s.status === "pending").length;

  return (
    <div className="space-y-8">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            Admin
          </h1>
          <p className="text-sm text-ink-secondary">
            Review student work, award SynapStars, and post upcoming events.
          </p>
        </div>

        {!allowedDomain && (
          <div className="rounded-lg border-l-2 border-amber-400 pl-3 py-1 text-xs text-amber-200 max-w-xs">
            Any Google account can sign in right now. Set{" "}
            <code>NEXT_PUBLIC_ALLOWED_COLLEGE_DOMAIN</code> before launch.
          </div>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-6 border-b border-white/[0.08]">
        {(
          [
            { id: "queue", label: "Submissions", count: pendingTotal },
            { id: "members", label: "Members", count: members.length },
            { id: "events", label: "Events", count: events.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "relative pb-3 text-sm font-medium transition whitespace-nowrap",
              activeTab === tab.id
                ? "text-ink-primary"
                : "text-[#8C96B8] hover:text-ink-primary"
            )}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className="ml-1.5 text-xs text-[#8C96B8] tabular-nums">
                ({tab.count})
              </span>
            )}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#E040FB]" />
            )}
          </button>
        ))}
      </div>

      {/* Submissions */}
      {activeTab === "queue" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              {(
                [
                  { id: "pending", label: "Waiting" },
                  { id: "approved", label: "Approved" },
                  { id: "needs_revision", label: "Needs changes" },
                  { id: "all", label: "All" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={cn(
                    "font-medium transition",
                    statusFilter === st.id
                      ? "text-cyan-synapse underline underline-offset-4"
                      : "text-[#8C96B8] hover:text-ink-primary"
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {(["all", "uncharted", "skunkworks"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    "font-medium capitalize transition",
                    typeFilter === t
                      ? "text-[#E040FB] underline underline-offset-4"
                      : "text-[#8C96B8] hover:text-ink-primary"
                  )}
                >
                  {t === "all" ? "Both clubs" : t}
                </button>
              ))}
            </div>
          </div>

          {subsLoading ? (
            <p className="py-10 text-center text-sm text-ink-secondary">Loading…</p>
          ) : filteredSubmissions.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-secondary">
              No submissions match that filter.
            </p>
          ) : (
            <div className="space-y-5">
              {filteredSubmissions.map((sub) => (
                <SubmissionReviewCard
                  key={sub.id}
                  submission={sub}
                  userStars={memberStarMap.get(sub.userId) ?? 0}
                  onReview={handleReview}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Members */}
      {activeTab === "members" && (
        <section className="space-y-5">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-[#6B7499] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="synapse-input pl-9"
            />
          </div>

          {adjustingUid && (
            <form
              onSubmit={handleManualAdjust}
              className="frost-surface rounded-2xl p-5 space-y-4 border-t-2 border-t-[#E040FB]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-ink-primary">
                  Update SynapStars
                </h3>
                <button
                  type="button"
                  onClick={() => setAdjustingUid(null)}
                  className="text-xs text-[#8C96B8] hover:text-ink-primary"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-3 space-y-1">
                  <label className="text-xs text-[#9AA4C7] block">Add or remove</label>
                  <input
                    type="number"
                    min={-500}
                    max={500}
                    value={adjustDelta}
                    onChange={(e) => setAdjustDelta(Number(e.target.value))}
                    className="synapse-input tabular-nums"
                    required
                  />
                </div>
                <div className="sm:col-span-6 space-y-1">
                  <label className="text-xs text-[#9AA4C7] block">Reason</label>
                  <input
                    type="text"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g., Helped run the Arduino workshop"
                    className="synapse-input"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={adjustBusy || adjustDelta === 0 || adjustReason.trim().length < 3}
                    className="btn-synapse w-full text-xs py-2.5"
                  >
                    {adjustBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="frost-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] text-xs text-[#8C96B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium text-right">Submissions</th>
                    <th className="px-4 py-3 font-medium text-right">Stars</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {membersLoading && members.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-secondary">
                        Loading members…
                      </td>
                    </tr>
                  ) : filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-secondary">
                        No members found.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((m) => (
                      <tr key={m.uid} className="hover:bg-white/[0.02] transition">
                        <td className="px-4 py-3 font-medium text-ink-primary whitespace-nowrap">
                          {m.displayName}
                          {m.role === "admin" && (
                            <span className="ml-2 text-xs text-[#E040FB]">Owner</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-secondary whitespace-nowrap">
                          {m.email}
                        </td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[#9AA4C7]">
                          {m.submissionCount ?? 0}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-cyan-synapse whitespace-nowrap">
                          {m.synapStars}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustingUid(m.uid);
                              setAdjustDelta(5);
                              setAdjustReason("");
                            }}
                            className="text-xs text-ink-secondary hover:text-cyan-synapse transition"
                          >
                            Edit stars
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Events */}
      {activeTab === "events" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveEvent}
            className="lg:col-span-5 frost-surface rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="text-sm font-semibold text-ink-primary">
                {editingEventId ? "Edit event" : "Post an event"}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="text-xs text-[#8C96B8] hover:text-ink-primary"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#9AA4C7] block">Where should it show?</label>
              <select
                value={evCategory}
                onChange={(e) => setEvCategory(e.target.value as EventCategory)}
                className="synapse-input"
              >
                <option value="club_event" className="bg-navy-900">
                  Club Event (Beacon)
                </option>
                <option value="college_hackathon" className="bg-navy-900">
                  College Hackathon (Arena)
                </option>
                <option value="national_hackathon" className="bg-navy-900">
                  National Hackathon (Arena)
                </option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#9AA4C7] block">Title</label>
              <input
                type="text"
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Event or hackathon name"
                className="synapse-input"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#9AA4C7] block">Date</label>
                <input
                  type="text"
                  value={evDateRange}
                  onChange={(e) => setEvDateRange(e.target.value)}
                  placeholder="e.g., 14–16 Feb"
                  className="synapse-input"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#9AA4C7] block">Place / mode</label>
                <input
                  type="text"
                  value={evLocationMode}
                  onChange={(e) => setEvLocationMode(e.target.value)}
                  placeholder="e.g., Robotics lab"
                  className="synapse-input"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#9AA4C7] block">Short note</label>
              <textarea
                rows={3}
                value={evDescription}
                onChange={(e) => setEvDescription(e.target.value)}
                placeholder="What are we doing or building?"
                className="synapse-input resize-y"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#9AA4C7] block">Link (optional)</label>
              <input
                type="url"
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="https://..."
                className="synapse-input"
              />
            </div>

            <button type="submit" disabled={evBusy} className="btn-synapse w-full">
              {evBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingEventId ? "Save changes" : "Post event"}
            </button>
          </form>

          <div className="lg:col-span-7">
            {events.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-secondary">
                No events posted yet.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-cyan-synapse font-medium">
                        {EVENT_CATEGORY_LABELS[ev.category]}
                      </p>
                      <h3 className="font-display text-base font-semibold text-ink-primary">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#9AA4C7]">
                        {ev.dateRange} · {ev.locationMode}
                      </p>
                      <p className="text-sm text-ink-secondary pt-0.5">{ev.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditEvent(ev)}
                        className="rounded-lg border border-white/[0.12] p-2 text-[#9AA4C7] hover:text-ink-primary transition"
                        aria-label={`Edit ${ev.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="rounded-lg border border-white/[0.12] p-2 text-[#9AA4C7] hover:text-rose-300 hover:border-rose-400/30 transition"
                        aria-label={`Delete ${ev.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <p className="py-10 text-center text-sm text-ink-secondary">
            Loading admin…
          </p>
        }
      >
        <AdminConsoleInner />
      </Suspense>
    </AppShell>
  );
}
