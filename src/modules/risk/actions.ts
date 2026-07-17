"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { db } from "@/server/db";
import {
  kris,
  kriValues,
  riskAssessments,
  riskAssessmentScores,
  riskFactors,
  riskScaleLevels,
} from "@/server/db/schema";
import {
  addKriValueSchema,
  archiveSchema,
  finalizeAssessmentSchema,
  saveKriSchema,
  saveRiskFactorSchema,
  scoreEntitySchema,
} from "./schema";

export const saveRiskFactor = authActionClient("risk.edit")
  .inputSchema(saveRiskFactorSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, weight, ...fields } = parsedInput;
    const values = { ...fields, weight: String(weight) };
    if (id) {
      await db.update(riskFactors).set(values).where(eq(riskFactors.id, id));
    } else {
      await db.insert(riskFactors).values({ ...values, createdBy: ctx.user.id });
    }
    revalidatePath("/risk");
    return { ok: true };
  });

export const archiveRiskFactor = authActionClient("risk.edit")
  .inputSchema(archiveSchema)
  .action(async ({ parsedInput }) => {
    await db
      .update(riskFactors)
      .set({ archivedAt: new Date() })
      .where(eq(riskFactors.id, parsedInput.id));
    revalidatePath("/risk");
    return { ok: true };
  });

/** Create or update the draft assessment for an entity + period. */
export const scoreEntity = authActionClient("risk.edit")
  .inputSchema(scoreEntitySchema)
  .action(async ({ parsedInput, ctx }) => {
    const { entityId, period, scores } = parsedInput;

    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(riskAssessments)
        .where(
          and(eq(riskAssessments.entityId, entityId), eq(riskAssessments.period, period)),
        );

      if (existing?.status === "final") {
        throw new Error("This period is finalized — its scores are frozen");
      }

      let assessmentId = existing?.id;
      if (!assessmentId) {
        const [created] = await tx
          .insert(riskAssessments)
          .values({ entityId, period, createdBy: ctx.user.id })
          .returning({ id: riskAssessments.id });
        assessmentId = created.id;
      }

      await tx
        .delete(riskAssessmentScores)
        .where(eq(riskAssessmentScores.assessmentId, assessmentId));

      // Copy the numeric value from the chosen level at scoring time so
      // history stays frozen even if scales are edited later.
      for (const score of scores) {
        const [level] = await tx
          .select()
          .from(riskScaleLevels)
          .where(eq(riskScaleLevels.id, score.levelId));
        if (!level) throw new Error("Unknown scale level");
        await tx.insert(riskAssessmentScores).values({
          assessmentId,
          factorId: score.factorId,
          levelId: score.levelId,
          value: level.value,
          rationale: score.rationale,
        });
      }
    });

    revalidatePath("/risk");
    return { ok: true };
  });

/** Freeze the weighted composite score (IIA Std 9.4 risk-based history). */
export const finalizeAssessment = authActionClient("risk.finalize")
  .inputSchema(finalizeAssessmentSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.transaction(async (tx) => {
      const [assessment] = await tx
        .select()
        .from(riskAssessments)
        .where(eq(riskAssessments.id, parsedInput.assessmentId));
      if (!assessment) throw new Error("Assessment not found");
      if (assessment.status === "final") throw new Error("Already finalized");

      const scores = await tx
        .select({
          value: riskAssessmentScores.value,
          weight: riskFactors.weight,
        })
        .from(riskAssessmentScores)
        .innerJoin(riskFactors, eq(riskAssessmentScores.factorId, riskFactors.id))
        .where(eq(riskAssessmentScores.assessmentId, parsedInput.assessmentId));
      if (scores.length === 0) throw new Error("Score the entity before finalizing");

      const composite = scores.reduce(
        (sum, s) => sum + s.value * parseFloat(s.weight),
        0,
      );

      await tx
        .update(riskAssessments)
        .set({
          status: "final",
          compositeScore: composite.toFixed(2),
          finalizedAt: new Date(),
          finalizedBy: ctx.user.id,
        })
        .where(eq(riskAssessments.id, parsedInput.assessmentId));
    });

    revalidatePath("/risk");
    return { ok: true };
  });

export const saveKri = authActionClient("risk.edit")
  .inputSchema(saveKriSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, targetValue, warnThreshold, alertThreshold, ...fields } = parsedInput;
    const values = {
      ...fields,
      targetValue: targetValue != null ? String(targetValue) : null,
      warnThreshold: warnThreshold != null ? String(warnThreshold) : null,
      alertThreshold: alertThreshold != null ? String(alertThreshold) : null,
    };
    if (id) {
      await db.update(kris).set(values).where(eq(kris.id, id));
    } else {
      await db.insert(kris).values({ ...values, createdBy: ctx.user.id });
    }
    revalidatePath("/risk");
    return { ok: true };
  });

export const archiveKri = authActionClient("risk.edit")
  .inputSchema(archiveSchema)
  .action(async ({ parsedInput }) => {
    await db.update(kris).set({ archivedAt: new Date() }).where(eq(kris.id, parsedInput.id));
    revalidatePath("/risk");
    return { ok: true };
  });

export const addKriValue = authActionClient("risk.edit")
  .inputSchema(addKriValueSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.insert(kriValues).values({
      kriId: parsedInput.kriId,
      value: String(parsedInput.value),
      asOfDate: parsedInput.asOfDate,
      note: parsedInput.note,
      source: "manual",
      createdBy: ctx.user.id,
    });
    revalidatePath("/risk");
    return { ok: true };
  });
