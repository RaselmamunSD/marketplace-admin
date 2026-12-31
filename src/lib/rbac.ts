export const STAFF_ROLES = [
  "content_moderator",
  "customer_support",
  "finance_manager",
  "admin",
  "super_admin",
] as const;

export function isStaffRole(roles: string[]): boolean {
  return roles.some((r) => (STAFF_ROLES as readonly string[]).includes(r));
}

export function canModerate(roles: string[]): boolean {
  return roles.some((r) => ["content_moderator", "admin", "super_admin"].includes(r));
}

export function canManageUsers(roles: string[]): boolean {
  return roles.some((r) => ["admin", "super_admin"].includes(r));
}

export function canManageCategories(roles: string[]): boolean {
  return roles.some((r) => ["admin", "super_admin"].includes(r));
}

export function canReadAuditLogs(roles: string[]): boolean {
  return roles.some((r) => ["admin", "super_admin"].includes(r));
}

export function isSuperAdmin(roles: string[]): boolean {
  return roles.includes("super_admin");
}
