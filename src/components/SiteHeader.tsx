"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bell, Feather, Menu, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { hasPublishingRole } from "@/lib/access";
import type { Viewer } from "@/lib/types";

export function SiteHeader({
  viewer,
  unreadCount = 0,
}: {
  viewer: Viewer | null;
  unreadCount?: number;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (pathname.startsWith("/post/")) return null;

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-[var(--line)] bg-[var(--page)]">
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex h-full w-full max-w-7xl items-center justify-between px-4 sm:px-6"
      >
        <Link
          className="shrink-0 font-serif text-[1.55rem] font-semibold leading-none text-[var(--ink)]"
          href="/"
        >
          ashidtxt
        </Link>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 md:flex">
            {viewer ? (
              <>
                <Link aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"} className="relative grid size-11 place-items-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10" href="/notifications">
                  <Bell aria-hidden="true" size={21} />
                  {unreadCount > 0 ? <span className="absolute right-0 top-0 min-w-5 rounded-full bg-[var(--accent)] px-1 py-0.5 text-center text-[10px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
                </Link>
                <Link aria-label={`Profil ${viewer.fullName}`} className="grid size-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10" href="/profile">
                  <Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={36} />
                </Link>
                <ThemeToggle />
                <SignOutButton />
              </>
            ) : (
              <>
                <ThemeToggle />
                <Link className="min-h-11 rounded-full bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--page)]" href="/login">Masuk</Link>
              </>
            )}
          </div>
          <button
            aria-controls="mobile-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="grid size-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
          </button>
        </div>
      </nav>
      {menuOpen ? (
        <div className="absolute inset-x-0 top-full border-b border-[var(--line)] bg-[var(--page)] p-4 shadow-lg md:hidden" id="mobile-navigation">
          <nav aria-label="Navigasi mobile" className="mx-auto grid max-w-7xl gap-1">
            <Link className="flex min-h-12 items-center rounded-lg px-3 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" href="/" onClick={() => setMenuOpen(false)}>Beranda</Link>
            {viewer ? (
              <>
                <Link aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"} className="flex min-h-12 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" href="/notifications" onClick={() => setMenuOpen(false)}><span className="flex items-center gap-2">Notifikasi{unreadCount > 0 ? <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}</span><Bell aria-hidden="true" size={21} /></Link>
                <Link className="flex min-h-12 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" href="/profile" onClick={() => setMenuOpen(false)}><span>Profil</span><Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={30} /></Link>
                {hasPublishingRole(viewer.role) ? <Link className="flex min-h-12 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" href="/write" onClick={() => setMenuOpen(false)}><span>Tulis</span><Feather aria-hidden="true" size={20} /></Link> : null}
                <div className="flex min-h-12 items-center justify-between rounded-lg px-3"><span className="text-sm font-medium">Tema</span><ThemeToggle /></div>
                <div className="flex min-h-12 items-center justify-between rounded-lg px-3"><span className="text-sm font-medium">Keluar</span><SignOutButton onSignOut={() => setMenuOpen(false)} /></div>
              </>
            ) : (
              <>
                <div className="flex min-h-12 items-center justify-between rounded-lg px-3"><span className="text-sm font-medium">Tema</span><ThemeToggle /></div>
                <Link className="mt-2 flex min-h-11 items-center justify-center rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)]" href="/login" onClick={() => setMenuOpen(false)}>Masuk</Link>
              </>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
