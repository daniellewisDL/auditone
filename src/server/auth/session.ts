import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import type { Role } from "@/lib/permissions";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  availableHoursPerYear: number;
};

// Deduped per-request session lookup.
export const getSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = session.user as unknown as SessionUser;
  return { ...session, user };
});
