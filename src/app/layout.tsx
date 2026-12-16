import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import { SiteHeader } from "@/components/SiteHeader";
import { getUnreadNotificationCount } from "@/lib/supabase/profile-data";
import { getViewer } from "@/lib/supabase/viewer";
import { Toaster } from "sonner";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ashidtxt.my.id";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ashidtxt | Catatan, karya, dan yapping",
    template: "%s | ashidtxt",
  },
  description: "Ruang untuk karya, catatan, dan percakapan kecil.",
  openGraph: {
    type: "website",
    siteName: "ashidtxt",
    title: "ashidtxt",
    description: "Ruang untuk karya, catatan, dan percakapan kecil.",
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
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
