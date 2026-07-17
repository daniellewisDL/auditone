import "server-only";
import { and, asc, desc, eq, isNull, lt, notInArray } from "drizzle-orm";
import { db } from "@/server/db";
import {
  engagements,
  entities,
  issueDueDateChanges,
  issueStatusHistory,
  issues,
  ratingSchemeLevels,
  ratingSchemes,
  remediationUpdates,
  users,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

const CLOSED_STATUSES = ["closed_verified", "risk_accepted"] as const;

export function isOverdue(issue: { dueDate: string | null; status: string }): boolean {
  if (!issue.dueDate) return false;
  if ((CLOSED_STATUSES as readonly string[]).includes(issue.status)) return false;
  return issue.dueDate < new Date().toISOString().slice(0, 10);
}

export async function listIssues() {
  await authorize("issue.view");
  return db
    .select({
      id: issues.id,
      title: issues.title,
      status: issues.status,
      dueDate: issues.dueDate,
      entityName: entities.name,
      engagementTitle: engagements.title,
      severityLabel: ratingSchemeLevels.label,
      severityColor: ratingSchemeLevels.color,
      ownerName: users.name,
    })
    .from(issues)
    .innerJoin(entities, eq(issues.entityId, entities.id))
    .leftJoin(engagements, eq(issues.engagementId, engagements.id))
    .leftJoin(ratingSchemeLevels, eq(issues.severityLevelId, ratingSchemeLevels.id))
    .leftJoin(users, eq(issues.ownerUserId, users.id))
    .where(isNull(issues.archivedAt))
    .orderBy(desc(issues.createdAt));
}

export async function getIssue(id: string) {
  await authorize("issue.view");
  const [issue] = await db.select().from(issues).where(eq(issues.id, id));
  if (!issue) return null;

  const [history, updates, extensions] = await Promise.all([
    db
      .select({
        id: issueStatusHistory.id,
        fromStatus: issueStatusHistory.fromStatus,
        toStatus: issueStatusHistory.toStatus,
        note: issueStatusHistory.note,
        createdAt: issueStatusHistory.createdAt,
        actorName: users.name,
      })
      .from(issueStatusHistory)
      .innerJoin(users, eq(issueStatusHistory.actorId, users.id))
      .where(eq(issueStatusHistory.issueId, id))
      .orderBy(desc(issueStatusHistory.createdAt)),
    db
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
      .orderBy(desc(remediationUpdates.createdAt)),
    db
      .select()
      .from(issueDueDateChanges)
      .where(eq(issueDueDateChanges.issueId, id))
      .orderBy(desc(issueDueDateChanges.createdAt)),
  ]);

  return { ...issue, history, updates, extensions };
}

export async function getIssueFormOptions() {
  await authorize("issue.view");
  const [entityRows, engagementRows, severityLevels, auditeeUsers] = await Promise.all([
    db
      .select({ id: entities.id, name: entities.name })
      .from(entities)
      .where(isNull(entities.archivedAt))
      .orderBy(asc(entities.name)),
    db
      .select({ id: engagements.id, title: engagements.title })
      .from(engagements)
      .where(isNull(engagements.archivedAt))
      .orderBy(desc(engagements.createdAt)),
    db
      .select({
        id: ratingSchemeLevels.id,
        label: ratingSchemeLevels.label,
        color: ratingSchemeLevels.color,
        schemeId: ratingSchemeLevels.schemeId,
      })
      .from(ratingSchemeLevels)
      .innerJoin(ratingSchemes, eq(ratingSchemeLevels.schemeId, ratingSchemes.id))
      .where(and(eq(ratingSchemes.kind, "issue_severity"), isNull(ratingSchemes.archivedAt)))
      .orderBy(asc(ratingSchemeLevels.sortOrder)),
    db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.role, "auditee"))
      .orderBy(asc(users.name)),
  ]);
  return {
    entities: entityRows,
    engagements: engagementRows,
    severityLevels,
    auditees: auditeeUsers,
  };
}

/** Aging summary for the issues list header (overdue is DERIVED). */
export async function getIssueAging() {
  await authorize("issue.view");
  const open = await db
    .select({ id: issues.id, dueDate: issues.dueDate, status: issues.status })
    .from(issues)
    .where(
      and(
        isNull(issues.archivedAt),
        notInArray(issues.status, [...CLOSED_STATUSES, "draft"]),
      ),
    );
  const today = new Date().toISOString().slice(0, 10);
  const overdue = open.filter((i) => i.dueDate && i.dueDate < today);
  return { openCount: open.length, overdueCount: overdue.length };
}
