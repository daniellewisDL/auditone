"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import {
  auditPlans,
  planAllocations,
  planItems,
  planVersionItems,
  planVersions,
  riskAssessments,
} from "@/server/db/schema";
import {
  approvePlanSchema,
  createPlanSchema,
  planItemStatusSchema,
  removePlanItemSchema,
  saveAllocationSchema,
  savePlanItemSchema,
} from "./schema";

export const createPlan = authActionClient("plan.edit")
  .inputSchema(createPlanSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [existing] = await db
      .select()
      .from(auditPlans)
      .where(eq(auditPlans.year, parsedInput.year));
    if (existing) throw new Error(`A ${parsedInput.year} plan already exists`);
    await db.insert(auditPlans).values({ ...parsedInput, createdBy: ctx.user.id });
    revalidatePath("/plan");
    return { ok: true };
  });

export const savePlanItem = authActionClient("plan.edit")
  .inputSchema(savePlanItemSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, entityId, ...fields } = parsedInput;

    // Record the entity's newest FINAL assessment as the risk driver — the
    // audit trail for "why is this on the plan" (IIA Std 9.4).
    let driverAssessmentId: string | null = null;
    if (entityId) {
      const [latest] = await db
        .select({ id: riskAssessments.id })
        .from(riskAssessments)
        .where(
          and(eq(riskAssessments.entityId, entityId), eq(riskAssessments.status, "final")),
        )
        .orderBy(desc(riskAssessments.period))
        .limit(1);
      driverAssessmentId = latest?.id ?? null;
    }

    const values = {
      ...fields,
      entityId: entityId ?? null,
      quarter: fields.quarter ?? null,
      driverAssessmentId,
    };
    if (id) {
      await db.update(planItems).set(values).where(eq(planItems.id, id));
    } else {
      await db.insert(planItems).values({ ...values, createdBy: ctx.user.id });
    }
    revalidatePath("/plan");
    return { ok: true };
  });

export const setPlanItemStatus = authActionClient("plan.edit")
  .inputSchema(planItemStatusSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(planItems)
      .set({ status: parsedInput.status })
      .where(eq(planItems.id, parsedInput.id));
    revalidatePath("/plan");
    return { ok: true };
  });

export const removePlanItem = authActionClient("plan.edit")
  .inputSchema(removePlanItemSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(planItems)
      .set({ archivedAt: new Date() })
      .where(eq(planItems.id, parsedInput.id));
    revalidatePath("/plan");
    return { ok: true };
  });

/**
 * Snapshot-on-approval: row-copies every current item into a new immutable
 * version. The first approval is version 1; later approvals are amendments.
 */
export const approvePlan = authActionClient("plan.approve")
  .inputSchema(approvePlanSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.transaction(async (tx) => {
      const [plan] = await tx
        .select()
        .from(auditPlans)
        .where(eq(auditPlans.id, parsedInput.planId));
      if (!plan) throw new Error("Plan not found");

      const items = await tx
        .select()
        .from(planItems)
        .where(and(eq(planItems.planId, plan.id), isNull(planItems.archivedAt)));
      if (items.length === 0) throw new Error("Add plan items before approving");

      const [latest] = await tx
        .select({ versionNo: planVersions.versionNo })
        .from(planVersions)
        .where(eq(planVersions.planId, plan.id))
        .orderBy(desc(planVersions.versionNo))
        .limit(1);
      const versionNo = (latest?.versionNo ?? 0) + 1;

      const [version] = await tx
        .insert(planVersions)
        .values({
          planId: plan.id,
          versionNo,
          reason: parsedInput.reason,
          approvedBy: ctx.user.id,
        })
        .returning({ id: planVersions.id });

      await tx.insert(planVersionItems).values(
        items.map((item) => ({
          versionId: version.id,
          planItemId: item.id,
          snapshot: {
            title: item.title,
            type: item.type,
            quarter: item.quarter,
            estimatedHours: item.estimatedHours,
            status: item.status,
            entityId: item.entityId,
            rationale: item.rationale,
          },
        })),
      );

      await tx
        .update(auditPlans)
        .set({ status: "approved" })
        .where(eq(auditPlans.id, plan.id));
      // Proposed items become approved as part of the snapshot.
      for (const item of items) {
        if (item.status === "proposed") {
          await tx
            .update(planItems)
            .set({ status: "approved" })
            .where(eq(planItems.id, item.id));
        }
      }
    });

    revalidatePath("/plan");
    return { ok: true };
  });

export const saveAllocation = authActionClient("plan.edit")
  .inputSchema(saveAllocationSchema)
  .action(async ({ parsedInput }) => {
    const existing = await db
      .select()
      .from(planAllocations)
      .where(
        and(
          eq(planAllocations.planItemId, parsedInput.planItemId),
          eq(planAllocations.userId, parsedInput.userId),
        ),
      );
    if (parsedInput.hours === 0) {
      if (existing.length > 0) {
        await db
          .delete(planAllocations)
          .where(eq(planAllocations.id, existing[0].id));
      }
    } else if (existing.length > 0) {
      await db
        .update(planAllocations)
        .set({ hours: String(parsedInput.hours) })
        .where(eq(planAllocations.id, existing[0].id));
    } else {
      await db.insert(planAllocations).values({
        planItemId: parsedInput.planItemId,
        userId: parsedInput.userId,
        hours: String(parsedInput.hours),
      });
    }
    revalidatePath("/plan");
    return { ok: true };
  });
