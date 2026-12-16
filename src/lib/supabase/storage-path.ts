const postedImageMarker = "/storage/v1/object/public/posted_image/";

export function getPostedImagePath(publicUrl: string | null): string | null {
  if (!publicUrl) return null;

  try {
    const pathname = new URL(publicUrl).pathname;
    const markerIndex = pathname.indexOf(postedImageMarker);
    if (markerIndex < 0) return null;

    const path = decodeURIComponent(pathname.slice(markerIndex + postedImageMarker.length));
    const segments = path.split("/");
    if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) {
      return null;
    }
    return path;
  } catch {
    return null;
  }
}
