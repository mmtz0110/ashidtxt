import { describe, expect, it } from "vitest";
import { hasAdminRole, safeRedirectPath } from "../src/lib/access";

describe("admin access", () => {
  it("allows only the admin role into the writer", () => {
    expect(hasAdminRole("admin")).toBe(true);
    expect(hasAdminRole("author")).toBe(false);
    expect(hasAdminRole("reader")).toBe(false);
    expect(hasAdminRole(null)).toBe(false);
    expect(hasAdminRole(undefined)).toBe(false);
  });

  it("keeps OAuth redirects on the site", () => {
    expect(safeRedirectPath("/write")).toBe("/write");
    expect(safeRedirectPath("/post/slug?from=login#comments")).toBe(
      "/post/slug?from=login#comments",
    );
    expect(safeRedirectPath("https://example.com/steal-session")).toBe("/");
    expect(safeRedirectPath("//example.com/steal-session")).toBe("/");
    expect(safeRedirectPath("/\\\\example.com/steal-session")).toBe("/");
  });
});