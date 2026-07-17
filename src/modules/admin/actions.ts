"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { actionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { auth } from "@/server/auth/auth";
import { hasAnyUsers } from "./queries";

const setupSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.email(),
  password: z.string().min(12, "Use at least 12 characters"),
});

/**
 * First-run only: creates the initial admin account. Refuses to run once any
 * user exists (no default credentials are ever shipped).
 */
export const createFirstAdmin = actionClient
  .inputSchema(setupSchema)
  .action(async ({ parsedInput }) => {
    if (await hasAnyUsers()) {
      throw new Error("Setup has already been completed");
    }
    const result = await auth.api.signUpEmail({
      body: {
        name: parsedInput.name,
        email: parsedInput.email,
        password: parsedInput.password,
      },
    });
    await db
      .update(users)
      .set({ role: "admin" })
      .where(eq(users.id, result.user.id));
    return { ok: true };
  });
