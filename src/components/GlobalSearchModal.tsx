"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";
import { collection, doc, getDoc, getDocs, limit, query, where } from "firebase/firestore";
import { getFirebaseClient } from "@/lib/firebase-client";
import { DEFAULT_FAQS } from "@/lib/faqs";
import { BUILDBOX_TEAM, CORE_TEAM } from "@/lib/team";
import type { ClubEvent, FaqDoc, TeamMember } from "@/lib/types";

interface SearchResult {
  id: string;
  group: "Pages" | "Events" | "Submissions" | "Team" | "FAQs";
  title: string;
  subtitle: string;
  href: string;
}

const STATIC_PAGES: SearchResult[] = [
  { id: "p-home", group: "Pages", title: "Home", subtitle: "Club overview and SynapStars", href: "/home" },
  { id: "p-uncharted", group: "Pages", title: "Research", subtitle: "Research papers and technical explorations", href: "/uncharted" },
  { id: "p-skunkworks", group: "Pages", title: "Robotics Lab", subtitle: "Robotics and hardware build ideas", href: "/skunkworks" },
  { id: "p-arena", group: "Pages", title: "Hackathons", subtitle: "Coding/competition hub and HackathonFinder", href: "/arena" },
  { id: "p-beacon", group: "Pages", title: "Events", subtitle: "Upcoming club events, workshops, and deadlines", href: "/beacon" },
  { id: "p-avengers", group: "Pages", title: "Avengers", subtitle: "23-member Synaptron team roster", href: "/avengers" },
];

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [term, setTerm] = useState("");
  const [loaded, setLoaded] = useState(false);

  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [submissions, setSubmissions] = useState<
    Array<{ id: string; type: string; title: string; author: string }>
  >([]);
  const [faqs, setFaqs] = useState<FaqDoc[]>(DEFAULT_FAQS);
  const [coreTeam, setCoreTeam] = useState<TeamMember[]>(CORE_TEAM);
  const [buildboxTeam, setBuildboxTeam] = useState<TeamMember[]>(BUILDBOX_TEAM);

  useEffect(() => {
    if (!open) return;
    setTerm("");
    window.setTimeout(() => inputRef.current?.focus(), 40);

    if (loaded) return;
    const services = getFirebaseClient();
    if (!services) {
      setLoaded(true);
      return;
    }

    Promise.all([
      getDocs(query(collection(services.db, "events"), limit(50))).catch(() => null),
      getDocs(
        query(
          collection(services.db, "submissions"),
          where("published", "==", true),
          limit(50)
        )
      ).catch(() => null),
      getDocs(query(collection(services.db, "faqs"), limit(50))).catch(() => null),
      getDoc(doc(services.db, "roster", "official")).catch(() => null),
    ]).then(([evSnap, subSnap, faqSnap, rosterSnap]) => {
      if (evSnap) {
        setEvents(
          evSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClubEvent, "id">),
          }))
        );
      }
      if (subSnap) {
        setSubmissions(
          subSnap.docs.map((d) => {
            const data = d.data();
            const isU = data.type === "uncharted";
            return {
              id: d.id,
              type: isU ? "Research" : "Robotics Lab",
              title: String(isU ? data.payload?.title : data.payload?.ideaPitch || "Submission"),
              author: String(data.userName || data.payload?.author || "Student"),
            };
          })
        );
      }
      if (faqSnap && !faqSnap.empty) {
        const custom: FaqDoc[] = faqSnap.docs.map((d) => ({
          id: d.id,
          question: String(d.data().question || ""),
          answer: String(d.data().answer || ""),
          category: String(d.data().category || "General"),
        }));
        setFaqs([...custom, ...DEFAULT_FAQS]);
      }
      if (rosterSnap && rosterSnap.exists()) {
        const r = rosterSnap.data();
        if (Array.isArray(r.coreTeam)) setCoreTeam(r.coreTeam as TeamMember[]);
        if (Array.isArray(r.buildboxTeam)) setBuildboxTeam(r.buildboxTeam as TeamMember[]);
      }
      setLoaded(true);
    });
  }, [open, loaded]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    const all: SearchResult[] = [
      ...STATIC_PAGES,
      ...events.map((ev) => ({
        id: `ev-${ev.id}`,
        group: "Events" as const,
        title: ev.title,
        subtitle: `${ev.dateRange} · ${ev.locationMode}`,
        href: ev.category === "club_event" ? "/beacon" : "/arena",
      })),
      ...submissions.map((s) => ({
        id: `sub-${s.id}`,
        group: "Submissions" as const,
        title: s.title,
        subtitle: `${s.type} · by ${s.author}`,
        href: s.type === "Uncharted" ? "/uncharted" : "/skunkworks",
      })),
      ...coreTeam.map((m, i) => ({
        id: `ct-${i}-${m.name}`,
        group: "Team" as const,
        title: m.name,
        subtitle: `Core Team${m.badges?.length ? ` · ${m.badges.join(", ")}` : ""}`,
        href: "/avengers",
      })),
      ...buildboxTeam.map((m, i) => ({
        id: `bb-${i}-${m.name}`,
        group: "Team" as const,
        title: m.name,
        subtitle: `BUILDBOX Team${m.badges?.length ? ` · ${m.badges.join(", ")}` : ""}`,
        href: "/avengers",
      })),
      ...faqs.map((f) => ({
        id: `faq-${f.id}`,
        group: "FAQs" as const,
        title: f.question,
        subtitle: f.answer.slice(0, 90) + (f.answer.length > 90 ? "…" : ""),
        href: "/home",
      })),
    ];

    if (!q) {
      return STATIC_PAGES.slice(0, 6);
    }

    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [term, events, submissions, coreTeam, buildboxTeam, faqs]);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-white/[0.12] bg-[#12151D] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.08]">
          <Search className="h-4 w-4 text-[#788096] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search events, submissions, team members, FAQs..."
            className="flex-1 bg-transparent text-sm text-[#F3F4F6] placeholder:text-[#788096] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#788096] hover:text-[#F3F4F6]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto divide-y divide-white/[0.05]">
          {results.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-[#A1A7B8]">
              No matches found for &ldquo;{term}&rdquo;.
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.href)}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#171B26] transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-sky-400">
                      {item.group}
                    </span>
                    <span className="text-sm font-medium text-[#F3F4F6] truncate">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A7B8] truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#788096] shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-[#788096]">
          <span>Click any result to jump there</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
