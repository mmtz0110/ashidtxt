"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BackButton() {
  const router = useRouter();

  function goBack() {
    const referrer = document.referrer;
    if (referrer && new URL(referrer).origin === window.location.origin) {
      router.back();
    } else {
      router.push("/");
    }
  }

  return (
    <button
      className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
      onClick={goBack}
      type="button"
    >
      <ArrowLeft aria-hidden="true" size={17} />
      Kembali
    </button>
  );
}