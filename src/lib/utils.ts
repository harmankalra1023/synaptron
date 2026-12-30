import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatShortDate(value: unknown): string {
  if (!value) return "—";
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) date = d;
  } else if (typeof value === "object" && value !== null) {
    const maybeTs = value as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof maybeTs.toDate === "function") {
      date = maybeTs.toDate();
    } else if (typeof maybeTs.seconds === "number") {
      date = new Date(maybeTs.seconds * 1000);
    } else if (typeof maybeTs._seconds === "number") {
      date = new Date(maybeTs._seconds * 1000);
    }
  }
  if (!date || Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export interface StarTier {
  name: "Explorer" | "Builder" | "Innovator" | "Luminary";
  min: number;
  next: number | null;
  progress: number;
  accent: string;
  description: string;
}

export function getStarTier(stars: number): StarTier {
  const safe = Math.max(0, Math.floor(stars || 0));
  if (safe < 25) {
    return {
      name: "Explorer",
      min: 0,
      next: 25,
      progress: Math.min(100, (safe / 25) * 100),
      accent: "#00D9FF",
      description: "Starting your Synaptron journey",
    };
  }
  if (safe < 75) {
    return {
      name: "Builder",
      min: 25,
      next: 75,
      progress: Math.min(100, ((safe - 25) / 50) * 100),
      accent: "#38BDF8",
      description: "Shipping ideas & contributing work",
    };
  }
  if (safe < 150) {
    return {
      name: "Innovator",
      min: 75,
      next: 150,
      progress: Math.min(100, ((safe - 75) / 75) * 100),
      accent: "#8B5CF6",
      description: "Driving research & robotics forward",
    };
  }
  return {
    name: "Luminary",
    min: 150,
    next: null,
    progress: 100,
    accent: "#D938FF",
    description: "Top-tier Synaptron contributor",
  };
}

export function toEpochMs(value: unknown): number {
  if (!value) return Date.now();
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof value === "object" && value !== null) {
    const obj = value as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof obj.toDate === "function") return obj.toDate().getTime();
    if (typeof obj.seconds === "number") return obj.seconds * 1000;
    if (typeof obj._seconds === "number") return obj._seconds * 1000;
  }
  return 0;
}

export function sortByCreatedDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => toEpochMs(b.createdAt) - toEpochMs(a.createdAt));
}

export function shortenUid(uid: string): string {
  if (!uid) return "—";
  if (uid.length <= 10) return uid;
  return `${uid.slice(0, 5)}…${uid.slice(-4)}`;
}
