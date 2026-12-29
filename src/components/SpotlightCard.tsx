"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: "cyan" | "violet";
  tilt?: boolean;
}

/**
 * Frosted glass interactive surface with smooth cursor-tracking cyan/magenta
 * sheen and gentle 3D spring tilt on desktop. Falls back gracefully under
 * prefers-reduced-motion or touch devices.
 */
export function SpotlightCard({
  children,
  className,
  accent = "cyan",
  tilt = true,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current || e.pointerType === "touch") return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    setSpot({ x: px * 100, y: py * 100, active: true });

    if (tilt && !prefersReduced) {
      rawRotateY.set((px - 0.5) * 6.5);
      rawRotateX.set((0.5 - py) * 6.5);
    }
  };

  const handleLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const sheenColor =
    accent === "cyan"
      ? "rgba(0, 217, 255, 0.16)"
      : "rgba(224, 64, 251, 0.16)";
  const rimColor =
    accent === "cyan"
      ? "rgba(0, 217, 255, 0.42)"
      : "rgba(224, 64, 251, 0.42)";

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={
        tilt && !prefersReduced
          ? { rotateX, rotateY, transformPerspective: 900 }
          : undefined
      }
      whileHover={prefersReduced ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      className={cn(
        "relative overflow-hidden rounded-xl bg-white/[0.03] backdrop-blur-md border border-white/[0.09] transition-colors duration-300",
        accent === "cyan"
          ? "hover:border-cyan-synapse/35"
          : "hover:border-[#E040FB]/35",
        className
      )}
    >
      {/* Surface radial spotlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${sheenColor}, transparent 68%)`,
        }}
      />

      {/* Subtle border rim highlight following cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          padding: "1px",
          background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, ${rimColor}, transparent 72%)`,
          WebkitMask:
            "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
