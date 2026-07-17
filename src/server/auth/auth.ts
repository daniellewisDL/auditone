import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/server/db";
import { accounts, sessions, users, verifications } from "@/server/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    // Keys must match the modelName overrides below.
    schema: { users, sessions, accounts, verifications },
  }),
  emailAndPassword: {
    enabled: true,
    // v1 is invite-based: managers create accounts; public signup is disabled
    // except through the first-run /setup flow (see modules/admin).
    disableSignUp: false,
  },
  user: {
    modelName: "users",
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "auditor",
        input: false, // never settable from the client signup payload
      },
      availableHoursPerYear: {
        type: "number",
        defaultValue: 1600,
        input: false,
      },
    },
  },
  session: {
    modelName: "sessions",
    expiresIn: 60 * 60 * 24 * 30, // 30 days, sliding
    updateAge: 60 * 60 * 24,
  },
  account: { modelName: "accounts" },
  verification: { modelName: "verifications" },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.APP_URL,
});

export type AuthSession = typeof auth.$Infer.Session;
