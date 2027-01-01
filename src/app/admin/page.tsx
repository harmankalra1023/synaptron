"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { AppShell } from "@/components/AppShell";
import { TinkercadPreview } from "@/components/TinkercadPreview";
import { useAuth } from "@/components/providers/AuthProvider";
import { getFirebaseClient } from "@/lib/firebase-client";
import { BUILDBOX_TEAM, CORE_TEAM } from "@/lib/team";
import type {
  ClubEvent,
  DoubtDoc,
  EventCategory,
  FaqDoc,
  SkunkworksPayload,
  StarNomination,
  SubmissionDoc,
  SubmissionStatus,
  TeamMember,
  UnchartedPayload,
  UserProfile,
  UserRole,
} from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

type PanelTab =
  | "submissions"
  | "doubts"
  | "nominations"
  | "events"
  | "faqs"
  | "members"
  | "roster";

const STAR_CHIPS = [5, 10, 20, 50];

function Toast({
  toast,
  onClose,
}: {
  toast: { type: "ok" | "err"; msg: string } | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={cn(
        "fixed bottom-5 left-5 z-50 max-w-sm rounded-lg border bg-[#12151D] px-4 py-3 text-xs shadow-2xl flex items-center gap-3",
        toast.type === "ok"
          ? "border-emerald-400/40 text-emerald-200"
          : "border-rose-400/40 text-rose-200"
      )}
    >
      <span className="flex-1">{toast.msg}</span>
      <button type="button" onClick={onClose} className="opacity-70 hover:opacity-100">
        Close
      </button>
    </div>
  );
}

function SubmissionCard({
  sub,
  userStars,
  isAdmin,
  onAdminReview,
  onMentorFeedback,
  onDelete,
}: {
  sub: SubmissionDoc;
  userStars: number;
  isAdmin: boolean;
  onAdminReview: (
    id: string,
    action: "approve" | "needs_revision",
    stars: number,
    published: boolean,
    feedback: string
  ) => Promise<void>;
  onMentorFeedback: (
    id: string,
    comment: string,
    flaggedForAdmin?: boolean
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [stars, setStars] = useState(sub.starsAwarded > 0 ? sub.starsAwarded : 10);
  const [published, setPublished] = useState(Boolean(sub.published));
  const [feedback, setFeedback] = useState(sub.feedback || "");
  const [mentorNote, setMentorNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStars(sub.starsAwarded > 0 ? sub.starsAwarded : 10);
    setPublished(Boolean(sub.published));
    setFeedback(sub.feedback || "");
  }, [sub.id, sub.starsAwarded, sub.published, sub.feedback]);

  const isU = sub.type === "uncharted";
  const u = sub.payload as UnchartedPayload;
  const s = sub.payload as SkunkworksPayload;

  return (
    <article className="surface-card rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A7B8]">
            <span className="font-medium text-sky-400">
              {isU ? "Research" : "Robotics Lab"}
            </span>
            <span>·</span>
            <span
              className={
                sub.status === "approved"
                  ? "text-emerald-400"
                  : sub.status === "needs_revision"
                    ? "text-rose-300"
                    : "text-amber-300"
              }
            >
              {sub.status === "approved"
                ? `Approved (+${sub.starsAwarded})`
                : sub.status === "needs_revision"
                  ? "Changes requested"
                  : "Pending"}
            </span>
            {sub.flaggedForAdmin && (
              <>
                <span>·</span>
                <span className="text-sky-300 font-medium">Flagged for Admin</span>
              </>
            )}
            {sub.published && (
              <>
                <span>·</span>
                <span className="text-[#F3F4F6]">Published</span>
              </>
            )}
            <span>·</span>
            <span>{formatShortDate(sub.createdAt)}</span>
          </div>
          <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
            {isU ? u.title : s.ideaPitch}
          </h3>
        </div>
        <div className="text-xs text-left sm:text-right shrink-0">
          <p className="font-medium text-[#F3F4F6]">{sub.userName}</p>
          <p className="text-[#A1A7B8]">{sub.userEmail}</p>
          <p className="text-sky-400 tabular-nums">{userStars} stars total</p>
        </div>
      </div>

      <div className="px-5 py-4 space-y-3 text-sm">
        {isU ? (
          <div className="space-y-2">
            <p className="text-xs text-[#A1A7B8]">
              Author: <span className="text-[#F3F4F6]">{u.author}</span>
              {u.coAuthors ? ` · Co-authors: ${u.coAuthors}` : ""} · Status: {u.researchStatus} · {u.date}
            </p>
            <p className="text-[#A1A7B8] leading-relaxed whitespace-pre-line">{u.summary}</p>
            <a
              href={u.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:underline"
            >
              Open link <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div>
              <p className="text-xs text-[#788096]">Problem</p>
              <p className="text-[#A1A7B8] whitespace-pre-line">{s.problemStatement}</p>
            </div>
            <div>
              <p className="text-xs text-[#788096]">How it works</p>
              <p className="text-[#A1A7B8] whitespace-pre-line">{s.howItWorks}</p>
            </div>
            <p className="text-xs text-[#A1A7B8]">
              <span className="text-[#788096]">Hardware:</span> {s.roughHardware}
              {s.requiredFund ? ` · Budget: ${s.requiredFund}` : ""}
            </p>
            {s.tinkercadUrl && (
              <TinkercadPreview url={s.tinkercadUrl} title={s.ideaPitch} compact />
            )}
          </div>
        )}

        {sub.mentorComments && sub.mentorComments.length > 0 && (
          <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
            <p className="text-[11px] font-medium text-[#788096]">Mentor notes</p>
            {sub.mentorComments.map((mc) => (
              <p key={mc.id} className="text-xs text-[#A1A7B8]">
                <span className="font-medium text-[#F3F4F6]">{mc.authorName}:</span>{" "}
                {mc.text}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Mentor feedback controls */}
      <div className="px-5 py-3 border-t border-white/[0.08] bg-[#0E1118] flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          value={mentorNote}
          onChange={(e) => setMentorNote(e.target.value)}
          placeholder="Add mentor feedback comment..."
          className="surface-input py-1.5 text-xs flex-1"
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy || !mentorNote.trim()}
            onClick={async () => {
              setBusy(true);
              await onMentorFeedback(sub.id, mentorNote.trim());
              setMentorNote("");
              setBusy(false);
            }}
            className="btn-secondary text-xs py-1.5 px-3"
          >
            Post note
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onMentorFeedback(sub.id, "", !sub.flaggedForAdmin);
              setBusy(false);
            }}
            className={cn(
              "btn-secondary text-xs py-1.5 px-3",
              sub.flaggedForAdmin && "border-sky-400/50 text-sky-400"
            )}
          >
            {sub.flaggedForAdmin ? "Unflag" : "Flag for Admin"}
          </button>
        </div>
      </div>

      {/* Admin final approval controls */}
      {isAdmin && (
        <div className="px-5 py-4 border-t border-white/[0.08] bg-[#0B0D12] space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-5 space-y-1">
              <label className="text-xs text-[#A1A7B8] block">
                Award SynapStars (0–500)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={stars}
                  onChange={(e) => setStars(Number(e.target.value))}
                  className="surface-input w-20 py-1.5 text-center tabular-nums"
                />
                {STAR_CHIPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setStars(c)}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-xs transition",
                      stars === c
                        ? "border-sky-400 text-sky-400 bg-sky-400/10"
                        : "border-white/[0.12] text-[#A1A7B8] hover:text-[#F3F4F6]"
                    )}
                  >
                    +{c}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-7 space-y-1">
              <label className="text-xs text-[#A1A7B8] block">
                Admin feedback (optional)
              </label>
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Note shown to the student"
                className="surface-input py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#A1A7B8] cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-sky-400"
              />
              Publish publicly
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(sub.id)}
                className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
                aria-label="Delete submission"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await onAdminReview(sub.id, "needs_revision", 0, false, feedback.trim());
                  setBusy(false);
                }}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                Ask for changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await onAdminReview(
                    sub.id,
                    "approve",
                    Math.max(0, Math.min(500, Math.round(stars || 0))),
                    published,
                    feedback.trim()
                  );
                  setBusy(false);
                }}
                className="btn-primary text-xs py-1.5 px-3.5"
              >
                Approve &amp; award stars
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function PanelInner() {
  const searchParams = useSearchParams();
  const { isAdmin, isMentorOrAdmin, loading, getIdToken, allowedDomain } = useAuth();

  const initialTab = (searchParams.get("tab") as PanelTab) || "submissions";
  const [tab, setTab] = useState<PanelTab>(initialTab);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const notify = useCallback((type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    window.setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 4000);
  }, []);

  // Data state
  const [submissions, setSubmissions] = useState<SubmissionDoc[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | SubmissionStatus>("pending");
  const [doubts, setDoubts] = useState<DoubtDoc[]>([]);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [faqPublishFlags, setFaqPublishFlags] = useState<Record<string, boolean>>({});
  const [nominations, setNominations] = useState<StarNomination[]>([]);
  const [nomEmail, setNomEmail] = useState("");
  const [nomStars, setNomStars] = useState(10);
  const [nomReason, setNomReason] = useState("");

  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [evId, setEvId] = useState<string | null>(null);
  const [evCategory, setEvCategory] = useState<EventCategory>("club_event");
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evLoc, setEvLoc] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [noteEventId, setNoteEventId] = useState<string | null>(null);
  const [mentorEventNote, setMentorEventNote] = useState("");
  const [mentorLinkLabel, setMentorLinkLabel] = useState("");
  const [mentorLinkUrl, setMentorLinkUrl] = useState("");

  const [customFaqs, setCustomFaqs] = useState<FaqDoc[]>([]);
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [faqCat, setFaqCat] = useState("General");

  const [members, setMembers] = useState<UserProfile[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [adjustUid, setAdjustUid] = useState<string | null>(null);
  const [adjustDelta, setAdjustDelta] = useState(5);
  const [adjustReason, setAdjustReason] = useState("");

  const [coreDraft, setCoreDraft] = useState<TeamMember[]>(CORE_TEAM);
  const [buildboxDraft, setBuildboxDraft] = useState<TeamMember[]>(BUILDBOX_TEAM);
  const [rosterBusy, setRosterBusy] = useState(false);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const token = await getIdToken();
      if (!token) throw new Error("Please sign in again.");
      return fetch(url, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...(init?.headers || {}),
        },
      });
    },
    [getIdToken]
  );

  const refreshAll = useCallback(async () => {
    if (!isMentorOrAdmin) return;
    try {
      const [uRes, dRes, nRes, fRes, rRes] = await Promise.all([
        authFetch("/api/admin/users"),
        authFetch("/api/doubts"),
        authFetch("/api/mentor/nominations"),
        fetch("/api/admin/faqs"),
        fetch("/api/admin/roster"),
      ]);
      if (uRes.ok) {
        const d = await uRes.json();
        setMembers(d.users || []);
      }
      if (dRes.ok) {
        const d = await dRes.json();
        setDoubts(d.doubts || []);
      }
      if (nRes.ok) {
        const d = await nRes.json();
        setNominations(d.nominations || []);
      }
      if (fRes.ok) {
        const d = await fRes.json();
        setCustomFaqs(d.customFaqs || []);
      }
      if (rRes.ok) {
        const d = await rRes.json();
        if (Array.isArray(d.coreTeam)) setCoreDraft(d.coreTeam);
        if (Array.isArray(d.buildboxTeam)) setBuildboxDraft(d.buildboxTeam);
      }
    } catch {
      // ignore initial load error gracefully
    }
  }, [isMentorOrAdmin, authFetch]);

  useEffect(() => {
    if (!isMentorOrAdmin) return;
    refreshAll();

    const services = getFirebaseClient();
    if (!services) return;

    const unsubSubs = onSnapshot(
      query(collection(services.db, "submissions"), orderBy("createdAt", "desc")),
      (snap) =>
        setSubmissions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SubmissionDoc, "id">),
          }))
        ),
      () => {}
    );
    const unsubEvents = onSnapshot(
      query(collection(services.db, "events"), orderBy("createdAt", "desc")),
      (snap) =>
        setEvents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClubEvent, "id">),
          }))
        ),
      () => {}
    );

    return () => {
      unsubSubs();
      unsubEvents();
    };
  }, [isMentorOrAdmin, refreshAll]);

  const starMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of members) m.set(u.uid, u.synapStars);
    return m;
  }, [members]);

  if (!loading && !isMentorOrAdmin) {
    return (
      <div className="max-w-lg mx-auto py-16">
        <div className="surface-card rounded-xl p-8 space-y-3">
          <h1 className="font-display text-2xl font-semibold text-[#F3F4F6]">
            Access restricted
          </h1>
          <p className="text-sm text-[#A1A7B8]">
            Only Synaptron Mentors and Admins can open this panel. (HTTP 403)
          </p>
          <div className="pt-2">
            <Link href="/home" className="btn-secondary text-xs">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: PanelTab; label: string }> = [
    { id: "submissions", label: "Submissions" },
    { id: "doubts", label: "Doubts" },
    { id: "nominations", label: "Nominations" },
    { id: "events", label: "Events" },
    { id: "faqs", label: "FAQs" },
    ...(isAdmin
      ? [
          { id: "members" as const, label: "Members & Roles" },
          { id: "roster" as const, label: "Avengers Roster" },
        ]
      : []),
  ];

  const filteredSubs = submissions.filter((s) =>
    statusFilter === "all" ? true : s.status === statusFilter
  );

  const filteredMembers = members.filter((m) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return m.displayName.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  const saveRoster = async () => {
    setRosterBusy(true);
    try {
      const res = await authFetch("/api/admin/roster", {
        method: "PUT",
        body: JSON.stringify({
          coreTeam: coreDraft.filter((m) => m.name.trim()),
          buildboxTeam: buildboxDraft.filter((m) => m.name.trim()),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) notify("ok", "Roster saved.");
      else notify("err", d.error || "Could not save roster.");
    } finally {
      setRosterBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">
            {isAdmin ? "Admin Panel" : "Mentor Queue"}
          </h1>
          <p className="text-sm text-[#A1A7B8]">
            {isAdmin
              ? "Approve submissions, award SynapStars, manage roles, events, roster, and FAQs."
              : "Review submissions, answer doubts, nominate students for SynapStars, and add event notes."}
          </p>
        </div>
        {isAdmin && !allowedDomain && (
          <p className="text-xs text-amber-300 max-w-xs">
            Any Google account can sign in right now. Set{" "}
            <code>NEXT_PUBLIC_ALLOWED_COLLEGE_DOMAIN</code> before launch.
          </p>
        )}
      </header>

      <div className="flex flex-wrap gap-5 border-b border-white/[0.08]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "relative pb-3 text-sm font-medium transition whitespace-nowrap",
              tab === t.id ? "text-[#F3F4F6]" : "text-[#A1A7B8] hover:text-[#F3F4F6]"
            )}
          >
            {t.label}
            {tab === t.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-sky-400" />
            )}
          </button>
        ))}
      </div>

      {/* SUBMISSIONS */}
      {tab === "submissions" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3 text-xs">
            {(["pending", "approved", "needs_revision", "all"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "rounded-md border px-3 py-1.5 font-medium capitalize transition",
                  statusFilter === s
                    ? "border-sky-400 text-sky-400 bg-sky-400/10"
                    : "border-white/[0.1] text-[#A1A7B8] hover:text-[#F3F4F6]"
                )}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
          {filteredSubs.length === 0 ? (
            <div className="surface-card rounded-xl p-10 text-center text-sm text-[#A1A7B8]">
              No submissions in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSubs.map((sub) => (
                <SubmissionCard
                  key={sub.id}
                  sub={sub}
                  userStars={starMap.get(sub.userId) ?? 0}
                  isAdmin={isAdmin}
                  onAdminReview={async (id, action, stars, published, feedback) => {
                    const res = await authFetch("/api/admin/review", {
                      method: "POST",
                      body: JSON.stringify({
                        submissionId: id,
                        action,
                        starsAwarded: stars,
                        published,
                        feedback,
                      }),
                    });
                    const d = await res.json().catch(() => ({}));
                    if (res.ok) {
                      notify("ok", action === "approve" ? "Approved and stars awarded." : "Marked as changes requested.");
                      refreshAll();
                    } else notify("err", d.error || "Could not save review.");
                  }}
                  onMentorFeedback={async (id, comment, flaggedForAdmin) => {
                    const res = await authFetch("/api/mentor/review", {
                      method: "POST",
                      body: JSON.stringify({ submissionId: id, comment, flaggedForAdmin }),
                    });
                    if (res.ok) notify("ok", "Feedback updated.");
                    else notify("err", "Could not update feedback.");
                  }}
                  onDelete={async (id) => {
                    const res = await authFetch(
                      `/api/admin/moderate?collection=submissions&id=${encodeURIComponent(id)}`,
                      { method: "DELETE" }
                    );
                    if (res.ok) notify("ok", "Submission deleted.");
                    else notify("err", "Could not delete submission.");
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* DOUBTS */}
      {tab === "doubts" && (
        <section className="space-y-4">
          {doubts.length === 0 ? (
            <div className="surface-card rounded-xl p-10 text-center text-sm text-[#A1A7B8]">
              No escalated student doubts right now.
            </div>
          ) : (
            doubts.map((d) => (
              <div key={d.id} className="surface-card rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#A1A7B8]">
                      {d.userName} ({d.userEmail}) ·{" "}
                      <span className={d.status === "answered" ? "text-emerald-400" : "text-amber-300"}>
                        {d.status === "answered" ? "Answered" : "Pending"}
                      </span>
                    </p>
                    <h3 className="text-base font-medium text-[#F3F4F6] mt-1">
                      {d.question}
                    </h3>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch(
                          `/api/admin/moderate?collection=doubts&id=${encodeURIComponent(d.id)}`,
                          { method: "DELETE" }
                        );
                        if (res.ok) {
                          setDoubts((prev) => prev.filter((x) => x.id !== d.id));
                          notify("ok", "Doubt deleted.");
                        }
                      }}
                      className="rounded-md border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
                      aria-label="Delete doubt"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {d.answer && (
                  <p className="text-sm text-[#A1A7B8] border-l-2 border-emerald-400/50 pl-3">
                    {d.answer}
                  </p>
                )}

                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <textarea
                    rows={2}
                    value={answerDrafts[d.id] ?? d.answer ?? ""}
                    onChange={(e) =>
                      setAnswerDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    placeholder="Write a simple, plain-English answer..."
                    className="surface-input text-xs resize-y"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-[#A1A7B8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(faqPublishFlags[d.id])}
                        onChange={(e) =>
                          setFaqPublishFlags((prev) => ({
                            ...prev,
                            [d.id]: e.target.checked,
                          }))
                        }
                        className="accent-sky-400"
                      />
                      Also save as a published FAQ for the chatbot
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const ans = (answerDrafts[d.id] ?? d.answer ?? "").trim();
                        if (ans.length < 5) return;
                        const res = await authFetch("/api/mentor/doubts", {
                          method: "POST",
                          body: JSON.stringify({
                            doubtId: d.id,
                            answer: ans,
                            publishAsFaq: Boolean(faqPublishFlags[d.id]),
                          }),
                        });
                        if (res.ok) {
                          notify("ok", "Answer saved.");
                          refreshAll();
                        } else notify("err", "Could not save answer.");
                      }}
                      className="btn-primary text-xs py-1.5 px-3.5"
                    >
                      Save answer
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* NOMINATIONS */}
      {tab === "nominations" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await authFetch("/api/mentor/nominations", {
                method: "POST",
                body: JSON.stringify({
                  targetUserEmail: nomEmail.trim(),
                  suggestedStars: Number(nomStars),
                  reason: nomReason.trim(),
                }),
              });
              const d = await res.json().catch(() => ({}));
              if (res.ok) {
                setNomEmail("");
                setNomStars(10);
                setNomReason("");
                notify("ok", "Nomination sent to Admin.");
                refreshAll();
              } else notify("err", d.error || "Could not create nomination.");
            }}
            className="lg:col-span-5 surface-card rounded-xl p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#F3F4F6]">
              Nominate a student for SynapStars
            </h2>
            <input
              type="email"
              value={nomEmail}
              onChange={(e) => setNomEmail(e.target.value)}
              placeholder="Student's college email"
              className="surface-input text-xs"
              required
            />
            <input
              type="number"
              min={1}
              max={200}
              value={nomStars}
              onChange={(e) => setNomStars(Number(e.target.value))}
              className="surface-input text-xs"
              required
            />
            <textarea
              rows={2}
              value={nomReason}
              onChange={(e) => setNomReason(e.target.value)}
              placeholder="Short reason (e.g., helped juniors debug Arduino)"
              className="surface-input text-xs"
              required
            />
            <button type="submit" className="btn-primary w-full text-xs">
              Send nomination
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {nominations.length === 0 ? (
              <div className="surface-card rounded-xl p-10 text-center text-sm text-[#A1A7B8]">
                No star nominations yet.
              </div>
            ) : (
              nominations.map((n) => (
                <div key={n.id} className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <p className="text-[#F3F4F6] font-medium text-sm">
                      {n.targetUserName} · +{n.suggestedStars} stars
                    </p>
                    <p className="text-[#A1A7B8]">{n.reason}</p>
                    <p className="text-[#788096]">
                      By {n.nominatedByName} ·{" "}
                      <span className="capitalize">{n.status}</span>
                    </p>
                  </div>
                  {isAdmin && n.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch("/api/admin/nominations", {
                            method: "POST",
                            body: JSON.stringify({ nominationId: n.id, action: "reject" }),
                          });
                          if (res.ok) {
                            notify("ok", "Nomination rejected.");
                            refreshAll();
                          }
                        }}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch("/api/admin/nominations", {
                            method: "POST",
                            body: JSON.stringify({
                              nominationId: n.id,
                              action: "approve",
                              awardedStars: n.suggestedStars,
                            }),
                          });
                          if (res.ok) {
                            notify("ok", `Awarded +${n.suggestedStars} stars.`);
                            refreshAll();
                          }
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        Approve
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* EVENTS */}
      {tab === "events" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const payload = {
                  category: evCategory,
                  title: evTitle.trim(),
                  dateRange: evDate.trim(),
                  locationMode: evLoc.trim(),
                  description: evDesc.trim(),
                  url: evUrl.trim(),
                };
                const res = await authFetch("/api/admin/events", {
                  method: evId ? "PATCH" : "POST",
                  body: JSON.stringify(evId ? { id: evId, ...payload } : payload),
                });
                const d = await res.json().catch(() => ({}));
                if (res.ok) {
                  setEvId(null);
                  setEvTitle("");
                  setEvDate("");
                  setEvLoc("");
                  setEvDesc("");
                  setEvUrl("");
                  notify("ok", evId ? "Event updated." : "Event created.");
                } else notify("err", d.error || "Could not save event.");
              }}
              className="lg:col-span-5 surface-card rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F3F4F6]">
                  {evId ? "Edit event" : "Create event"}
                </h2>
                {evId && (
                  <button type="button" onClick={() => setEvId(null)} className="text-xs text-[#788096]">
                    Cancel
                  </button>
                )}
              </div>
              <select
                value={evCategory}
                onChange={(e) => setEvCategory(e.target.value as EventCategory)}
                className="surface-input text-xs"
              >
                <option value="club_event" className="bg-[#12151D]">Club Event (Events)</option>
                <option value="college_hackathon" className="bg-[#12151D]">College Hackathon (Hackathons)</option>
                <option value="national_hackathon" className="bg-[#12151D]">National Hackathon (Hackathons)</option>
              </select>
              <input value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Title" className="surface-input text-xs" required />
              <div className="grid grid-cols-2 gap-2">
                <input value={evDate} onChange={(e) => setEvDate(e.target.value)} placeholder="Date" className="surface-input text-xs" required />
                <input value={evLoc} onChange={(e) => setEvLoc(e.target.value)} placeholder="Place / mode" className="surface-input text-xs" required />
              </div>
              <textarea rows={3} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder="Short description" className="surface-input text-xs" required />
              <input value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="Link (optional)" type="url" className="surface-input text-xs" />
              <button type="submit" className="btn-primary w-full text-xs">
                {evId ? "Save changes" : "Publish event"}
              </button>
            </form>
          )}

          <div className={cn("space-y-3", isAdmin ? "lg:col-span-7" : "lg:col-span-12")}>
            {events.length === 0 ? (
              <div className="surface-card rounded-xl p-10 text-center text-sm text-[#A1A7B8]">
                No events posted yet.
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="surface-card rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-sky-400">
                        {ev.dateRange} · {ev.locationMode}
                      </p>
                      <h3 className="text-base font-semibold text-[#F3F4F6]">{ev.title}</h3>
                      <p className="text-xs text-[#A1A7B8] mt-1">{ev.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteEventId(noteEventId === ev.id ? null : ev.id);
                          setMentorEventNote(ev.mentorNotes || "");
                          setMentorLinkLabel("");
                          setMentorLinkUrl("");
                        }}
                        className="btn-secondary text-[11px] py-1 px-2.5"
                      >
                        Notes/Links
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEvId(ev.id);
                              setEvCategory(ev.category);
                              setEvTitle(ev.title);
                              setEvDate(ev.dateRange);
                              setEvLoc(ev.locationMode);
                              setEvDesc(ev.description);
                              setEvUrl(ev.url || "");
                            }}
                            className="rounded-md border border-white/[0.12] p-1.5 text-[#A1A7B8]"
                            aria-label="Edit event"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await authFetch(
                                `/api/admin/events?id=${encodeURIComponent(ev.id)}`,
                                { method: "DELETE" }
                              );
                              if (res.ok) notify("ok", "Event deleted.");
                            }}
                            className="rounded-md border border-rose-500/30 p-1.5 text-rose-300"
                            aria-label="Delete event"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {noteEventId === ev.id && (
                    <div className="border-t border-white/[0.08] pt-3 space-y-2">
                      <textarea
                        rows={2}
                        value={mentorEventNote}
                        onChange={(e) => setMentorEventNote(e.target.value)}
                        placeholder="Add mentor notes or prerequisites..."
                        className="surface-input text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={mentorLinkLabel}
                          onChange={(e) => setMentorLinkLabel(e.target.value)}
                          placeholder="Resource label (optional)"
                          className="surface-input text-xs"
                        />
                        <input
                          value={mentorLinkUrl}
                          onChange={(e) => setMentorLinkUrl(e.target.value)}
                          placeholder="Resource URL (optional)"
                          className="surface-input text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const existing = ev.resourceLinks || [];
                          const nextLinks =
                            mentorLinkLabel.trim() && mentorLinkUrl.trim()
                              ? [...existing, { label: mentorLinkLabel.trim(), url: mentorLinkUrl.trim() }]
                              : existing;
                          const res = await authFetch("/api/mentor/events", {
                            method: "PATCH",
                            body: JSON.stringify({
                              eventId: ev.id,
                              mentorNotes: mentorEventNote.trim(),
                              resourceLinks: nextLinks,
                            }),
                          });
                          if (res.ok) {
                            notify("ok", "Event notes saved.");
                            setNoteEventId(null);
                          } else notify("err", "Could not save event notes.");
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        Save notes
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* FAQS */}
      {tab === "faqs" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await authFetch("/api/admin/faqs", {
                method: "POST",
                body: JSON.stringify({ question: faqQ, answer: faqA, category: faqCat }),
              });
              if (res.ok) {
                setFaqQ("");
                setFaqA("");
                notify("ok", "FAQ added to Ask Synaptron.");
                refreshAll();
              } else notify("err", "Could not add FAQ.");
            }}
            className="lg:col-span-5 surface-card rounded-xl p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#F3F4F6]">Add FAQ</h2>
            <input value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Question" className="surface-input text-xs" required />
            <textarea rows={3} value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Simple, plain-English answer" className="surface-input text-xs" required />
            <input value={faqCat} onChange={(e) => setFaqCat(e.target.value)} placeholder="Category (e.g., Robotics)" className="surface-input text-xs" />
            <button type="submit" className="btn-primary w-full text-xs">
              Publish FAQ
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {customFaqs.length === 0 ? (
              <div className="surface-card rounded-xl p-8 text-center text-sm text-[#A1A7B8]">
                No custom Firestore FAQs yet. Built-in beginner FAQs are always active.
              </div>
            ) : (
              customFaqs.map((f) => (
                <div key={f.id} className="surface-card rounded-xl p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#F3F4F6]">{f.question}</p>
                    <p className="text-xs text-[#A1A7B8] leading-relaxed">{f.answer}</p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch(
                          `/api/admin/faqs?id=${encodeURIComponent(f.id)}`,
                          { method: "DELETE" }
                        );
                        if (res.ok) {
                          notify("ok", "FAQ deleted.");
                          refreshAll();
                        }
                      }}
                      className="rounded-md border border-rose-500/30 p-1.5 text-rose-300 shrink-0"
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* MEMBERS & ROLES (ADMIN ONLY) */}
      {isAdmin && tab === "members" && (
        <section className="space-y-4">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-[#788096] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search members..."
              className="surface-input pl-9 text-sm"
            />
          </div>

          {adjustUid && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await authFetch("/api/admin/stars", {
                  method: "POST",
                  body: JSON.stringify({
                    userId: adjustUid,
                    delta: Math.round(adjustDelta),
                    reason: adjustReason.trim(),
                  }),
                });
                const d = await res.json().catch(() => ({}));
                if (res.ok) {
                  notify("ok", "SynapStars updated.");
                  setAdjustUid(null);
                  setAdjustReason("");
                  refreshAll();
                } else notify("err", d.error || "Could not adjust stars.");
              }}
              className="surface-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3 space-y-1">
                <label className="text-xs text-[#A1A7B8]">Change (+/-)</label>
                <input type="number" min={-500} max={500} value={adjustDelta} onChange={(e) => setAdjustDelta(Number(e.target.value))} className="surface-input text-xs" required />
              </div>
              <div className="sm:col-span-6 space-y-1">
                <label className="text-xs text-[#A1A7B8]">Reason</label>
                <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Why?" className="surface-input text-xs" required />
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <button type="submit" className="btn-primary text-xs flex-1">Apply</button>
                <button type="button" onClick={() => setAdjustUid(null)} className="btn-secondary text-xs px-2.5">Cancel</button>
              </div>
            </form>
          )}

          <div className="surface-card rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-[#A1A7B8]">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium text-right">Stars</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredMembers.map((m) => (
                  <tr key={m.uid}>
                    <td className="px-4 py-3 font-medium text-[#F3F4F6] whitespace-nowrap">
                      {m.displayName}
                      {m.isPrimaryOwner && (
                        <span className="ml-2 text-[10px] font-medium text-sky-400">Owner</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#A1A7B8] whitespace-nowrap">{m.email}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {m.isPrimaryOwner ? (
                        <span className="text-xs text-sky-400">Admin (protected)</span>
                      ) : (
                        <select
                          value={m.role}
                          onChange={async (e) => {
                            const nextRole = e.target.value as UserRole;
                            const res = await authFetch("/api/admin/roles", {
                              method: "POST",
                              body: JSON.stringify({ userId: m.uid, role: nextRole }),
                            });
                            if (res.ok) {
                              notify("ok", `Updated role to ${nextRole}.`);
                              refreshAll();
                            } else notify("err", "Could not update role.");
                          }}
                          className="rounded-md bg-[#0B0D12] border border-white/[0.12] px-2 py-1 text-xs text-[#F3F4F6]"
                        >
                          <option value="student">Student</option>
                          <option value="mentor">Mentor</option>
                          <option value="admin">Admin</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-sky-400 whitespace-nowrap">
                      {m.synapStars}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustUid(m.uid);
                          setAdjustDelta(5);
                          setAdjustReason("");
                        }}
                        className="text-xs text-[#A1A7B8] hover:text-sky-400"
                      >
                        Adjust stars
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* AVENGERS ROSTER EDITOR (ADMIN ONLY) */}
      {isAdmin && tab === "roster" && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#A1A7B8]">
              Edit Core Team and BUILDBOX Team members shown on the Avengers page.
            </p>
            <button
              type="button"
              disabled={rosterBusy}
              onClick={saveRoster}
              className="btn-primary text-xs"
            >
              {rosterBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save roster
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(
              [
                { label: "Core Team", list: coreDraft, setList: setCoreDraft },
                { label: "BUILDBOX Team", list: buildboxDraft, setList: setBuildboxDraft },
              ] as const
            ).map(({ label, list, setList }) => (
              <div key={label} className="surface-card rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    {label} ({list.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setList([...list, { name: "" }])}
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                  {list.map((member, idx) => (
                    <div key={`${label}-${idx}`} className="flex items-center gap-2">
                      <input
                        value={member.name}
                        onChange={(e) => {
                          const next = [...list];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setList(next);
                        }}
                        placeholder="Member name"
                        className="surface-input py-1.5 text-xs flex-1"
                      />
                      <input
                        value={(member.badges || []).join(", ")}
                        onChange={(e) => {
                          const badges = e.target.value
                            .split(",")
                            .map((b) => b.trim())
                            .filter(Boolean);
                          const next = [...list];
                          next[idx] = { ...next[idx], badges };
                          setList(next);
                        }}
                        placeholder="Badges"
                        className="surface-input py-1.5 text-xs w-36"
                      />
                      <button
                        type="button"
                        onClick={() => setList(list.filter((_, i) => i !== idx))}
                        className="p-1.5 text-[#788096] hover:text-rose-300"
                        aria-label="Remove member"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="py-12 text-sm text-[#A1A7B8]">Loading panel...</div>}>
        <PanelInner />
      </Suspense>
    </AppShell>
  );
}
