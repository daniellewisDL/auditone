import { createSafeActionClient } from "next-safe-action";
import { authorize, UnauthorizedError } from "@/server/auth/authorize";
import type { Permission } from "@/lib/permissions";

export const actionClient = createSafeActionClient({
  handleServerError(e) {
    if (e instanceof UnauthorizedError) return e.message;
    console.error("Action error:", e);
    return "Something went wrong";
  },
});

/**
 * Build a permission-gated action client. Usage:
 *   export const createEntity = authActionClient("universe.edit")
 *     .inputSchema(schema)
 *     .action(async ({ parsedInput, ctx }) => { ... ctx.user ... })
 */
export function authActionClient(permission: Permission) {
  return actionClient.use(async ({ next }) => {
    const user = await authorize(permission);
    return next({ ctx: { user } });
  });
}
