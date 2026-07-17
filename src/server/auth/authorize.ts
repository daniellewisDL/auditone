import "server-only";
import { redirect } from "next/navigation";
import { roleHasPermission, type Permission } from "@/lib/permissions";
import { getSession, type SessionUser } from "./session";

export class UnauthorizedError extends Error {
  constructor(message = "Not authorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/**
 * The single authorization gate. Every server action and query calls this
 * (directly or via the safe-action middleware) — the UI layer is never
 * trusted for scoping.
 */
export async function authorize(permission: Permission): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError("Not signed in");
  if (!roleHasPermission(session.user.role, permission)) {
    throw new UnauthorizedError(`Missing permission: ${permission}`);
  }
  return session.user;
}

/** Layout guard: redirects instead of throwing. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.user;
}

/** Guard for the audit-team app shell: auditees are walled into /portal. */
export async function requireTeamUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role === "auditee") redirect("/portal");
  return user;
}

/** Guard for the auditee portal. Team members are sent to the app. */
export async function requirePortalUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "auditee") redirect("/dashboard");
  return user;
}
