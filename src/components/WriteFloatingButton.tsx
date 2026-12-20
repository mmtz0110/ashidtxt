"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Feather } from "lucide-react";
import { hasPublishingRole } from "@/lib/access";
import type { Viewer } from "@/lib/types";

export function WriteFloatingButton({ viewer }: { viewer: Viewer | null }) {
  const pathname = usePathname();
  if (!viewer || !hasPublishingRole(viewer.role) || pathname.startsWith("/post/")) return null;

  return (
    <Link
      className="fixed bottom-5 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:bottom-7 sm:right-7 sm:min-h-14 sm:px-5 sm:text-base"
      href="/write"
    >
      <Feather aria-hidden="true" size={21} />
      <span>Tulis</span>
    </Link>
  );
}
