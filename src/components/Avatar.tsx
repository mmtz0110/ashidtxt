import Image from "next/image";

interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: 24 | 30 | 32 | 36 | 48 | 54 | 64 | 72;
}

const sizeClasses = {
  24: "size-6 text-[9px]",
  30: "size-[30px] text-[10px]",
  32: "size-8 text-[11px]",
  36: "size-9 text-xs",
  48: "size-12 text-base",
  54: "size-[54px] text-lg",
  64: "size-16 text-lg",
  72: "size-[72px] text-xl",
};

export function Avatar({ name, imageUrl, size = 32 }: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const safeImageUrl = imageUrl && /^https?:\/\//i.test(imageUrl) ? imageUrl : null;
  let canOptimize = false;
  if (safeImageUrl) {
    try {
      const url = new URL(safeImageUrl);
      canOptimize = url.protocol === "https:" && url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/posted_image/");
    } catch {
      canOptimize = false;
    }
  }

  return (
    <span
      aria-label={name}
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--accent-soft)] font-semibold text-[var(--accent)] ${sizeClasses[size]}`}
      role="img"
    >
      {safeImageUrl ? (
        <Image
          alt=""
          className="size-full object-cover"
          height={size}
          loading="lazy"
          src={safeImageUrl}
          unoptimized={!canOptimize}
          width={size}
        />
      ) : (
        initials || "A"
      )}
    </span>
  );
}
