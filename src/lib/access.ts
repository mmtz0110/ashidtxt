export function hasAdminRole(
  role: string | null | undefined,
): role is "admin" {
  return role === "admin";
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