"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import {
  engagements,
  planItems,
  rcmRows,
  reviewNotes,
  scopeDocs,
  templates,
  workpapers,
  workProgramSteps,
  workPrograms,
} from "@/server/db/schema";
import {
  addReviewNoteSchema,
  clearReviewNoteSchema,
  createEngagementSchema,
  createWorkpaperSchema,
  deleteRowSchema,
  instantiateWorkProgramSchema,
  saveRcmRowSchema,
  saveScopeDocSchema,
  saveWorkpaperSchema,
  setPhaseSchema,
  updateEngagementSchema,
  updateStepSchema,
  workpaperIdSchema,
} from "./schema";

export const createEngagement = authActionClient("engagement.edit")
  .inputSchema(createEngagementSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { planItemId, ...fields } = parsedInput;
    const id = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(engagements)
        .values({
          ...fields,
          planItemId: planItemId ?? null,
          leadId: fields.leadId ?? null,
          createdBy: ctx.user.id,
        })
        .returning({ id: engagements.id });

      if (planItemId) {
        await tx
          .update(planItems)
          .set({ engagementId: created.id, status: "in_progress" })
          .where(eq(planItems.id, planItemId));
      }
      return created.id;
    });
    revalidatePath("/engagements");
    revalidatePath("/plan");
    return { id };
  });

export const updateEngagement = authActionClient("engagement.edit")
  .inputSchema(updateEngagementSchema)
  .action(async ({ parsedInput }) => {
    const { id, ...fields } = parsedInput;
    await db.update(engagements).set(fields).where(eq(engagements.id, id));
    revalidatePath(`/engagements/${id}`);
    return { ok: true };
  });

export const setEngagementPhase = authActionClient("engagement.edit")
  .inputSchema(setPhaseSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(engagements)
      .set({ phase: parsedInput.phase })
      .where(eq(engagements.id, parsedInput.id));
    revalidatePath(`/engagements/${parsedInput.id}`);
    return { ok: true };
  });

// Scope doc (IIA Std 13.3). Stored as {text} JSON — rich text upgrade later.
export const saveScopeDoc = authActionClient("engagement.edit")
  .inputSchema(saveScopeDocSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [existing] = await db
      .select()
      .from(scopeDocs)
      .where(eq(scopeDocs.engagementId, parsedInput.engagementId))
      .orderBy(desc(scopeDocs.createdAt))
      .limit(1);

    const content = { text: parsedInput.text };
    if (existing) {
      await db
        .update(scopeDocs)
        .set({ content, status: parsedInput.status })
        .where(eq(scopeDocs.id, existing.id));
    } else {
      await db.insert(scopeDocs).values({
        engagementId: parsedInput.engagementId,
        content,
        status: parsedInput.status,
        createdBy: ctx.user.id,
      });
    }
    revalidatePath(`/engagements/${parsedInput.engagementId}`);
    return { ok: true };
  });

export const saveRcmRow = authActionClient("engagement.edit")
  .inputSchema(saveRcmRowSchema)
  .action(async ({ parsedInput }) => {
    const { id, engagementId, ...fields } = parsedInput;
    if (id) {
      await db.update(rcmRows).set(fields).where(eq(rcmRows.id, id));
    } else {
      await db.insert(rcmRows).values({ engagementId, ...fields });
    }
    revalidatePath(`/engagements/${engagementId}`);
    return { ok: true };
  });

export const deleteRcmRow = authActionClient("engagement.edit")
  .inputSchema(deleteRowSchema)
  .action(async ({ parsedInput }) => {
    await db.delete(rcmRows).where(eq(rcmRows.id, parsedInput.id));
    revalidatePath("/engagements");
    return { ok: true };
  });

/** Instantiate the work program from a template's items (IIA Std 13.6). */
export const instantiateWorkProgram = authActionClient("engagement.edit")
  .inputSchema(instantiateWorkProgramSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(workPrograms)
        .where(eq(workPrograms.engagementId, parsedInput.engagementId));
      if (existing) throw new Error("This engagement already has a work program");

      const [template] = await tx
        .select()
        .from(templates)
        .where(eq(templates.id, parsedInput.templateId));
      if (!template) throw new Error("Template not found");
      const items = (template.content as { items?: string[] })?.items ?? [];
      if (items.length === 0) throw new Error("The template has no steps");

      const [program] = await tx
        .insert(workPrograms)
        .values({
          engagementId: parsedInput.engagementId,
          templateId: template.id,
          name: template.name,
          createdBy: ctx.user.id,
        })
        .returning({ id: workPrograms.id });

      await tx.insert(workProgramSteps).values(
        items.map((description, i) => ({
          workProgramId: program.id,
          sortOrder: i,
          description,
        })),
      );
    });
    revalidatePath(`/engagements/${parsedInput.engagementId}`);
    return { ok: true };
  });

export const updateStep = authActionClient("engagement.edit")
  .inputSchema(updateStepSchema)
  .action(async ({ parsedInput }) => {
    const { id, ...fields } = parsedInput;
    await db
      .update(workProgramSteps)
      .set({ ...fields, assignedTo: fields.assignedTo ?? null })
      .where(eq(workProgramSteps.id, id));
    revalidatePath("/engagements");
    return { ok: true };
  });

export const createWorkpaper = authActionClient("engagement.edit")
  .inputSchema(createWorkpaperSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [created] = await db
      .insert(workpapers)
      .values({
        engagementId: parsedInput.engagementId,
        refNo: parsedInput.refNo,
        title: parsedInput.title,
        stepId: parsedInput.stepId ?? null,
        content: { text: "" },
        createdBy: ctx.user.id,
      })
      .returning({ id: workpapers.id });
    revalidatePath(`/engagements/${parsedInput.engagementId}`);
    return { id: created.id };
  });

export const saveWorkpaper = authActionClient("engagement.edit")
  .inputSchema(saveWorkpaperSchema)
  .action(async ({ parsedInput }) => {
    const [wp] = await db
      .select()
      .from(workpapers)
      .where(eq(workpapers.id, parsedInput.id));
    if (!wp) throw new Error("Workpaper not found");
    if (wp.status === "approved") {
      throw new Error("Approved workpapers are locked (IIA Std 14.6)");
    }
    await db
      .update(workpapers)
      .set({ content: { text: parsedInput.text } })
      .where(eq(workpapers.id, parsedInput.id));
    revalidatePath(`/engagements/${wp.engagementId}`);
    return { ok: true };
  });

/** Preparer sign-off: draft → in_review (IIA Std 14.6). */
export const submitWorkpaperForReview = authActionClient("engagement.edit")
  .inputSchema(workpaperIdSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [wp] = await db
      .select()
      .from(workpapers)
      .where(eq(workpapers.id, parsedInput.id));
    if (!wp) throw new Error("Workpaper not found");
    if (wp.status !== "draft") throw new Error("Only drafts can be submitted");
    await db
      .update(workpapers)
      .set({ status: "in_review", preparerId: ctx.user.id, preparedAt: new Date() })
      .where(eq(workpapers.id, parsedInput.id));
    revalidatePath(`/engagements/${wp.engagementId}`);
    return { ok: true };
  });

/** Reviewer sign-off (IIA Std 12.3): must not be the preparer; open notes block. */
export const approveWorkpaper = authActionClient("engagement.signoff")
  .inputSchema(workpaperIdSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [wp] = await db
      .select()
      .from(workpapers)
      .where(eq(workpapers.id, parsedInput.id));
    if (!wp) throw new Error("Workpaper not found");
    if (wp.status !== "in_review") throw new Error("Submit for review first");
    if (wp.preparerId === ctx.user.id) {
      throw new Error("Preparer and reviewer must be different people");
    }
    const open = await db
      .select()
      .from(reviewNotes)
      .where(
        and(eq(reviewNotes.workpaperId, parsedInput.id), eq(reviewNotes.status, "open")),
      );
    if (open.length > 0) {
      throw new Error(`Clear ${open.length} open review note(s) before approving`);
    }
    await db
      .update(workpapers)
      .set({ status: "approved", reviewerId: ctx.user.id, reviewedAt: new Date() })
      .where(eq(workpapers.id, parsedInput.id));
    revalidatePath(`/engagements/${wp.engagementId}`);
    return { ok: true };
  });

/** Send an in-review workpaper back to draft. */
export const returnWorkpaperToDraft = authActionClient("engagement.signoff")
  .inputSchema(workpaperIdSchema)
  .action(async ({ parsedInput }) => {
    const [wp] = await db
      .select()
      .from(workpapers)
      .where(eq(workpapers.id, parsedInput.id));
    if (!wp) throw new Error("Workpaper not found");
    if (wp.status !== "in_review") throw new Error("Only in-review workpapers can be returned");
    await db
      .update(workpapers)
      .set({ status: "draft" })
      .where(eq(workpapers.id, parsedInput.id));
    revalidatePath(`/engagements/${wp.engagementId}`);
    return { ok: true };
  });

export const addReviewNote = authActionClient("engagement.edit")
  .inputSchema(addReviewNoteSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.insert(reviewNotes).values({
      workpaperId: parsedInput.workpaperId,
      authorId: ctx.user.id,
      text: parsedInput.text,
    });
    revalidatePath("/engagements");
    return { ok: true };
  });

export const clearReviewNote = authActionClient("engagement.edit")
  .inputSchema(clearReviewNoteSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db
      .update(reviewNotes)
      .set({ status: "cleared", clearedBy: ctx.user.id, clearedAt: new Date() })
      .where(eq(reviewNotes.id, parsedInput.id));
    revalidatePath("/engagements");
    return { ok: true };
  });
