import { NextRequest, NextResponse } from "next/server";
import { getPostComments, getPublishedPost } from "@/lib/supabase/posts";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  const requestedOffset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
  const offset =
    Number.isSafeInteger(requestedOffset) && requestedOffset >= 0
      ? Math.min(requestedOffset, 10_000)
      : 0;

  if (!slug) {
    return NextResponse.json({ error: "Slug tulisan diperlukan." }, { status: 400 });
  }

  const { post, state } = await getPublishedPost(slug);
  if (state !== "ready") {
    return NextResponse.json(
      { error: "Komentar belum bisa dimuat." },
      { status: state === "unconfigured" ? 503 : 500 },
    );
  }
  if (!post) {
    return NextResponse.json({ error: "Tulisan tidak ditemukan." }, { status: 404 });
  }

  const page = await getPostComments(post.id, offset);
  return NextResponse.json(page);
}
