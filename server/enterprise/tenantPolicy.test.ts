import { describe, expect, it } from "vitest";
import { canAccessOrganization, canManageOrganization } from "./tenantPolicy";

describe("tenant policy", () => {
  it("allows a member to access only their assigned organization", () => {
    expect(canAccessOrganization({ organizationId: 7, role: "member" }, 7)).toBe(true);
    expect(canAccessOrganization({ organizationId: 7, role: "member" }, 8)).toBe(false);
  });

  it("limits organization management to owner and administrator memberships", () => {
    expect(canManageOrganization({ organizationId: 7, role: "owner" })).toBe(true);
    expect(canManageOrganization({ organizationId: 7, role: "admin" })).toBe(true);
    expect(canManageOrganization({ organizationId: 7, role: "member" })).toBe(false);
  });
});
