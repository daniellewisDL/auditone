import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { db } from "@/server/db";
import {
  auditPlans,
  entities,
  planAllocations,
  planItems,
  planVersionItems,
  planVersions,
  riskAssessments,
  users,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

export async function getPlanForYear(year: number) {
  await authorize("plan.view");
  const [plan] = await db.select().from(auditPlans).where(eq(auditPlans.year, year));
  if (!plan) return null;

  const items = await db
    .select({
      id: planItems.id,
      title: planItems.title,
      type: planItems.type,
      quarter: planItems.quarter,
      estimatedHours: planItems.estimatedHours,
      status: planItems.status,
      rationale: planItems.rationale,
      entityId: planItems.entityId,
      entityName: entities.name,
      engagementId: planItems.engagementId,
      driverAssessmentId: planItems.driverAssessmentId,
      driverScore: riskAssessments.compositeScore,
    })
    .from(planItems)
    .leftJoin(entities, eq(planItems.entityId, entities.id))
    .leftJoin(riskAssessments, eq(planItems.driverAssessmentId, riskAssessments.id))
    .where(and(eq(planItems.planId, plan.id), isNull(planItems.archivedAt)))
    .orderBy(asc(planItems.quarter), asc(planItems.title));

  return { plan, items };
}

export async function listPlanYears(): Promise<number[]> {
  await authorize("plan.view");
  const rows = await db
    .select({ year: auditPlans.year })
    .from(auditPlans)
    .orderBy(desc(auditPlans.year));
  return rows.map((r) => r.year);
}

export async function listPlanVersions(planId: string) {
  await authorize("plan.view");
  const versions = await db
    .select({
      id: planVersions.id,
      versionNo: planVersions.versionNo,
      reason: planVersions.reason,
      approvedAt: planVersions.approvedAt,
      approvedByName: users.name,
    })
    .from(planVersions)
    .leftJoin(users, eq(planVersions.approvedBy, users.id))
    .where(eq(planVersions.planId, planId))
    .orderBy(desc(planVersions.versionNo));

  if (versions.length === 0) return [];
  const items = await db
    .select()
    .from(planVersionItems)
    .where(
      inArray(
        planVersionItems.versionId,
        versions.map((v) => v.id),
      ),
    );

  return versions.map((v) => ({
    ...v,
    items: items.filter((i) => i.versionId === v.id),
  }));
}

/** Entities with their most recent FINAL composite score, for plan building. */
export async function listEntitiesWithLatestScore() {
  await authorize("plan.view");
  const rows = await db
    .select({
      id: entities.id,
      name: entities.name,
      type: entities.type,
      assessmentId: riskAssessments.id,
      period: riskAssessments.period,
      compositeScore: riskAssessments.compositeScore,
    })
    .from(entities)
    .leftJoin(
      riskAssessments,
      and(eq(riskAssessments.entityId, entities.id), eq(riskAssessments.status, "final")),
    )
    .where(isNull(entities.archivedAt))
    .orderBy(asc(entities.name), desc(riskAssessments.period));

  // Keep only the newest final assessment per entity.
  const seen = new Set<string>();
  return rows.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}

export async function getCapacity(planId: string) {
  await authorize("plan.view");
  const teamUsers = await db
    .select({
      id: users.id,
      name: users.name,
      availableHoursPerYear: users.availableHoursPerYear,
    })
    .from(users)
    .where(ne(users.role, "auditee"))
    .orderBy(asc(users.name));

  const allocations = await db
    .select({
      id: planAllocations.id,
      planItemId: planAllocations.planItemId,
      userId: planAllocations.userId,
      hours: planAllocations.hours,
      itemTitle: planItems.title,
    })
    .from(planAllocations)
    .innerJoin(planItems, eq(planAllocations.planItemId, planItems.id))
    .where(and(eq(planItems.planId, planId), isNull(planItems.archivedAt)));

  return { teamUsers, allocations };
}
