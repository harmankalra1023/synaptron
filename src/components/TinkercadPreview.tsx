"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { parseTinkercadUrl } from "@/lib/tinkercad";

interface TinkercadPreviewProps {
  url?: string;
  title?: string;
  compact?: boolean;
}

export function TinkercadPreview({
  url,
  title = "Tinkercad project preview",
  compact = false,
}: TinkercadPreviewProps) {
  if (!url || !url.trim()) return null;

  const parsed = parseTinkercadUrl(url);

  if (!parsed.isValid) {
    return (
      <div className="rounded-lg border-l-2 border-rose-400 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200 space-y-0.5">
        <p className="font-semibold text-rose-100">Only Tinkercad links work here</p>
        <p>
          {parsed.error || "Please paste a link from tinkercad.com or www.tinkercad.com."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/[0.1] bg-navy-950/75 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/[0.08]">
        <span className="text-xs font-medium text-ink-secondary">
          Tinkercad preview
        </span>
        {parsed.openUrl && (
          <a
            href={parsed.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-synapse hover:underline"
          >
            Open on Tinkercad
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {parsed.embedUrl ? (
        <div>
          <div className={compact ? "aspect-[16/9] w-full bg-navy-950" : "aspect-[16/10] w-full bg-navy-950"}>
            <iframe
              src={parsed.embedUrl}
              title={title}
              className="h-full w-full border-0"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups"
              allowFullScreen
            />
          </div>
          <p className="px-4 py-2 text-xs text-[#7E8AA8] border-t border-white/[0.06]">
            If this looks blank, your project might be private — tap{" "}
            <strong className="text-ink-secondary">Open on Tinkercad</strong> above.
          </p>
        </div>
      ) : (
        <div className="p-4 text-xs text-ink-secondary">
          Link verified. Use a <code className="text-cyan-synapse">/things/ID</code>{" "}
          share link if you want the 3D preview right inside the page.
        </div>
      )}
    </div>
  );
}
