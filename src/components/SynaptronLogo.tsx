"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface SynaptronLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
  priority?: boolean;
  alt?: string;
}

const dimensionMap = {
  sm: { width: 140, height: 93, cls: "h-9 w-auto" },
  md: { width: 220, height: 147, cls: "h-16 w-auto" },
  lg: { width: 320, height: 213, cls: "h-28 w-auto" },
  hero: { width: 520, height: 347, cls: "w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] h-auto" },
};

export function SynaptronLogo({
  className,
  size = "md",
  priority = false,
  alt = "Synaptron — Robotics, Research, Innovation",
}: SynaptronLogoProps) {
  const { width, height, cls } = dimensionMap[size];

  return (
    <Image
      src="/images/synaptron-logo-transparent.png"
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      draggable={false}
      className={cn(
        "block object-contain select-none logo-seamless pointer-events-none",
        cls,
        className
      )}
    />
  );
}
