export function hasAdminRole(
  role: string | null | undefined,
): role is "admin" {
  return role === "admin";
}

export function hasPublishingRole(
  role: string | null | undefined,
): role is "admin" | "author" {
  return role === "admin" || role === "author";
}

export function safeRedirectPath(value: string | null | undefined): string {
  if (!value) return "/";

  try {
    const origin = "https://ashidtxt.my.id";
    const target = new URL(value, origin);
    if (target.origin !== origin || !value.startsWith("/")) return "/";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
