"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { cn, shortenUid } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/uncharted", label: "Uncharted" },
  { href: "/skunkworks", label: "Skunkworks" },
  { href: "/arena", label: "Arena" },
  { href: "/beacon", label: "Beacon" },
  { href: "/avengers", label: "Avengers" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isConfigured, user, profile, isAdmin, synapStars, pendingCount, signOutUser } =
    useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    router.replace("/");
  };

  const displayName = profile?.displayName || user?.displayName || "Member";
  const email = profile?.email || user?.email || "";

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-navy-950/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/home"
          className="flex items-center gap-2.5 group shrink-0"
          aria-label="Synaptron Home"
        >
          <img
            src="/icon.svg"
            alt=""
            className="h-7 w-7 object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-display text-base font-semibold tracking-[0.12em] text-ink-primary group-hover:text-cyan-synapse transition-colors">
            Synaptron
          </span>
        </Link>

        {/* Center links */}
        <nav className="hidden lg:flex items-center h-full gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative flex h-full items-center px-3.5 text-sm font-medium transition-colors",
                  active
                    ? "text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                {link.label}
                {active && (
                  <span
                    className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full"
                    style={{
                      background: "linear-gradient(90deg, #00D9FF, #E040FB)",
                    }}
                  />
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                "relative flex h-full items-center gap-1.5 px-3.5 text-sm font-medium transition-colors",
                pathname === "/admin"
                  ? "text-[#E040FB]"
                  : "text-ink-secondary hover:text-[#E040FB]"
              )}
            >
              <span>Admin</span>
              {pendingCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E040FB]/20 px-1.5 text-[11px] font-semibold text-[#F291FF] tabular-nums">
                  {pendingCount}
                </span>
              )}
              {pathname === "/admin" && (
                <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#E040FB]" />
              )}
            </Link>
          )}
        </nav>

        {/* Right: SynapStars + account menu */}
        <div className="flex items-center gap-3 shrink-0">
          {isConfigured ? (
            <>
              <Link
                href="/home#synapstars"
                title="Your SynapStars"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 text-xs font-medium text-ink-primary hover:border-cyan-synapse/45 transition"
              >
                <span className="text-cyan-synapse">★</span>
                <AnimatedCounter value={synapStars} className="tabular-nums font-semibold" />
              </Link>

              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary hover:bg-white/[0.05] transition"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <span className="max-w-[120px] truncate">{displayName.split(" ")[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#7E8AA8]" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-white/[0.1] bg-[#07061e]/96 p-2 shadow-2xl backdrop-blur-xl z-50"
                  >
                    <div className="px-3 py-2.5 border-b border-white/[0.08]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink-primary truncate">
                          {displayName}
                        </p>
                        {isAdmin && (
                          <span className="text-[11px] font-medium text-[#E040FB]">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-secondary truncate mt-0.5">{email}</p>
                      <p className="text-[11px] text-[#7E8AA8] mt-1">
                        ID: {shortenUid(user?.uid || "")}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/home#my-submissions"
                        className="block rounded-lg px-3 py-2 text-xs text-ink-secondary hover:bg-white/[0.06] hover:text-ink-primary transition"
                      >
                        My submissions
                      </Link>
                      <Link
                        href="/home#synapstars"
                        className="block rounded-lg px-3 py-2 text-xs text-ink-secondary hover:bg-white/[0.06] hover:text-ink-primary transition"
                      >
                        Your SynapStars
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href="/?setup=1"
              className="rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 text-xs font-medium text-ink-secondary hover:text-cyan-synapse hover:border-cyan-synapse/40 transition whitespace-nowrap"
            >
              Setup guide
            </Link>
          )}

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-white/[0.12] p-1.5 text-ink-primary hover:bg-white/[0.06] transition"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-navy-950/95 backdrop-blur-xl px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-lg px-3.5 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-white/[0.07] text-cyan-synapse"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-white/[0.04]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin"
                className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#E040FB] hover:bg-white/[0.04]"
              >
                <span>Admin</span>
                {pendingCount > 0 && (
                  <span className="text-xs font-semibold tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </Link>
            )}
          </div>

          {isConfigured ? (
            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink-primary truncate">{displayName}</p>
                <p className="text-xs text-ink-secondary truncate">{email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="border-t border-white/[0.08] pt-3 text-xs text-ink-secondary flex items-center justify-between gap-2">
              <span>Preview mode — Firebase not connected yet</span>
              <Link href="/?setup=1" className="text-cyan-synapse font-medium hover:underline shrink-0">
                Setup
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
