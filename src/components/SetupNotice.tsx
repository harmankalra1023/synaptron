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
          ? "surface-card rounded-xl p-6 max-w-2xl mx-auto"
          : "min-h-screen flex items-center justify-center px-4 py-14 bg-[#0B0D12]"
      }
    >
      <div className="w-full max-w-2xl space-y-6">
        {!compact && (
          <div className="flex flex-col items-center text-center">
            <SynaptronLogo size="md" priority />
            <p className="mt-2 text-sm text-[#A1A7B8]">Synaptron · IIIT Raichur</p>
          </div>
        )}

        <div className="surface-card rounded-xl overflow-hidden">
          <div className="border-b border-white/[0.08] px-6 py-5 space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
              Connect Firebase to enable sign-in and saving
            </h2>
            <p className="text-sm text-[#A1A7B8] leading-relaxed">
              Copy <code className="px-1.5 py-0.5 rounded bg-[#0B0D12] text-sky-400 text-xs">.env.example</code>{" "}
              to <code className="px-1.5 py-0.5 rounded bg-[#0B0D12] text-sky-400 text-xs">.env.local</code>, fill in the keys below, and restart the server. Full steps are in <strong className="text-[#F3F4F6]">SETUP.md</strong>.
            </p>
          </div>

          <div className="px-6 py-5 border-b border-white/[0.08] space-y-3">
            <p className="text-xs font-medium text-[#A1A7B8]">
              Missing web keys in .env.local
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {missingKeys.map((key) => (
                <div
                  key={key}
                  className="rounded-lg bg-[#0B0D12] border border-white/[0.08] px-3 py-2 font-mono text-[11px] sm:text-xs text-[#F3F4F6] break-words"
                >
                  {key}
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 py-5 space-y-2">
            <p className="text-xs font-medium text-[#A1A7B8]">
              Server keys needed for saving submissions, doubts, and roles
            </p>
            <ul className="space-y-1 text-xs font-mono text-[#A1A7B8]">
              {REQUIRED_ADMIN_FIREBASE_KEYS.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
            <p className="text-xs text-[#788096] pt-1">
              Primary Owner: <span className="text-sky-400">{OWNER_EMAIL}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
