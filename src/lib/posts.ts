export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<https?:\/\/[^>]+>/g, (url) => url.slice(1, -1))
    .replace(/<[^>]*>/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*(?:[-*+]\s+|\d+\.\s+)/gm, "")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getExcerpt(markdown: string, maxLength = 180): string {
  const text = markdownToPlainText(markdown);

  if (text.length <= maxLength) {
    return text;
  }

  const excerpt = text.slice(0, maxLength + 1);
  const boundary = excerpt.lastIndexOf(" ");
  return excerpt.slice(0, boundary > 0 ? boundary : maxLength).trimEnd();
}

export function getReadingTimeMinutes(markdown: string): number {
  const words = markdownToPlainText(markdown).match(/\S+/g)?.length ?? 0;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatRelativeTime(value: string, now = Date.now()): string {
  const elapsed = Math.max(0, now - new Date(value).getTime());

  if (elapsed < 60_000) return "baru saja";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)} mnt lalu`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}j`;
  if (elapsed < 604_800_000) return `${Math.floor(elapsed / 86_400_000)} hari lalu`;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}