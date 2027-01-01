"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronDown, LogOut, Menu, Search, X } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { GlobalSearchModal } from "@/components/GlobalSearchModal";
import { getAdminSiteUrl } from "@/lib/env";
import { cn, getInitials, shortenUid } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/uncharted", label: "Research" },
  { href: "/skunkworks", label: "Robotics Lab" },
  { href: "/arena", label: "Hackathons" },
  { href: "/beacon", label: "Events" },
  { href: "/avengers", label: "Avengers" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isConfigured,
    user,
    profile,
    role,
    isAdmin,
    isMentorOrAdmin,
    synapStars,
    pendingCount,
    signOutUser,
  } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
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
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    router.replace("/");
  };

  const displayName = profile?.displayName || user?.displayName || "Member";
  const email = profile?.email || user?.email || "";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060711]/75 backdrop-blur-xl shadow-[0_1px_24px_rgba(0,242,254,0.04)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/home" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/icon.svg"
              alt=""
              className="h-7 w-7 object-contain shrink-0 group-hover:scale-105 transition-transform"
            />
            <span className="font-display text-base font-bold tracking-wide text-[#F4F6FC]">
              Synaptron
            </span>
          </Link>

          {/* Animated active pill indicator via Framer Motion layoutId */}
          <nav
            className="hidden lg:flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.025] p-1"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors",
                    active ? "text-[#F4F6FC]" : "text-[#9CA6C4] hover:text-[#F4F6FC]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-[#00F2FE]/35"
                      style={{
                        background:
                          "linear-gradient(120deg, rgba(0,242,254,0.18), rgba(124,58,237,0.22), rgba(232,28,255,0.16))",
                      }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs text-[#9CA6C4] hover:text-[#F4F6FC] hover:border-[#00F2FE]/40 transition"
              aria-label="Search (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-[#00F2FE]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-[#B8C0DC]">
                Ctrl+K
              </kbd>
            </button>

            {isConfigured && user ? (
              <>
                <Link
                  href="/home#synapstars"
                  title="Your SynapStars"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#00F2FE]/35 bg-[#00F2FE]/10 px-3 py-1.5 text-xs font-semibold text-[#F4F6FC] hover:bg-[#00F2FE]/15 transition"
                >
                  <img
                    src="/images/synapstar-emblem-transparent.png"
                    alt=""
                    className="h-4 w-4 object-contain"
                  />
                  <AnimatedCounter value={synapStars} className="tabular-nums" />
                </Link>

                <div className="relative hidden md:block" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] pl-1.5 pr-2.5 py-1 hover:border-[#7C3AED]/55 transition"
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                  >
                    <span
                      className="h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold text-[#060711]"
                      style={{
                        background: "linear-gradient(135deg, #00F2FE, #E81CFF)",
                      }}
                    >
                      {getInitials(displayName)}
                    </span>
                    <span className="max-w-[90px] truncate text-xs font-medium text-[#F4F6FC]">
                      {displayName.split(" ")[0]}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#7B84A3]" />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/[0.12] bg-[#0B0D1F]/95 backdrop-blur-xl p-2 shadow-2xl z-50"
                    >
                      <div className="px-3 py-2 border-b border-white/[0.08]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[#F4F6FC] truncate">
                            {displayName}
                          </p>
                          <span className="rounded-full bg-[#7C3AED]/25 px-2 py-0.5 text-[10px] font-semibold capitalize text-[#D8B4FE]">
                            {role}
                          </span>
                        </div>
                        <p className="text-xs text-[#9CA6C4] truncate mt-0.5">{email}</p>
                        <p className="text-[11px] text-[#7B84A3] mt-0.5">
                          ID: {shortenUid(user.uid)}
                        </p>
                      </div>

                      <div className="py-1 space-y-0.5">
                        <Link
                          href="/home#synapstars"
                          className="block rounded-xl px-3 py-2 text-xs text-[#9CA6C4] hover:bg-white/[0.06] hover:text-[#F4F6FC]"
                        >
                          Dashboard &amp; Stars
                        </Link>
                        {isMentorOrAdmin && (
                          <>
                            <Link
                              href="/admin"
                              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#00F2FE] hover:bg-[#00F2FE]/10"
                            >
                              <span>{isAdmin ? "Admin Panel" : "Mentor Queue"}</span>
                              {pendingCount > 0 && (
                                <span className="rounded-full bg-[#E81CFF]/25 px-1.5 py-0.5 text-[10px] text-[#F5A8FF]">
                                  {pendingCount}
                                </span>
                              )}
                            </Link>
                            <a
                              href={getAdminSiteUrl()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#E8ECFA] hover:bg-white/[0.06] hover:text-[#00F2FE]"
                            >
                              <span>Open Admin Portal ↗</span>
                            </a>
                          </>
                        )}
                      </div>

                      <div className="pt-1 border-t border-white/[0.08]">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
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
                href={isConfigured ? "/" : "/?setup=1"}
                className="hidden sm:inline-flex items-center rounded-full bg-white/[0.07] border border-white/[0.14] px-3.5 py-1.5 text-xs font-semibold text-[#F4F6FC] hover:border-[#00F2FE]/50 hover:bg-[#00F2FE]/10 transition"
              >
                {isConfigured ? "Sign In" : "Setup"}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex lg:hidden items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] p-2 text-[#F4F6FC]"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-white/[0.08] bg-[#060711]/96 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "rounded-xl px-3.5 py-2.5 text-sm font-medium border transition",
                      active
                        ? "border-[#00F2FE]/40 bg-[#00F2FE]/10 text-[#00F2FE]"
                        : "border-white/[0.06] bg-white/[0.02] text-[#9CA6C4] hover:text-[#F4F6FC]"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              {isMentorOrAdmin && (
                <>
                  <Link
                    href="/admin"
                    className="col-span-2 flex items-center justify-between rounded-xl border border-[#7C3AED]/45 bg-[#7C3AED]/15 px-3.5 py-2.5 text-sm font-medium text-[#E9D5FF]"
                  >
                    <span>{isAdmin ? "Admin Panel" : "Mentor Queue"}</span>
                    {pendingCount > 0 && <span className="text-xs">{pendingCount}</span>}
                  </Link>
                  <a
                    href={getAdminSiteUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 flex items-center justify-between rounded-xl border border-[#00F2FE]/35 bg-[#00F2FE]/10 px-3.5 py-2.5 text-sm font-medium text-[#00F2FE]"
                  >
                    <span>Open Admin Portal ↗</span>
                  </a>
                </>
              )}
            </div>

            {isConfigured && user ? (
              <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F6FC] truncate">{displayName}</p>
                  <p className="text-xs text-[#9CA6C4] truncate">{email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="border-t border-white/[0.08] pt-3 text-xs text-[#9CA6C4] flex items-center justify-between gap-2">
                <span>Preview mode</span>
                <Link href={isConfigured ? "/" : "/?setup=1"} className="text-[#00F2FE] font-medium">
                  {isConfigured ? "Sign in" : "Setup guide"}
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
