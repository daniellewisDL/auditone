import "server-only";
import { and, count, desc, eq, isNull, notInArray } from "drizzle-orm";
import { db } from "@/server/db";
import {
  auditPlans,
  engagements,
  entities,
  issues,
  planItems,
  ratingSchemeLevels,
  riskAssessments,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

export async function getDashboard() {
  await authorize("universe.view");

  const [entityCountRow] = await db
    .select({ n: count() })
    .from(entities)
    .where(and(isNull(entities.archivedAt), eq(entities.status, "active")));

  const engagementRows = await db
    .select({ phase: engagements.phase, n: count() })
    .from(engagements)
    .where(isNull(engagements.archivedAt))
    .groupBy(engagements.phase);

  const openIssues = await db
    .select({
      id: issues.id,
      title: issues.title,
      dueDate: issues.dueDate,
      status: issues.status,
      severityLabel: ratingSchemeLevels.label,
      severityColor: ratingSchemeLevels.color,
      entityName: entities.name,
    })
    .from(issues)
    .innerJoin(entities, eq(issues.entityId, entities.id))
    .leftJoin(ratingSchemeLevels, eq(issues.severityLevelId, ratingSchemeLevels.id))
    .where(
      and(
        isNull(issues.archivedAt),
        notInArray(issues.status, ["draft", "closed_verified", "risk_accepted"]),
      ),
    )
    .orderBy(issues.dueDate);

  const today = new Date().toISOString().slice(0, 10);
  const overdueIssues = openIssues.filter((i) => i.dueDate && i.dueDate < today);

  // Top entities by latest FINAL composite score.
  const finals = await db
    .select({
      entityId: riskAssessments.entityId,
      entityName: entities.name,
      period: riskAssessments.period,
      compositeScore: riskAssessments.compositeScore,
    })
    .from(riskAssessments)
    .innerJoin(entities, eq(riskAssessments.entityId, entities.id))
    .where(and(eq(riskAssessments.status, "final"), isNull(entities.archivedAt)))
    .orderBy(desc(riskAssessments.period));
  const latestByEntity = new Map<string, (typeof finals)[number]>();
  for (const row of finals) {
    if (!latestByEntity.has(row.entityId)) latestByEntity.set(row.entityId, row);
  }
  const topRisk = [...latestByEntity.values()]
    .filter((r) => r.compositeScore != null)
    .sort((a, b) => parseFloat(b.compositeScore!) - parseFloat(a.compositeScore!))
    .slice(0, 6);

  // Current-year plan progress.
  const year = new Date().getFullYear();
  const [plan] = await db.select().from(auditPlans).where(eq(auditPlans.year, year));
  const planProgress = plan
    ? await db
        .select({ status: planItems.status, n: count() })
        .from(planItems)
        .where(and(eq(planItems.planId, plan.id), isNull(planItems.archivedAt)))
        .groupBy(planItems.status)
    : [];

  return {
    activeEntities: entityCountRow?.n ?? 0,
    engagementsByPhase: engagementRows,
    openIssueCount: openIssues.length,
    overdueCount: overdueIssues.length,
    dueSoon: openIssues.slice(0, 6),
    topRisk,
    planYear: year,
    planStatus: plan?.status ?? null,
    planProgress,
  };
}
