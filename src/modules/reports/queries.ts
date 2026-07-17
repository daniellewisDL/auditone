import "server-only";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import {
  engagements,
  entities,
  issues,
  ratingSchemeLevels,
  reportBlocks,
  reportDistribution,
  reports,
  reportSignoffs,
  reportVersions,
  scopeDocs,
  users,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";
import { isAiEnabled } from "@/server/ai/provider";

export async function listReports() {
  await authorize("report.view");
  return db
    .select({
      id: reports.id,
      title: reports.title,
      status: reports.status,
      currentVersionNo: reports.currentVersionNo,
      issuedAt: reports.issuedAt,
      engagementTitle: engagements.title,
      entityName: entities.name,
    })
    .from(reports)
    .innerJoin(engagements, eq(reports.engagementId, engagements.id))
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .orderBy(desc(reports.createdAt));
}

export async function getReport(id: string) {
  await authorize("report.view");
  const [report] = await db
    .select({
      id: reports.id,
      engagementId: reports.engagementId,
      title: reports.title,
      status: reports.status,
      currentVersionNo: reports.currentVersionNo,
      issuedAt: reports.issuedAt,
      engagementTitle: engagements.title,
      entityName: entities.name,
    })
    .from(reports)
    .innerJoin(engagements, eq(reports.engagementId, engagements.id))
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .where(eq(reports.id, id));
  if (!report) return null;

  const [blocks, signoffs, versions, distribution, aiEnabled] = await Promise.all([
    db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, id))
      .orderBy(asc(reportBlocks.orderIndex)),
    db
      .select({
        id: reportSignoffs.id,
        versionNo: reportSignoffs.versionNo,
        role: reportSignoffs.role,
        signedAt: reportSignoffs.signedAt,
        userName: users.name,
      })
      .from(reportSignoffs)
      .innerJoin(users, eq(reportSignoffs.userId, users.id))
      .where(eq(reportSignoffs.reportId, id))
      .orderBy(desc(reportSignoffs.signedAt)),
    db
      .select({
        id: reportVersions.id,
        versionNo: reportVersions.versionNo,
        note: reportVersions.note,
        createdAt: reportVersions.createdAt,
      })
      .from(reportVersions)
      .where(eq(reportVersions.reportId, id))
      .orderBy(desc(reportVersions.versionNo)),
    db
      .select({
        id: reportDistribution.id,
        recipientUserId: reportDistribution.recipientUserId,
        recipientName: users.name,
        recipientEmail: users.email,
      })
      .from(reportDistribution)
      .innerJoin(users, eq(reportDistribution.recipientUserId, users.id))
      .where(eq(reportDistribution.reportId, id)),
    isAiEnabled(),
  ]);

  return { ...report, blocks, signoffs, versions, distribution, aiEnabled };
}

/** Data pulled into auto blocks — snapshotted at refresh time, never live. */
export async function pullEngagementData(engagementId: string) {
  await authorize("report.view");
  const [engagement] = await db
    .select({
      title: engagements.title,
      objective: engagements.objective,
      phase: engagements.phase,
      entityName: entities.name,
    })
    .from(engagements)
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .where(eq(engagements.id, engagementId));

  const [scope] = await db
    .select()
    .from(scopeDocs)
    .where(eq(scopeDocs.engagementId, engagementId))
    .orderBy(desc(scopeDocs.createdAt))
    .limit(1);

  const findings = await db
    .select({
      id: issues.id,
      title: issues.title,
      condition: issues.condition,
      criteria: issues.criteria,
      cause: issues.cause,
      effect: issues.effect,
      recommendation: issues.recommendation,
      managementResponse: issues.managementResponse,
      dueDate: issues.dueDate,
      status: issues.status,
      severityLabel: ratingSchemeLevels.label,
      severityColor: ratingSchemeLevels.color,
    })
    .from(issues)
    .leftJoin(ratingSchemeLevels, eq(issues.severityLevelId, ratingSchemeLevels.id))
    .where(and(eq(issues.engagementId, engagementId), isNull(issues.archivedAt)))
    .orderBy(asc(issues.createdAt));

  return {
    engagement: engagement ?? null,
    scopeText: ((scope?.content as { text?: string })?.text ?? ""),
    findings,
  };
}

export async function listReportFormOptions() {
  await authorize("report.view");
  const [engagementRows, auditees] = await Promise.all([
    db
      .select({ id: engagements.id, title: engagements.title })
      .from(engagements)
      .where(isNull(engagements.archivedAt))
      .orderBy(desc(engagements.createdAt)),
    db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.role, "auditee"))
      .orderBy(asc(users.name)),
  ]);
  return { engagements: engagementRows, auditees };
}
