"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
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
  if (pathname.startsWith("/post/")) return null;

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-[var(--line)] bg-[var(--page)]">
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex h-full w-full max-w-[680px] items-center justify-between px-4"
      >
        <Link
          className="shrink-0 font-serif text-[1.55rem] font-semibold leading-none text-[var(--ink)]"
          href="/"
        >
          ashidtxt
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {viewer ? (
            <>
              <Link
                aria-label={`Profil ${viewer.fullName}`}
                className="grid size-10 place-items-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                href="/profile"
              >
                <Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={30} />
              </Link>
              <Link
                aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"}
                className="relative grid min-h-11 min-w-10 place-items-center rounded-full px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10 sm:flex"
                href="/notifications"
              >
                <Bell aria-hidden="true" className="sm:hidden" size={18} />
                <span className="hidden sm:inline">Notifikasi</span>
                {unreadCount > 0 ? (
                  <span className="absolute right-0 top-0 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white sm:static sm:ml-1">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}
          {viewer && hasPublishingRole(viewer.role) ? (
            <Link
              className="rounded-full px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
              href="/write"
            >
              Tulis
            </Link>
          ) : null}
          {viewer ? (
            <>
              <span className="hidden max-w-36 truncate text-sm font-medium sm:inline">
                {viewer.fullName}
              </span>
              <SignOutButton />
            </>
          ) : (
            <Link
              className="flex min-h-11 items-center rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              href="/login"
            >
              Masuk
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
