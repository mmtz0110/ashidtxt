import { redirect } from "next/navigation";
import { AdminApplicationQueue } from "@/components/profile/AdminApplicationQueue";
import { NotificationInbox } from "@/components/profile/NotificationInbox";
import { getPendingAuthorApplications, getUserNotifications } from "@/lib/supabase/profile-data";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fnotifications");

  const [notifications, applications] = await Promise.all([
    getUserNotifications(viewer.id),
    viewer.role === "admin" ? getPendingAuthorApplications() : Promise.resolve([]),
  ]);

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-[720px] px-4 py-8" id="main-content">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">ashidtxt</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold">Notifikasi</h1>
      {viewer.role === "admin" ? <AdminApplicationQueue applications={applications} /> : null}
      <NotificationInbox notifications={notifications} />
    </main>
  );
}
