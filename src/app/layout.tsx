import type { Metadata } from "next";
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

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const viewer = await getViewer();
  const unreadCount = viewer ? await getUnreadNotificationCount(viewer.id) : 0;

  return (
    <html lang="id">
      <body>
        <a className="skip-link" href="#main-content">
          Lewati ke konten
        </a>
        <SiteHeader unreadCount={unreadCount} viewer={viewer} />
        <DesktopSidebarNav viewer={viewer} />
        <div className="xl:pl-56">{children}</div>
        <WriteFloatingButton viewer={viewer} />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
