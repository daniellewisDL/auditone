import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  roleHasPermission,
} from "@/lib/permissions";

describe("permissions matrix", () => {
  it("auditees hold ONLY portal.access — the isolation wall", () => {
    expect(ROLE_PERMISSIONS.auditee).toEqual(["portal.access"]);
    for (const permission of PERMISSIONS) {
      if (permission === "portal.access") continue;
      expect(roleHasPermission("auditee", permission)).toBe(false);
    }
  });

  it("admins hold every team permission but never portal.access", () => {
    for (const permission of PERMISSIONS) {
      expect(roleHasPermission("admin", permission)).toBe(
        permission !== "portal.access",
      );
    }
  });

  it("managers are a strict superset of auditors", () => {
    for (const permission of ROLE_PERMISSIONS.auditor) {
      expect(roleHasPermission("audit_manager", permission)).toBe(true);
    }
    expect(ROLE_PERMISSIONS.audit_manager.length).toBeGreaterThan(
      ROLE_PERMISSIONS.auditor.length,
    );
  });

  it("auditors cannot approve, finalize, issue, or close", () => {
    for (const gated of [
      "plan.approve",
      "risk.finalize",
      "engagement.signoff",
      "issue.issue",
      "issue.close",
      "report.approve",
      "report.issue",
      "settings.manage",
      "users.manage",
    ] as const) {
      expect(roleHasPermission("auditor", gated)).toBe(false);
    }
  });
});
