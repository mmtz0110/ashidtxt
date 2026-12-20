import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import { SiteHeader } from "@/components/SiteHeader";
import { DesktopSidebarNav } from "@/components/DesktopSidebarNav";
import { WriteFloatingButton } from "@/components/WriteFloatingButton";
import { getUnreadNotificationCount } from "@/lib/supabase/profile-data";
import { getViewer } from "@/lib/supabase/viewer";
import { Toaster } from "sonner";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ashidtxt.my.id";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ashidtxt | Deepshid dan Shidstory",
    template: "%s | ashidtxt",
  },
  description: "Ruang untuk Deepshid, Shidstory, dan percakapan kecil.",
  openGraph: {
    type: "website",
    siteName: "ashidtxt",
    title: "ashidtxt",
    description: "Ruang untuk Deepshid, Shidstory, dan percakapan kecil.",
  },
  twitter: { card: "summary_large_image" },
};

async function HeaderContent() {
  const viewer = await getViewer();
  const unreadCount = viewer ? await getUnreadNotificationCount(viewer.id) : 0;

  return (
    <>
      <SiteHeader unreadCount={unreadCount} viewer={viewer} />
      <DesktopSidebarNav viewer={viewer} />
      <WriteFloatingButton viewer={viewer} />
    </>
  );
}

function HeaderSkeleton() {
  return <header aria-hidden="true" className="sticky top-0 z-40 h-14 border-b border-[var(--line)] bg-[var(--page)]"><div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6"><span className="h-6 w-28 animate-pulse rounded bg-black/[0.08] dark:bg-white/[0.1]" /><span className="h-9 w-28 animate-pulse rounded-full bg-black/[0.06] dark:bg-white/[0.08]" /></div></header>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {

  return (
    <html lang="id">
      <body>
        <a className="skip-link" href="#main-content">
          Lewati ke konten
        </a>
        <Suspense fallback={<HeaderSkeleton />}>
          <HeaderContent />
        </Suspense>
        <div className="xl:pl-56">{children}</div>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
