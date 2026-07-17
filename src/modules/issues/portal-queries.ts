import "server-only";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { db } from "@/server/db";
import {
  attachmentLinks,
  attachments,
  engagements,
  entities,
  issueDueDateChanges,
  issues,
  ratingSchemeLevels,
  remediationUpdates,
  reportDistribution,
  reports,
  users,
} from "@/server/db/schema";
import { requirePortalUser } from "@/server/auth/authorize";

// ─────────────────────────────────────────────────────────────────────────────
// THE PORTAL WALL. Every query in this file:
//   1. requires an auditee session (requirePortalUser), and
//   2. filters by issues.owner_user_id = session.user.id.
// Auditees never touch the team query modules. Do not add queries here that
// return data beyond the signed-in owner's issues and issued reports.
// ─────────────────────────────────────────────────────────────────────────────

export async function listMyIssues() {
  const user = await requirePortalUser();
  return db
    .select({
      id: issues.id,
      title: issues.title,
      status: issues.status,
      dueDate: issues.dueDate,
      recommendation: issues.recommendation,
      entityName: entities.name,
      severityLabel: ratingSchemeLevels.label,
      severityColor: ratingSchemeLevels.color,
    })
    .from(issues)
    .innerJoin(entities, eq(issues.entityId, entities.id))
    .leftJoin(ratingSchemeLevels, eq(issues.severityLevelId, ratingSchemeLevels.id))
    .where(
      and(
        eq(issues.ownerUserId, user.id), // the wall
        isNull(issues.archivedAt),
        ne(issues.status, "draft"), // only issues that have actually been issued
      ),
    )
    .orderBy(desc(issues.createdAt));
}

/** Issued reports distributed to the signed-in auditee — nothing else. */
export async function listMyReports() {
  const user = await requirePortalUser();
  return db
    .select({
      id: reports.id,
      title: reports.title,
      issuedAt: reports.issuedAt,
      entityName: entities.name,
    })
    .from(reportDistribution)
    .innerJoin(reports, eq(reportDistribution.reportId, reports.id))
    .innerJoin(engagements, eq(reports.engagementId, engagements.id))
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .where(
      and(
        eq(reportDistribution.recipientUserId, user.id), // the wall
        eq(reports.status, "issued"),
      ),
    )
    .orderBy(desc(reports.issuedAt));
}

export async function getMyIssue(id: string) {
  const user = await requirePortalUser();
  const [issue] = await db
    .select({
      id: issues.id,
      title: issues.title,
      status: issues.status,
      dueDate: issues.dueDate,
      condition: issues.condition,
      recommendation: issues.recommendation,
      managementResponse: issues.managementResponse,
      entityName: entities.name,
      severityLabel: ratingSchemeLevels.label,
      severityColor: ratingSchemeLevels.color,
      ownerUserId: issues.ownerUserId,
    })
    .from(issues)
    .innerJoin(entities, eq(issues.entityId, entities.id))
    .leftJoin(ratingSchemeLevels, eq(issues.severityLevelId, ratingSchemeLevels.id))
    .where(and(eq(issues.id, id), eq(issues.ownerUserId, user.id))); // the wall
  if (!issue || issue.status === "draft") return null;

  const updates = await db
    .select({
      id: remediationUpdates.id,
      narrative: remediationUpdates.narrative,
      createdAt: remediationUpdates.createdAt,
      authorName: users.name,
      authorRole: users.role,
    })
    .from(remediationUpdates)
    .innerJoin(users, eq(remediationUpdates.authorId, users.id))
    .where(eq(remediationUpdates.issueId, id))
    .orderBy(desc(remediationUpdates.createdAt));

  const updateIds = updates.map((u) => u.id);
  const evidence =
    updateIds.length > 0
      ? await db
          .select({
            id: attachments.id,
            filename: attachments.filename,
            subjectId: attachmentLinks.subjectId,
          })
          .from(attachmentLinks)
          .innerJoin(attachments, eq(attachmentLinks.attachmentId, attachments.id))
          .where(eq(attachmentLinks.subjectType, "remediation_update"))
      : [];

  const extensions = await db
    .select()
    .from(issueDueDateChanges)
    .where(eq(issueDueDateChanges.issueId, id))
    .orderBy(desc(issueDueDateChanges.createdAt));

  return {
    ...issue,
    updates: updates.map((u) => ({
      ...u,
      evidence: evidence.filter((e) => e.subjectId === u.id),
    })),
    extensions,
  };
}
