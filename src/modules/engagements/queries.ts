import "server-only";
import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import {
  attachmentLinks,
  attachments,
  engagements,
  entities,
  issues,
  planItems,
  rcmRows,
  reviewNotes,
  scopeDocs,
  templates,
  users,
  workpapers,
  workProgramSteps,
  workPrograms,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

export async function listEngagements() {
  await authorize("engagement.view");
  return db
    .select({
      id: engagements.id,
      title: engagements.title,
      phase: engagements.phase,
      startDate: engagements.startDate,
      endDate: engagements.endDate,
      entityName: entities.name,
      leadName: users.name,
    })
    .from(engagements)
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .leftJoin(users, eq(engagements.leadId, users.id))
    .where(isNull(engagements.archivedAt))
    .orderBy(desc(engagements.createdAt));
}

export async function getEngagement(id: string) {
  await authorize("engagement.view");
  const [row] = await db
    .select({
      id: engagements.id,
      planItemId: engagements.planItemId,
      entityId: engagements.entityId,
      title: engagements.title,
      phase: engagements.phase,
      startDate: engagements.startDate,
      endDate: engagements.endDate,
      leadId: engagements.leadId,
      objective: engagements.objective,
      entityName: entities.name,
      leadName: users.name,
    })
    .from(engagements)
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .leftJoin(users, eq(engagements.leadId, users.id))
    .where(eq(engagements.id, id));
  if (!row) return null;

  const [scope] = await db
    .select()
    .from(scopeDocs)
    .where(eq(scopeDocs.engagementId, id))
    .orderBy(desc(scopeDocs.createdAt))
    .limit(1);

  const rcm = await db
    .select()
    .from(rcmRows)
    .where(eq(rcmRows.engagementId, id))
    .orderBy(asc(rcmRows.sortOrder), asc(rcmRows.createdAt));

  const [program] = await db
    .select()
    .from(workPrograms)
    .where(eq(workPrograms.engagementId, id))
    .limit(1);

  const steps = program
    ? await db
        .select({
          id: workProgramSteps.id,
          sortOrder: workProgramSteps.sortOrder,
          description: workProgramSteps.description,
          assignedTo: workProgramSteps.assignedTo,
          assignedToName: users.name,
          status: workProgramSteps.status,
          conclusion: workProgramSteps.conclusion,
        })
        .from(workProgramSteps)
        .leftJoin(users, eq(workProgramSteps.assignedTo, users.id))
        .where(eq(workProgramSteps.workProgramId, program.id))
        .orderBy(asc(workProgramSteps.sortOrder))
    : [];

  const wps = await db
    .select({
      id: workpapers.id,
      refNo: workpapers.refNo,
      title: workpapers.title,
      status: workpapers.status,
      preparerId: workpapers.preparerId,
      reviewerId: workpapers.reviewerId,
    })
    .from(workpapers)
    .where(and(eq(workpapers.engagementId, id), isNull(workpapers.archivedAt)))
    .orderBy(asc(workpapers.refNo));

  const openNotes = await db
    .select({ workpaperId: reviewNotes.workpaperId, n: count() })
    .from(reviewNotes)
    .where(eq(reviewNotes.status, "open"))
    .groupBy(reviewNotes.workpaperId);

  return {
    ...row,
    scope: scope ?? null,
    rcm,
    program: program ?? null,
    steps,
    workpapers: wps.map((wp) => ({
      ...wp,
      openNotes: openNotes.find((n) => n.workpaperId === wp.id)?.n ?? 0,
    })),
  };
}

export async function getWorkpaper(id: string) {
  await authorize("engagement.view");
  const [wp] = await db.select().from(workpapers).where(eq(workpapers.id, id));
  if (!wp) return null;

  const notes = await db
    .select({
      id: reviewNotes.id,
      text: reviewNotes.text,
      status: reviewNotes.status,
      authorName: users.name,
      createdAt: reviewNotes.createdAt,
    })
    .from(reviewNotes)
    .innerJoin(users, eq(reviewNotes.authorId, users.id))
    .where(eq(reviewNotes.workpaperId, id))
    .orderBy(desc(reviewNotes.createdAt));

  const evidence = await db
    .select({
      id: attachments.id,
      filename: attachments.filename,
      sizeBytes: attachments.sizeBytes,
      createdAt: attachments.createdAt,
    })
    .from(attachmentLinks)
    .innerJoin(attachments, eq(attachmentLinks.attachmentId, attachments.id))
    .where(
      and(
        eq(attachmentLinks.subjectType, "workpaper"),
        eq(attachmentLinks.subjectId, id),
      ),
    )
    .orderBy(desc(attachments.createdAt));

  const [preparer] = wp.preparerId
    ? await db.select({ name: users.name }).from(users).where(eq(users.id, wp.preparerId))
    : [null];
  const [reviewer] = wp.reviewerId
    ? await db.select({ name: users.name }).from(users).where(eq(users.id, wp.reviewerId))
    : [null];

  return {
    ...wp,
    notes,
    evidence,
    preparerName: preparer?.name ?? null,
    reviewerName: reviewer?.name ?? null,
  };
}

/** Support data for engagement creation/edit forms. */
export async function getEngagementFormOptions() {
  await authorize("engagement.view");
  const [entityRows, teamUsers, planItemRows, programTemplates] = await Promise.all([
    db
      .select({ id: entities.id, name: entities.name })
      .from(entities)
      .where(isNull(entities.archivedAt))
      .orderBy(asc(entities.name)),
    db
      .select({ id: users.id, name: users.name })
      .from(users)
      .orderBy(asc(users.name)),
    db
      .select({
        id: planItems.id,
        title: planItems.title,
        entityId: planItems.entityId,
        engagementId: planItems.engagementId,
      })
      .from(planItems)
      .where(and(isNull(planItems.archivedAt), isNull(planItems.engagementId)))
      .orderBy(asc(planItems.title)),
    db
      .select({ id: templates.id, name: templates.name, content: templates.content })
      .from(templates)
      .where(and(eq(templates.type, "work_program"), isNull(templates.archivedAt)))
      .orderBy(asc(templates.name)),
  ]);
  return {
    entities: entityRows,
    teamUsers: teamUsers.filter(Boolean),
    planItems: planItemRows,
    templates: programTemplates,
  };
}

/** Issues raised from this engagement (summary for the overview tab). */
export async function getEngagementIssueSummary(engagementId: string) {
  await authorize("engagement.view");
  const [row] = await db
    .select({ n: count() })
    .from(issues)
    .where(and(eq(issues.engagementId, engagementId), isNull(issues.archivedAt)));
  return row?.n ?? 0;
}
