// Static role → permission matrix (config-as-code; IIA Std 5.1/5.2 —
// confidentiality via least privilege). Extend by adding a permission string
// and granting it per role below.

export const ROLES = ["admin", "audit_manager", "auditor", "auditee"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "settings.manage",
  "users.manage",
  "universe.view",
  "universe.edit",
  "risk.view",
  "risk.edit",
  "risk.finalize",
  "plan.view",
  "plan.edit",
  "plan.approve",
  "engagement.view",
  "engagement.edit",
  "engagement.signoff",
  "workbench.view",
  "workbench.run",
  "issue.view",
  "issue.edit",
  "issue.issue", // move draft → issued
  "issue.close", // verify remediation and close (Std 15.2)
  "report.view",
  "report.edit",
  "report.approve",
  "report.issue",
  "portal.access",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const AUDITOR_PERMISSIONS: Permission[] = [
  "universe.view",
  "universe.edit",
  "risk.view",
  "risk.edit",
  "plan.view",
  "engagement.view",
  "engagement.edit",
  "workbench.view",
  "workbench.run",
  "issue.view",
  "issue.edit",
  "report.view",
  "report.edit",
];

const MANAGER_PERMISSIONS: Permission[] = [
  ...AUDITOR_PERMISSIONS,
  "users.manage",
  "risk.finalize",
  "plan.edit",
  "plan.approve",
  "engagement.signoff",
  "issue.issue",
  "issue.close",
  "report.approve",
  "report.issue",
];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS.filter((p) => p !== "portal.access"),
  audit_manager: MANAGER_PERMISSIONS,
  auditor: AUDITOR_PERMISSIONS,
  auditee: ["portal.access"],
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
