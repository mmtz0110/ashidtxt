import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export default async function OwnProfilePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fprofile");
  if (!viewer.username) redirect("/");
  redirect(`/profile/${encodeURIComponent(viewer.username)}`);
}
