"use client";

import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type StudioAccent = "cyan" | "magenta" | "amber" | "mint" | "violet" | "multi";

const ACCENT_MAP: Record<StudioAccent, { glow: string; border: string; rim: string }> = {
  cyan: {
    glow: "rgba(0, 242, 254, 0.16)",
    border: "hover:border-[#00F2FE]/45",
    rim: "rgba(0, 242, 254, 0.38)",
  },
  magenta: {
    glow: "rgba(232, 28, 255, 0.16)",
    border: "hover:border-[#E81CFF]/45",
    rim: "rgba(232, 28, 255, 0.38)",
  },
  amber: {
    glow: "rgba(251, 191, 36, 0.15)",
    border: "hover:border-[#FBBF24]/45",
    rim: "rgba(251, 191, 36, 0.35)",
  },
  mint: {
    glow: "rgba(52, 211, 153, 0.15)",
    border: "hover:border-[#34D399]/45",
    rim: "rgba(52, 211, 153, 0.35)",
  },
  violet: {
    glow: "rgba(124, 58, 237, 0.18)",
    border: "hover:border-[#A78BFA]/45",
    rim: "rgba(124, 58, 237, 0.4)",
  },
  multi: {
    glow: "rgba(0, 242, 254, 0.14)",
    border: "hover:border-white/25",
    rim: "rgba(232, 28, 255, 0.35)",
  },
};

export function StudioCard({
  children,
  className,
  accent = "cyan",
  lift = true,
}: {
  children: React.ReactNode;
  className?: string;
  accent?: StudioAccent;
  lift?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const a = ACCENT_MAP[accent];

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current || e.pointerType === "touch") return;
    const r = ref.current.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - r.left) / Math.max(r.width, 1)) * 100,
      y: ((e.clientY - r.top) / Math.max(r.height, 1)) * 100,
      active: true,
    });
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={() => setSpot((s) => ({ ...s, active: false }))}
      whileHover={lift && !reduced ? { y: -4 } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className={cn(
        "group relative overflow-hidden rounded-2xl bg-white/[0.03] backdrop-blur-xl border border-white/[0.09] transition-colors duration-300",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]",
        a.border,
        className
      )}
    >
      {/* Cursor-following radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(320px circle at ${spot.x}% ${spot.y}%, ${a.glow}, transparent 68%)`,
        }}
      />

      {/* Soft top edge tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] opacity-60 group-hover:opacity-100 transition-opacity"
        style={{
          background: `linear-gradient(90deg, transparent, ${a.rim}, transparent)`,
        }}
      />

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
