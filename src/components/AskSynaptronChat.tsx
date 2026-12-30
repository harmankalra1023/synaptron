"use client";

import React, { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { DoubtDoc } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  suggestions?: string[];
}

const WARM_STARTER_CHIPS = [
  { label: "💡 How do I submit an idea?", query: "How do I submit an idea?" },
  { label: "⭐ What are SynapStars?", query: "What are SynapStars?" },
  {
    label: "🧭 I'm a beginner — where do I start?",
    query: "I'm a beginner—where do I start?",
  },
  {
    label: "📡 How do Beacon events work?",
    query: "How do Beacon events work?",
  },
];

export function AskSynaptronChat() {
  const { isConfigured, user, getIdToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [escalating, setEscalating] = useState(false);
  const [doubtText, setDoubtText] = useState("");
  const [doubtStatus, setDoubtStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [doubtBusy, setDoubtBusy] = useState(false);
  const [myDoubts, setMyDoubts] = useState<DoubtDoc[]>([]);
  const [showDoubts, setShowDoubts] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && !escalating && !showDoubts) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, escalating, showDoubts]);

  const loadMyDoubts = async () => {
    if (!isConfigured || !user) return;
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch("/api/doubts", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.doubts)) {
      setMyDoubts(data.doubts as DoubtDoc[]);
    }
  };

  const ask = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || busy) return;

    setEscalating(false);
    setShowDoubts(false);
    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed },
    ]);
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      const replyText =
        typeof data.reply === "string"
          ? data.reply
          : "Hmm, I tripped over that one. Try asking in shorter words or ask a real Mentor below!";
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: replyText,
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: "Couldn't reach the server right now — try again in a sec!",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const openEscalation = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.sender === "user");
    setDoubtText(lastUserMsg?.text || input || "");
    setDoubtStatus(null);
    setShowDoubts(false);
    setEscalating(true);
  };

  const submitDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    setDoubtStatus(null);

    if (!isConfigured || !user) {
      setDoubtStatus({
        type: "error",
        text: "Sign in with your college email first so a Mentor can reply right back to you.",
      });
      return;
    }

    setDoubtBusy(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setDoubtStatus({ type: "error", text: "Please sign in again and retry." });
        return;
      }

      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: doubtText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDoubtStatus({ type: "error", text: data.error || "Could not send that." });
        return;
      }
      setDoubtText("");
      setDoubtStatus({
        type: "success",
        text: "Sent! Check My Doubts in your dashboard for our reply.",
      });
      loadMyDoubts();
    } catch {
      setDoubtStatus({ type: "error", text: "Network issue. Please try again." });
    } finally {
      setDoubtBusy(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Ask Synaptron chat"
          className="mb-3 w-[calc(100vw-3rem)] sm:w-[372px] h-[500px] max-h-[75vh] flex flex-col rounded-2xl border border-white/[0.14] bg-[#0B0D1F]/95 backdrop-blur-xl shadow-[0_16px_60px_rgba(0,0,0,0.65),0_0_32px_rgba(124,58,237,0.18)] overflow-hidden"
        >
          {/* Header with mini lotus emblem */}
          <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-gradient-to-r from-[#00F2FE]/10 via-[#7C3AED]/10 to-[#E81CFF]/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/icon.svg" alt="" className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[#F4F6FC] truncate">
                  Ask Synaptron
                </h2>
                <p className="text-[11px] text-[#B8C0DC] truncate">
                  Friendly answers in plain English · Zero jargon
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !showDoubts;
                    setShowDoubts(next);
                    setEscalating(false);
                    if (next) loadMyDoubts();
                  }}
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[#B8C0DC] hover:text-[#F4F6FC] hover:bg-white/[0.08] transition"
                >
                  {showDoubts ? "Chat" : "My doubts"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 text-[#9CA6C4] hover:text-[#F4F6FC] hover:bg-white/[0.08]"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showDoubts ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-xs text-[#9CA6C4]">Your questions for Synaptron Mentors:</p>
              {myDoubts.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#7B84A3]">
                  No mentor questions sent yet.
                </p>
              ) : (
                myDoubts.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-white/[0.09] bg-white/[0.03] p-3 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#F4F6FC]">{d.question}</span>
                      <span
                        className={cn(
                          "shrink-0 font-semibold",
                          d.status === "answered"
                            ? "text-[#34D399]"
                            : d.status === "in_progress"
                              ? "text-[#00F2FE]"
                              : "text-[#FBBF24]"
                        )}
                      >
                        {d.status === "answered"
                          ? "Answered"
                          : d.status === "in_progress"
                            ? "In Progress"
                            : "Open"}
                      </span>
                    </div>
                    {d.answer && (
                      <p className="text-[#B8C0DC] leading-relaxed border-t border-white/[0.06] pt-1.5">
                        {d.answer}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : escalating ? (
            <form onSubmit={submitDoubt} className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-xs text-[#B8C0DC] leading-relaxed">
                Drop your question below and a real Synaptron Mentor will reply
                in simple words. 🙌
              </p>
              <textarea
                rows={4}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="Tell us what you're stuck on..."
                className="surface-input resize-none text-xs"
                required
              />
              {doubtStatus && (
                <p
                  className={cn(
                    "text-xs",
                    doubtStatus.type === "success" ? "text-[#34D399]" : "text-rose-300"
                  )}
                >
                  {doubtStatus.text}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEscalating(false)}
                  className="btn-secondary text-xs py-2 px-3.5"
                >
                  Back to chat
                </button>
                <button
                  type="submit"
                  disabled={doubtBusy || doubtText.trim().length < 6}
                  className="btn-primary text-xs py-2 px-4"
                >
                  {doubtBusy ? "Sending..." : "Send to Mentor"}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Warm welcome speech bubble */}
              <div className="rounded-2xl rounded-tl-sm border border-white/[0.09] bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#E8ECFA] leading-relaxed">
                Hey! 👋 Totally fine if you&apos;re brand new here. Ask me
                anything about the club, workshops, or how to build your first
                project—no dumb questions ever.
              </div>

              {messages.length === 0 ? (
                <div className="space-y-2 pt-1">
                  {WARM_STARTER_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => ask(chip.query)}
                      className="w-full text-left rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-[#E8ECFA] hover:border-[#00F2FE]/45 hover:bg-[#00F2FE]/[0.08] transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="space-y-2">
                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line max-w-[90%]",
                        m.sender === "user"
                          ? "ml-auto rounded-tr-sm text-[#060711] font-medium"
                          : "rounded-tl-sm border border-white/[0.09] bg-white/[0.04] text-[#F4F6FC]"
                      )}
                      style={
                        m.sender === "user"
                          ? {
                              background: "linear-gradient(120deg, #00F2FE, #A78BFA)",
                            }
                          : undefined
                      }
                    >
                      {m.text}
                    </div>
                    {m.suggestions && m.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => ask(s)}
                            className="rounded-full border border-white/[0.1] px-2.5 py-1 text-[11px] text-[#B8C0DC] hover:text-[#F4F6FC] hover:border-[#E81CFF]/45 transition"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}

              {busy && (
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm border border-white/[0.09] bg-white/[0.04] px-3.5 py-2.5">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#00F2FE]" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#7C3AED]" style={{ animationDelay: "0.2s" }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#E81CFF]" style={{ animationDelay: "0.4s" }} />
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}

          {!escalating && !showDoubts && (
            <div className="border-t border-white/[0.08] p-3 space-y-2 bg-[#080915]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(input);
                }}
                className="flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] pl-3.5 pr-1.5 py-1 focus-within:border-[#00F2FE]/60 transition"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="flex-1 bg-transparent text-xs text-[#F4F6FC] placeholder:text-[#7B84A3] focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || busy}
                  aria-label="Send message"
                  className="rounded-full p-2 text-[#060711] disabled:opacity-40 transition shrink-0"
                  style={{
                    background: "linear-gradient(125deg, #00F2FE, #E81CFF)",
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
              <button
                type="button"
                onClick={openEscalation}
                className="w-full text-center text-[11px] font-medium text-[#00F2FE] hover:text-[#E81CFF] transition py-0.5"
              >
                Still stuck? Ask a real Mentor →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Glowing gradient-ring floating pill button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="group relative rounded-full p-[1.5px] shadow-[0_8px_32px_rgba(0,242,254,0.22),0_4px_24px_rgba(232,28,255,0.2)] hover:scale-[1.03] active:scale-[0.98] transition-transform"
        style={{
          background: "linear-gradient(120deg, #00F2FE, #7C3AED, #E81CFF)",
        }}
        aria-expanded={open}
        aria-label="Ask Synaptron chatbot"
      >
        <span className="flex items-center gap-2 rounded-full bg-[#090B1A] px-4 py-2.5 text-sm font-semibold text-[#F4F6FC]">
          {open ? (
            <X className="h-4 w-4 text-[#9CA6C4]" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-[#34D399] animate-pulse" />
          )}
          <span className="text-xs sm:text-sm whitespace-nowrap">
            {open ? "Close chat" : "💬 Ask Synaptron"}
          </span>
        </span>
      </button>
    </div>
  );
}
