export type OrganizationMembership = {
  organizationId: number;
  role: "owner" | "admin" | "member";
};

export function canAccessOrganization(
  membership: OrganizationMembership | null | undefined,
  organizationId: number
) {
  return Boolean(membership && membership.organizationId === organizationId);
}

export function canManageOrganization(membership: OrganizationMembership | null | undefined) {
  return membership?.role === "owner" || membership?.role === "admin";
}
