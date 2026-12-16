"use client";

import { Link2 } from "lucide-react";
import { toast } from "sonner";

export function ShareButton({ slug }: { slug: string }) {
  async function copyLink() {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    try {
      await navigator.clipboard.writeText(
        `${baseUrl.replace(/\/$/, "")}/post/${encodeURIComponent(slug)}`,
      );
      toast.success("Tautan disalin");
    } catch {
      toast.error("Tautan belum bisa disalin dari browser ini.");
    }
  }

  return (
    <button
      className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
      onClick={copyLink}
      type="button"
    >
      <Link2 aria-hidden="true" size={17} />
      Bagikan
    </button>
  );
}