import { notFound, redirect } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { hasPublishingRole } from "@/lib/access";
import { getPostForEditor } from "@/lib/supabase/posts";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export default async function WritePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fwrite");
  if (!hasPublishingRole(viewer.role)) redirect("/");

  const { edit } = await searchParams;
  const post = edit ? await getPostForEditor(edit) : null;
  if (edit && !post) notFound();

  return <Editor post={post} viewer={viewer} />;
}
