"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export type PortalArtKind = "uncharted" | "skunkworks" | "arena" | "beacon";

/**
 * Subtle corner vector artwork nested inside each Explore tile (NOT an icon sticker).
 * Comes alive with gentle motion and brightens softly on tile hover.
 */
export function PortalTileArt({ kind }: { kind: PortalArtKind }) {
  const reduced = useReducedMotion();

  if (kind === "uncharted") {
    return (
      <svg
        viewBox="0 0 180 120"
        className="pointer-events-none absolute right-0 top-0 h-36 w-48 opacity-35 group-hover:opacity-70 transition-opacity duration-500"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="artUncharted" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00D9FF" stopOpacity="0" />
            <stop offset="100%" stopColor="#00D9FF" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <motion.path
          d="M12 108 Q64 82 96 48 T176 14"
          fill="none"
          stroke="url(#artUncharted)"
          strokeWidth="1.4"
          animate={reduced ? undefined : { pathLength: [0.55, 1, 0.55] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.ellipse
          cx="126"
          cy="48"
          rx="42"
          ry="18"
          fill="none"
          stroke="#00D9FF"
          strokeOpacity="0.35"
          strokeWidth="1"
          transform="rotate(-18 126 48)"
          animate={reduced ? undefined : { scale: [1, 1.07, 1] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle cx="96" cy="48" r="2.6" fill="#00D9FF" />
        <circle cx="152" cy="24" r="2" fill="#9D4EDD" />
      </svg>
    );
  }

  if (kind === "skunkworks") {
    return (
      <svg
        viewBox="0 0 160 140"
        className="pointer-events-none absolute -right-4 -top-4 h-40 w-44 opacity-35 group-hover:opacity-70 transition-opacity duration-500"
        aria-hidden="true"
      >
        <motion.g
          style={{ transformOrigin: "92px 68px" }}
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="92"
            cy="68"
            r="46"
            fill="none"
            stroke="#E040FB"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          <circle cx="92" cy="22" r="2.2" fill="#E040FB" />
          <circle cx="92" cy="114" r="2.2" fill="#00D9FF" />
        </motion.g>
        <motion.g
          style={{ transformOrigin: "92px 68px" }}
          animate={reduced ? undefined : { rotate: -360 }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="92"
            cy="68"
            r="28"
            fill="none"
            stroke="#9D4EDD"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <line x1="64" y1="68" x2="120" y2="68" stroke="#E040FB" strokeOpacity="0.3" strokeWidth="1" />
          <line x1="92" y1="40" x2="92" y2="96" stroke="#E040FB" strokeOpacity="0.3" strokeWidth="1" />
        </motion.g>
        <circle cx="92" cy="68" r="3" fill="#F4F7FF" fillOpacity="0.7" />
      </svg>
    );
  }

  if (kind === "arena") {
    return (
      <svg
        viewBox="0 0 160 140"
        className="pointer-events-none absolute -right-2 -top-2 h-40 w-44 opacity-35 group-hover:opacity-75 transition-opacity duration-500"
        aria-hidden="true"
      >
        {[0, 1, 2].map((idx) => (
          <motion.circle
            key={idx}
            cx="104"
            cy="56"
            r="16"
            fill="none"
            stroke="#00D9FF"
            strokeWidth="1.1"
            initial={{ scale: 0.6, opacity: 0.65 }}
            animate={
              reduced
                ? { scale: 1 + idx * 0.9, opacity: 0.32 - idx * 0.08 }
                : { scale: [0.6, 3.2], opacity: [0.65, 0] }
            }
            transition={{
              duration: 3.8,
              delay: idx * 1.25,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}
        <circle cx="104" cy="56" r="3" fill="#00D9FF" />
      </svg>
    );
  }

  // beacon
  return (
    <svg
      viewBox="0 0 180 120"
      className="pointer-events-none absolute right-0 top-0 h-36 w-48 opacity-35 group-hover:opacity-75 transition-opacity duration-500"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="artBeacon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9D4EDD" stopOpacity="0" />
          <stop offset="100%" stopColor="#E040FB" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((idx) => (
        <motion.path
          key={idx}
          d={`M0 ${42 + idx * 18} Q60 ${24 + idx * 18} 110 ${48 + idx * 16} T185 ${36 + idx * 18}`}
          fill="none"
          stroke="url(#artBeacon)"
          strokeWidth={idx === 0 ? "1.4" : "1"}
          animate={
            reduced
              ? undefined
              : {
                  y: [0, -5, 0],
                  opacity: [0.45, 0.9, 0.45],
                }
          }
          transition={{
            duration: 4.5 + idx * 0.8,
            delay: idx * 0.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
      <circle cx="142" cy="40" r="2.6" fill="#E040FB" />
    </svg>
  );
}
