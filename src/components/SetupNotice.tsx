"use client";

import React from "react";
import { SynaptronLogo } from "@/components/SynaptronLogo";
import { OWNER_EMAIL, REQUIRED_ADMIN_FIREBASE_KEYS } from "@/lib/env";

interface SetupNoticeProps {
  missingKeys: string[];
  compact?: boolean;
}

export function SetupNotice({ missingKeys, compact = false }: SetupNoticeProps) {
  return (
    <div
      className={
        compact
          ? "frost-surface rounded-xl p-6 max-w-2xl mx-auto"
          : "min-h-screen flex items-center justify-center px-4 py-14 relative overflow-hidden"
      }
    >
      <div className="w-full max-w-2xl relative z-10 space-y-6">
        {!compact && (
          <div className="flex flex-col items-center text-center">
            <SynaptronLogo size="md" />
            <p className="mt-2 text-sm text-ink-secondary">Synaptron · IIIT Raichur</p>
          </div>
        )}

        <div className="frost-surface rounded-xl overflow-hidden">
          <div className="border-b border-white/[0.08] px-6 py-5 space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-ink-primary">
              Connect Firebase to turn on sign-in
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Copy{" "}
              <code className="px-1.5 py-0.5 rounded bg-navy-950/90 text-cyan-synapse text-xs">
                .env.example
              </code>{" "}
              to{" "}
              <code className="px-1.5 py-0.5 rounded bg-navy-950/90 text-cyan-synapse text-xs">
                .env.local
              </code>
              , paste your keys below, and restart the server. Full steps are in{" "}
              <strong className="text-ink-primary">SETUP.md</strong>.
            </p>
          </div>

          <div className="px-6 py-5 border-b border-white/[0.08] space-y-3">
            <p className="text-xs font-medium text-ink-secondary">
              Missing web keys in .env.local
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {missingKeys.map((key) => (
                <div
                  key={key}
                  className="rounded-lg bg-navy-950/60 border border-white/[0.08] px-3 py-2 font-mono text-[11px] sm:text-xs text-ink-primary break-words"
                >
                  {key}
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 py-5 space-y-2">
            <p className="text-xs font-medium text-ink-secondary">
              Server keys needed for saving submissions &amp; awarding stars
            </p>
            <ul className="space-y-1 text-xs font-mono text-ink-secondary">
              {REQUIRED_ADMIN_FIREBASE_KEYS.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
            <p className="text-xs text-[#7E8AA8] pt-1">
              Owner email: <span className="text-cyan-synapse">{OWNER_EMAIL}</span>{" "}
              (always allowed to sign in as admin).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
