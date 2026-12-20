import { NextRequest, NextResponse } from "next/server";
import { getPublishedPosts } from "@/lib/supabase/posts";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestedOffset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
  const offset =
    Number.isSafeInteger(requestedOffset) && requestedOffset >= 0
      ? Math.min(requestedOffset, 10_000)
      : 0;
  const viewer = await getViewer();
  const result = await getPublishedPosts(viewer?.id ?? null, offset);

  if (result.state !== "ready") {
    return NextResponse.json(
      { error: "Tulisan belum bisa dimuat." },
      { status: result.state === "unconfigured" ? 503 : 500 },
    );
  }

  return NextResponse.json({ posts: result.posts, hasMore: result.hasMore });
}
