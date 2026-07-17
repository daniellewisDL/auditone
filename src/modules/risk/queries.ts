import "server-only";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import {
  entities,
  kris,
  kriValues,
  riskAssessments,
  riskAssessmentScores,
  riskFactors,
  riskScaleLevels,
  riskScales,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

/** Scales + levels, readable by anyone who can view risk (for factor setup). */
export async function listScalesForRisk() {
  await authorize("risk.view");
  const scales = await db
    .select()
    .from(riskScales)
    .where(isNull(riskScales.archivedAt))
    .orderBy(asc(riskScales.name));
  const levels = await db
    .select()
    .from(riskScaleLevels)
    .orderBy(asc(riskScaleLevels.sortOrder));
  return scales.map((s) => ({
    ...s,
    levels: levels.filter((l) => l.scaleId === s.id),
  }));
}

export async function listRiskFactors() {
  await authorize("risk.view");
  const factors = await db
    .select({
      id: riskFactors.id,
      name: riskFactors.name,
      description: riskFactors.description,
      weight: riskFactors.weight,
      scaleId: riskFactors.scaleId,
      scaleName: riskScales.name,
    })
    .from(riskFactors)
    .innerJoin(riskScales, eq(riskFactors.scaleId, riskScales.id))
    .where(isNull(riskFactors.archivedAt))
    .orderBy(asc(riskFactors.sortOrder), asc(riskFactors.name));

  const levels = await db
    .select()
    .from(riskScaleLevels)
    .orderBy(asc(riskScaleLevels.sortOrder));

  return factors.map((f) => ({
    ...f,
    levels: levels.filter((l) => l.scaleId === f.scaleId),
  }));
}

/** Entities with their assessment (if any) for the given period. */
export async function listAssessmentsForPeriod(period: string) {
  await authorize("risk.view");
  const rows = await db
    .select({
      entityId: entities.id,
      entityName: entities.name,
      entityType: entities.type,
      assessmentId: riskAssessments.id,
      status: riskAssessments.status,
      compositeScore: riskAssessments.compositeScore,
      finalizedAt: riskAssessments.finalizedAt,
    })
    .from(entities)
    .leftJoin(
      riskAssessments,
      and(eq(riskAssessments.entityId, entities.id), eq(riskAssessments.period, period)),
    )
    .where(isNull(entities.archivedAt))
    .orderBy(asc(entities.name));
  return rows;
}

export async function getAssessmentScores(assessmentId: string) {
  await authorize("risk.view");
  return db
    .select()
    .from(riskAssessmentScores)
    .where(eq(riskAssessmentScores.assessmentId, assessmentId));
}

/** Score history across periods for one entity. */
export async function getEntityAssessmentHistory(entityId: string) {
  await authorize("risk.view");
  return db
    .select()
    .from(riskAssessments)
    .where(eq(riskAssessments.entityId, entityId))
    .orderBy(desc(riskAssessments.period));
}

export async function listKris() {
  await authorize("risk.view");
  const kriRows = await db
    .select({
      id: kris.id,
      entityId: kris.entityId,
      entityName: entities.name,
      name: kris.name,
      unit: kris.unit,
      targetValue: kris.targetValue,
      warnThreshold: kris.warnThreshold,
      alertThreshold: kris.alertThreshold,
    })
    .from(kris)
    .innerJoin(entities, eq(kris.entityId, entities.id))
    .where(isNull(kris.archivedAt))
    .orderBy(asc(entities.name), asc(kris.name));

  const values = await db
    .select()
    .from(kriValues)
    .orderBy(desc(kriValues.asOfDate), desc(kriValues.createdAt));

  return kriRows.map((k) => ({
    ...k,
    latest: values.find((v) => v.kriId === k.id) ?? null,
    history: values.filter((v) => v.kriId === k.id).slice(0, 12),
  }));
}
