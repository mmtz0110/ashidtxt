import type { Post } from "@/lib/types";

export function getStoryMusicEmbedUrl(post: Post) {
  if (!post.music_url || !post.music_provider) return null;

  try {
    const url = new URL(post.music_url);
    if (post.music_provider === "spotify" && ["open.spotify.com", "spotify.com"].includes(url.hostname)) {
      const match = url.pathname.match(/^\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)\/?$/);
      if (!match) return null;
      return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&autoplay=1`;
    }
    if (post.music_provider === "youtube" && ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(url.hostname)) {
      const videoId = url.hostname === "youtu.be"
        ? url.pathname.split("/").filter(Boolean)[0]
        : url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null;
      return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1`;
    }
  } catch {
    return null;
  }
  return null;
}

export function StoryMusicPlayer({ post }: { post: Post }) {
  const embedUrl = getStoryMusicEmbedUrl(post);
  if (!embedUrl) return null;

  return (
    <section aria-label={`Lagu Shidstory dari ${post.music_provider === "spotify" ? "Spotify" : "YouTube"}`} className="mt-4 mb-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
      <p className="mb-2 px-1 text-sm font-semibold">{post.music_title || "Lagu Shidstory"}<span className="ml-2 text-xs font-medium text-[var(--muted)]">· {post.music_provider === "spotify" ? "Spotify" : "YouTube"}</span></p>
      <iframe
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share"
        className="block w-full rounded-xl"
        height={post.music_provider === "spotify" ? 152 : 200}
        loading="lazy"
        src={embedUrl}
        title={`Pemutar lagu ${post.music_provider === "spotify" ? "Spotify" : "YouTube"}`}
      />
    </section>
  );
}
