"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export function SectionArt({
  kind,
}: {
  kind: "uncharted" | "skunkworks" | "arena" | "beacon";
}) {
  const reduced = useReducedMotion();

  if (kind === "uncharted") {
    return (
      <svg
        viewBox="0 0 180 120"
        className="pointer-events-none absolute right-0 top-0 h-32 w-44 opacity-55 group-hover:opacity-90 transition-opacity duration-300"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="saUncharted" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#00F2FE" stopOpacity="0" />
            <stop offset="100%" stopColor="#00F2FE" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path
          d="M 16 104 Q 72 80 112 42 T 168 18"
          fill="none"
          stroke="url(#saUncharted)"
          strokeWidth="1.6"
          strokeDasharray="4 6"
        />
        <motion.g
          animate={reduced ? undefined : { x: [0, 4, 0], y: [0, -4, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            d="M 134 24 L 162 16 L 146 42 L 142 30 Z"
            fill="rgba(0,242,254,0.22)"
            stroke="#00F2FE"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </motion.g>
        <circle cx="84" cy="64" r="2.6" fill="#00F2FE" />
        <circle cx="116" cy="40" r="2" fill="#7C3AED" />
        <circle cx="158" cy="56" r="1.8" fill="#FBBF24" />
      </svg>
    );
  }

  if (kind === "skunkworks") {
    return (
      <svg
        viewBox="0 0 160 120"
        className="pointer-events-none absolute -right-2 -top-2 h-32 w-40 opacity-55 group-hover:opacity-90 transition-opacity duration-300"
        aria-hidden="true"
      >
        <g className="orbit-slow" style={{ transformOrigin: "106px 52px" }}>
          <circle cx="106" cy="52" r="34" fill="none" stroke="#E81CFF" strokeOpacity="0.55" strokeWidth="1.3" strokeDasharray="6 6" />
          <circle cx="106" cy="18" r="2.5" fill="#E81CFF" />
          <circle cx="106" cy="86" r="2.5" fill="#00F2FE" />
        </g>
        <g className="orbit-reverse" style={{ transformOrigin: "106px 52px" }}>
          <circle cx="106" cy="52" r="19" fill="rgba(232,28,255,0.12)" stroke="#E81CFF" strokeWidth="1.3" />
          <circle cx="106" cy="52" r="4" fill="#F4F6FC" />
        </g>
      </svg>
    );
  }

  if (kind === "arena") {
    return (
      <svg
        viewBox="0 0 160 120"
        className="pointer-events-none absolute right-0 top-0 h-32 w-40 opacity-55 group-hover:opacity-95 transition-opacity duration-300"
        aria-hidden="true"
      >
        <circle cx="116" cy="48" r="38" fill="none" stroke="#FBBF24" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="116" cy="48" r="24" fill="rgba(251,191,36,0.12)" stroke="#FBBF24" strokeOpacity="0.6" strokeWidth="1.3" />
        <path
          d="M 106 38 H 126 V 49 A 10 10 0 0 1 106 49 Z M 116 59 V 66 M 108 66 H 124"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 160 120"
      className="pointer-events-none absolute right-0 top-0 h-32 w-40 opacity-55 group-hover:opacity-95 transition-opacity duration-300"
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx="114"
          cy="50"
          r="14"
          fill="none"
          stroke="#34D399"
          strokeWidth="1.3"
          initial={{ scale: 0.7, opacity: 0.7 }}
          animate={
            reduced
              ? { scale: 1 + i * 0.7, opacity: 0.35 - i * 0.1 }
              : { scale: [0.65, 2.8], opacity: [0.7, 0] }
          }
          transition={{ duration: 3.6, delay: i * 1.1, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
      <circle cx="114" cy="50" r="4" fill="#34D399" />
    </svg>
  );
}

/**
 * Charming custom SVG beacon tower emitting gentle signal waves under a starry sky
 * for the Beacon empty state.
 */
export function BeaconTowerArt() {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 260 140" className="h-32 w-60 mx-auto" aria-hidden="true">
      <defs>
        <linearGradient id="towerGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#00F2FE" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Starry sky dots */}
      {[
        [34, 28, 1.8, "#FBBF24"],
        [62, 52, 1.4, "#F4F6FC"],
        [90, 22, 1.6, "#00F2FE"],
        [182, 24, 1.7, "#E81CFF"],
        [214, 48, 1.5, "#F4F6FC"],
        [232, 26, 2, "#34D399"],
      ].map(([cx, cy, r, fill], idx) => (
        <circle key={idx} cx={Number(cx)} cy={Number(cy)} r={Number(r)} fill={String(fill)} opacity="0.7" />
      ))}

      {/* Gentle pulsing signal waves */}
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx="130"
          cy="56"
          r="12"
          fill="none"
          stroke="#34D399"
          strokeWidth="1.4"
          initial={{ scale: 0.8, opacity: 0.75 }}
          animate={
            reduced
              ? { scale: 1.2 + i * 0.9, opacity: 0.35 - i * 0.1 }
              : { scale: [0.8, 3.8], opacity: [0.75, 0] }
          }
          transition={{ duration: 3.4, delay: i * 1.1, repeat: Infinity, ease: "easeOut" }}
        />
      ))}

      {/* Beacon tower silhouette */}
      <path d="M 118 118 L 126 62 H 134 L 142 118 Z" fill="url(#towerGrad)" opacity="0.85" />
      <line x1="112" y1="118" x2="148" y2="118" stroke="#34D399" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="130" cy="56" r="5" fill="#34D399" />
      <circle cx="130" cy="56" r="2.2" fill="#F4F6FC" />
    </svg>
  );
}
