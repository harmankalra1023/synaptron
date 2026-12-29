"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface SynapStarCoreProps {
  stars: number;
}

/**
 * Animated orbital SynapStar constellation.
 * Stars light up and orbit smoothly around the core as real Firestore
 * `synapStars` increase. Stays lively and calm even at 0 stars.
 */
export function SynapStarCore({ stars }: SynapStarCoreProps) {
  const prefersReduced = useReducedMotion();
  const safeStars = Math.max(0, Math.floor(stars || 0));

  // Show up to 12 orbital constellation nodes; ignite proportionally to real stars
  const litCount = Math.min(12, safeStars === 0 ? 0 : Math.max(1, Math.ceil(safeStars / 12)));

  const nodes = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const ring = i % 2;
      const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const rx = ring === 0 ? 64 : 88;
      const ry = ring === 0 ? 44 : 62;
      return {
        id: i,
        x: 110 + Math.cos(angle) * rx,
        y: 110 + Math.sin(angle) * ry,
        lit: i < litCount,
        color: i % 2 === 0 ? "#00D9FF" : "#E040FB",
        delay: i * 0.14,
      };
    });
  }, [litCount]);

  return (
    <div className="relative h-52 w-52 sm:h-56 sm:w-56 shrink-0 flex items-center justify-center select-none">
      {/* Ambient soft glow */}
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full blur-2xl opacity-45"
        style={{
          background:
            "radial-gradient(circle, rgba(0,217,255,0.28) 0%, rgba(157,78,221,0.22) 52%, transparent 75%)",
        }}
      />

      <svg
        viewBox="0 0 220 220"
        className="relative h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="coreStarGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="52%" stopColor="#9D4EDD" />
            <stop offset="100%" stopColor="#E040FB" />
          </linearGradient>
        </defs>

        {/* Outer gentle rotating ring */}
        <motion.g
          style={{ transformOrigin: "110px 110px" }}
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ duration: 34, ease: "linear", repeat: Infinity }}
        >
          <ellipse
            cx="110"
            cy="110"
            rx="88"
            ry="62"
            fill="none"
            stroke="url(#coreStarGrad)"
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="4 7"
            transform="rotate(-18 110 110)"
          />
          {nodes
            .filter((_, i) => i % 2 === 1)
            .map((n) => (
              <circle
                key={n.id}
                cx={n.x}
                cy={n.y}
                r={n.lit ? 4.4 : 2.3}
                fill={n.lit ? n.color : "rgba(255,255,255,0.22)"}
                style={
                  n.lit
                    ? { filter: `drop-shadow(0 0 6px ${n.color})` }
                    : undefined
                }
              />
            ))}
        </motion.g>

        {/* Inner counter-rotating ring */}
        <motion.g
          style={{ transformOrigin: "110px 110px" }}
          animate={prefersReduced ? undefined : { rotate: -360 }}
          transition={{ duration: 24, ease: "linear", repeat: Infinity }}
        >
          <ellipse
            cx="110"
            cy="110"
            rx="64"
            ry="44"
            fill="none"
            stroke="url(#coreStarGrad)"
            strokeWidth="1.2"
            strokeOpacity="0.58"
            transform="rotate(20 110 110)"
          />
          {nodes
            .filter((_, i) => i % 2 === 0)
            .map((n) => (
              <circle
                key={n.id}
                cx={n.x}
                cy={n.y}
                r={n.lit ? 4.6 : 2.5}
                fill={n.lit ? n.color : "rgba(255,255,255,0.28)"}
                style={
                  n.lit
                    ? { filter: `drop-shadow(0 0 7px ${n.color})` }
                    : undefined
                }
              />
            ))}
        </motion.g>

        {/* Central glowing 4-point SynapStar */}
        <motion.g
          style={{ transformOrigin: "110px 110px" }}
          animate={
            prefersReduced
              ? undefined
              : { scale: [1, 1.07, 1], rotate: [0, 8, 0, -8, 0] }
          }
          transition={{ duration: 5.5, ease: "easeInOut", repeat: Infinity }}
        >
          <path
            d="M110 74 L118 102 L146 110 L118 118 L110 146 L102 118 L74 110 L102 102 Z"
            fill="url(#coreStarGrad)"
            style={{ filter: "drop-shadow(0 0 14px rgba(0,217,255,0.45))" }}
          />
          <circle cx="110" cy="110" r="6" fill="#F4F7FF" />
        </motion.g>
      </svg>
    </div>
  );
}
