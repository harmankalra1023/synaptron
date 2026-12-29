"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SynaptronLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
  alt?: string;
}

const sizeMap = {
  sm: "h-9 w-auto max-w-[140px]",
  md: "h-14 w-auto max-w-[220px]",
  lg: "h-24 w-auto max-w-[340px]",
  hero: "h-44 sm:h-52 w-auto max-w-[440px]",
};

/**
 * Renders the official Synaptron logo blended directly into #040316–#070522
 * using mix-blend-screen and a feathered radial alpha mask (no rounded frame
 * or isolated stacking box edge).
 */
export function SynaptronLogo({
  className,
  size = "md",
  alt = "Synaptron — Robotics · Research · Innovation",
}: SynaptronLogoProps) {
  return (
    <img
      src="/images/synaptron-logo.jpg"
      alt={alt}
      draggable={false}
      className={cn(
        "block object-contain select-none logo-blend-mask pointer-events-none",
        sizeMap[size],
        className
      )}
    />
  );
}
