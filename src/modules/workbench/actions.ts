"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import { savedTests, workpaperTestLinks } from "@/server/db/schema";

const saveTestSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  sqlText: z.string().min(1).max(50000),
});

export const saveTest = authActionClient("workbench.run")
  .inputSchema(saveTestSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, ...fields } = parsedInput;
    if (id) {
      await db.update(savedTests).set(fields).where(eq(savedTests.id, id));
    } else {
      await db
        .insert(savedTests)
        .values({ ...fields, datasetBindings: [], createdBy: ctx.user.id });
    }
    revalidatePath("/workbench");
    return { ok: true };
  });

export const archiveTest = authActionClient("workbench.run")
  .inputSchema(z.object({ id: z.uuid() }))
  .action(async ({ parsedInput }) => {
    await db
      .update(savedTests)
      .set({ archivedAt: new Date() })
      .where(eq(savedTests.id, parsedInput.id));
    revalidatePath("/workbench");
    return { ok: true };
  });

export const linkRunToWorkpaper = authActionClient("engagement.edit")
  .inputSchema(z.object({ testRunId: z.uuid(), workpaperId: z.uuid() }))
  .action(async ({ parsedInput }) => {
    await db
      .insert(workpaperTestLinks)
      .values(parsedInput)
      .onConflictDoNothing();
    revalidatePath("/workbench");
    return { ok: true };
  });
