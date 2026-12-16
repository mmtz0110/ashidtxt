import Link from "next/link";
import { Bell, House, PenLine, UserRound } from "lucide-react";
import { hasPublishingRole } from "@/lib/access";
import type { Viewer } from "@/lib/types";

export function DesktopSidebarNav({ viewer }: { viewer: Viewer | null }) {
  return (
    <aside className="fixed bottom-0 left-0 top-14 z-30 hidden w-56 border-r border-[var(--line)] bg-[var(--page)] px-4 py-7 xl:block">
      <nav aria-label="Navigasi samping" className="space-y-1">
        <Link className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" href="/">
          <House aria-hidden="true" size={19} /> Beranda
        </Link>
        {viewer ? (
          <>
            <Link className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" href="/notifications">
              <Bell aria-hidden="true" size={19} /> Notifikasi
            </Link>
            <Link className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" href="/profile">
              <UserRound aria-hidden="true" size={19} /> Profil
            </Link>
            {hasPublishingRole(viewer.role) ? (
              <Link className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" href="/write">
                <PenLine aria-hidden="true" size={19} /> Tulis
              </Link>
            ) : null}
          </>
        ) : (
          <Link className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" href="/login">
            <UserRound aria-hidden="true" size={19} /> Masuk
          </Link>
        )}
      </nav>
    </aside>
  );
}
