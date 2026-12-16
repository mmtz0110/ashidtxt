import Image from "next/image";

interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: 24 | 32 | 36;
}

const sizeClasses = {
  24: "size-6 text-[9px]",
  32: "size-8 text-[11px]",
  36: "size-9 text-xs",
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
          src={safeImageUrl}
          unoptimized
          width={size}
        />
      ) : (
        initials || "A"
      )}
    </span>
  );
}