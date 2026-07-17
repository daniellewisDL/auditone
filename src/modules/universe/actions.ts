"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import { entities } from "@/server/db/schema";
import { archiveEntitySchema, saveEntitySchema } from "./schema";

export const saveEntity = authActionClient("universe.edit")
  .inputSchema(saveEntitySchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, ...fields } = parsedInput;
    const values = {
      ...fields,
      ownerEmail: fields.ownerEmail || null,
      parentId: fields.parentId ?? null,
    };
    if (id) {
      if (values.parentId === id) throw new Error("An entity cannot be its own parent");
      await db.update(entities).set(values).where(eq(entities.id, id));
    } else {
      await db.insert(entities).values({ ...values, createdBy: ctx.user.id });
    }
    revalidatePath("/universe");
    return { ok: true };
  });

export const archiveEntity = authActionClient("universe.edit")
  .inputSchema(archiveEntitySchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(entities)
      .set({ archivedAt: new Date(), status: "inactive" })
      .where(eq(entities.id, parsedInput.id));
    revalidatePath("/universe");
    return { ok: true };
  });
