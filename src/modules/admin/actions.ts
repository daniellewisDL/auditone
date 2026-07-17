"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionClient, authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import {
  aiSettings,
  appSettings,
  ratingSchemeLevels,
  ratingSchemes,
  riskScaleLevels,
  riskScales,
  templates,
  users,
} from "@/server/db/schema";
import { auth } from "@/server/auth/auth";
import {
  archiveSchema,
  inviteUserSchema,
  saveAiSettingsSchema,
  saveRatingSchemeSchema,
  saveRiskScaleSchema,
  saveTemplateSchema,
  updateOrgSchema,
  updateUserSchema,
} from "./schema";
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
    await db.update(users).set({ role: "admin" }).where(eq(users.id, result.user.id));
    return { ok: true };
  });

/**
 * Invite-style account creation (v1 has no outbound email): generates a
 * temporary password shown once to the inviting manager, who shares it with
 * the new user out-of-band.
 */
export const inviteUser = authActionClient("users.manage")
  .inputSchema(inviteUserSchema)
  .action(async ({ parsedInput }) => {
    const tempPassword = randomBytes(9).toString("base64url");
    const result = await auth.api.signUpEmail({
      body: {
        name: parsedInput.name,
        email: parsedInput.email,
        password: tempPassword,
      },
    });
    await db
      .update(users)
      .set({
        role: parsedInput.role,
        availableHoursPerYear: parsedInput.availableHoursPerYear,
      })
      .where(eq(users.id, result.user.id));
    revalidatePath("/settings");
    return { tempPassword };
  });

export const updateUser = authActionClient("users.manage")
  .inputSchema(updateUserSchema)
  .action(async ({ parsedInput, ctx }) => {
    if (parsedInput.userId === ctx.user.id && parsedInput.role !== "admin") {
      throw new Error("You cannot remove your own admin access");
    }
    await db
      .update(users)
      .set({
        role: parsedInput.role,
        availableHoursPerYear: parsedInput.availableHoursPerYear,
      })
      .where(eq(users.id, parsedInput.userId));
    revalidatePath("/settings");
    return { ok: true };
  });

export const saveRiskScale = authActionClient("settings.manage")
  .inputSchema(saveRiskScaleSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, levels, ...fields } = parsedInput;
    const scaleId = await db.transaction(async (tx) => {
      let targetId = id;
      if (targetId) {
        await tx.update(riskScales).set(fields).where(eq(riskScales.id, targetId));
        await tx.delete(riskScaleLevels).where(eq(riskScaleLevels.scaleId, targetId));
      } else {
        const [created] = await tx
          .insert(riskScales)
          .values({ ...fields, createdBy: ctx.user.id })
          .returning({ id: riskScales.id });
        targetId = created.id;
      }
      await tx.insert(riskScaleLevels).values(
        levels.map((l, i) => ({ ...l, scaleId: targetId!, sortOrder: i })),
      );
      return targetId;
    });
    revalidatePath("/settings");
    return { id: scaleId };
  });

export const archiveRiskScale = authActionClient("settings.manage")
  .inputSchema(archiveSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(riskScales)
      .set({ archivedAt: new Date() })
      .where(eq(riskScales.id, parsedInput.id));
    revalidatePath("/settings");
    return { ok: true };
  });

export const saveRatingScheme = authActionClient("settings.manage")
  .inputSchema(saveRatingSchemeSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, levels, ...fields } = parsedInput;
    const schemeId = await db.transaction(async (tx) => {
      let targetId = id;
      if (targetId) {
        await tx.update(ratingSchemes).set(fields).where(eq(ratingSchemes.id, targetId));
        await tx
          .delete(ratingSchemeLevels)
          .where(eq(ratingSchemeLevels.schemeId, targetId));
      } else {
        const [created] = await tx
          .insert(ratingSchemes)
          .values({ ...fields, createdBy: ctx.user.id })
          .returning({ id: ratingSchemes.id });
        targetId = created.id;
      }
      await tx.insert(ratingSchemeLevels).values(
        levels.map((l, i) => ({ ...l, schemeId: targetId!, sortOrder: i })),
      );
      return targetId;
    });
    revalidatePath("/settings");
    return { id: schemeId };
  });

export const archiveRatingScheme = authActionClient("settings.manage")
  .inputSchema(archiveSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(ratingSchemes)
      .set({ archivedAt: new Date() })
      .where(eq(ratingSchemes.id, parsedInput.id));
    revalidatePath("/settings");
    return { ok: true };
  });

export const saveTemplate = authActionClient("settings.manage")
  .inputSchema(saveTemplateSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, items, ...fields } = parsedInput;
    const content = { items };
    if (id) {
      await db.update(templates).set({ ...fields, content }).where(eq(templates.id, id));
    } else {
      await db.insert(templates).values({ ...fields, content, createdBy: ctx.user.id });
    }
    revalidatePath("/settings");
    return { ok: true };
  });

export const archiveTemplate = authActionClient("settings.manage")
  .inputSchema(archiveSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(templates)
      .set({ archivedAt: new Date() })
      .where(eq(templates.id, parsedInput.id));
    revalidatePath("/settings");
    return { ok: true };
  });

export const saveAiSettings = authActionClient("settings.manage")
  .inputSchema(saveAiSettingsSchema)
  .action(async ({ parsedInput }) => {
    const { encryptSecret } = await import("@/server/crypto");
    const [existing] = await db.select().from(aiSettings).limit(1);
    const values = {
      provider: parsedInput.provider,
      baseUrl: parsedInput.baseUrl || null,
      model: parsedInput.model,
      enabled: parsedInput.enabled,
      // Key is write-only: empty input keeps the stored (encrypted) key.
      ...(parsedInput.apiKey
        ? { encryptedApiKey: encryptSecret(parsedInput.apiKey) }
        : {}),
    };
    if (existing) {
      await db.update(aiSettings).set(values).where(eq(aiSettings.id, existing.id));
    } else {
      await db.insert(aiSettings).values(values);
    }
    revalidatePath("/settings");
    return { ok: true };
  });

export const testAiSettings = authActionClient("settings.manage")
  .inputSchema(z.object({}))
  .action(async () => {
    const { testAiConnection } = await import("@/server/ai/provider");
    return testAiConnection();
  });

export const updateOrgSettings = authActionClient("settings.manage")
  .inputSchema(updateOrgSchema)
  .action(async ({ parsedInput }) => {
    const [existing] = await db.select().from(appSettings).limit(1);
    if (existing) {
      await db
        .update(appSettings)
        .set({ orgName: parsedInput.orgName })
        .where(eq(appSettings.id, existing.id));
    } else {
      await db.insert(appSettings).values({ orgName: parsedInput.orgName });
    }
    revalidatePath("/settings");
    return { ok: true };
  });
