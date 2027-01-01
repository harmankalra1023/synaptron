"use client";

import React from "react";
import Image from "next/image";

const ORBIT_PILLS = [
  { label: "🤖 Robotics", className: "top-6 left-2 sm:left-4", delay: "0s" },
  { label: "🔬 Research", className: "top-8 right-2 sm:right-4", delay: "1.1s" },
  { label: "⚡ Late-Night Builds", className: "bottom-8 left-0 sm:left-2", delay: "2.2s" },
  { label: "🚀 23 Makers", className: "bottom-6 right-2 sm:right-6", delay: "0.6s" },
];

/**
 * Showstopping Synaptron Lotus centerpiece with seamless edge blending,
 * warm cyan-violet-magenta bloom, delicate vector orbit arcs, and floating pills.
 */
export function LogoHalo() {
  return (
    <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center select-none">
      {/* Subtle, darker cyan -> violet -> magenta backlight bloom */}
      <div
        aria-hidden="true"
        className="absolute inset-8 rounded-full blur-3xl aurora-blob"
        style={{
          background:
            "radial-gradient(circle at 35% 48%, rgba(0,242,254,0.16) 0%, transparent 56%), radial-gradient(circle at 68% 46%, rgba(232,28,255,0.13) 0%, transparent 56%), radial-gradient(circle at 50% 60%, rgba(124,58,237,0.14) 0%, transparent 65%)",
        }}
      />

      {/* Soft dark vignette directly behind the logo so it sits on a deeper backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(4,5,14,0.68) 0%, rgba(4,5,14,0.34) 46%, transparent 76%)",
        }}
      />

      {/* Artistic delicate vector orbit arcs & spark dots */}
      <svg
        viewBox="0 0 420 420"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="haloGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00F2FE" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        <g className="orbit-slow">
          <ellipse
            cx="210"
            cy="210"
            rx="178"
            ry="136"
            fill="none"
            stroke="url(#haloGrad)"
            strokeWidth="1.2"
            strokeDasharray="6 12"
            transform="rotate(-14 210 210)"
          />
          <circle cx="38" cy="190" r="3.6" fill="#00F2FE" />
          <circle cx="378" cy="232" r="3.2" fill="#E81CFF" />
        </g>

        <g className="orbit-reverse">
          <ellipse
            cx="210"
            cy="210"
            rx="150"
            ry="168"
            fill="none"
            stroke="url(#haloGrad)"
            strokeWidth="1"
            strokeOpacity="0.55"
            strokeDasharray="48 24 12 24"
            transform="rotate(24 210 210)"
          />
          <circle cx="210" cy="42" r="3" fill="#FBBF24" />
          <circle cx="210" cy="378" r="2.8" fill="#34D399" />
        </g>
      </svg>

      {/* True transparent PNG floats directly over the aurora bloom with ZERO rectangle edge */}
      <div className="relative z-10 w-[82%] max-w-[350px] pointer-events-none">
        <Image
          src="/images/synaptron-logo-transparent.png"
          alt="Synaptron — Innovate Beyond Imagination · Research Park of IIIT Raichur"
          width={1379}
          height={792}
          priority
          draggable={false}
          className="w-full h-auto object-contain logo-seamless pointer-events-none"
        />
      </div>

      {/* Warm floating mini-pill badges */}
      {ORBIT_PILLS.map((pill) => (
        <span
          key={pill.label}
          style={{ animationDelay: pill.delay }}
          className={`float-gentle absolute z-20 ${pill.className} rounded-full border border-white/[0.14] bg-[#0B0D1F]/80 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-[#F4F6FC] shadow-lg whitespace-nowrap`}
        >
          {pill.label}
        </span>
      ))}
    </div>
  );
}
