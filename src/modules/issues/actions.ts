"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { roleHasPermission } from "@/lib/permissions";
import { db } from "@/server/db";
import {
  issueDueDateChanges,
  issueStatusHistory,
  issues,
  remediationUpdates,
} from "@/server/db/schema";
import {
  decideExtensionSchema,
  saveIssueSchema,
  teamRemediationUpdateSchema,
  transitionIssueSchema,
  type IssueStatus,
} from "./schema";

// Allowed team-side transitions (IIA Std 14.4/15.2; risk acceptance → 11.5).
const TEAM_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  draft: ["issued"],
  issued: ["in_remediation", "risk_accepted", "draft"],
  in_remediation: ["evidence_submitted", "risk_accepted"],
  evidence_submitted: ["closed_verified", "reopened", "risk_accepted"],
  closed_verified: ["reopened"],
  risk_accepted: ["reopened"],
  reopened: ["in_remediation", "closed_verified", "risk_accepted"],
};

// Closing and risk acceptance need issue.close; issuing needs issue.issue.
const CLOSE_TARGETS: IssueStatus[] = ["closed_verified", "risk_accepted", "reopened"];

export const saveIssue = authActionClient("issue.edit")
  .inputSchema(saveIssueSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { id, ...fields } = parsedInput;
    const values = {
      ...fields,
      engagementId: fields.engagementId ?? null,
      severityLevelId: fields.severityLevelId ?? null,
      ownerUserId: fields.ownerUserId ?? null,
      dueDate: fields.dueDate ?? null,
    };
    let issueId = id;
    if (id) {
      await db.update(issues).set(values).where(eq(issues.id, id));
    } else {
      const [created] = await db
        .insert(issues)
        .values({ ...values, createdBy: ctx.user.id })
        .returning({ id: issues.id });
      issueId = created.id;
      await db.insert(issueStatusHistory).values({
        issueId: created.id,
        fromStatus: null,
        toStatus: "draft",
        actorId: ctx.user.id,
        note: "Issue created",
      });
    }
    revalidatePath("/issues");
    return { id: issueId };
  });

export const transitionIssue = authActionClient("issue.edit")
  .inputSchema(transitionIssueSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [issue] = await db.select().from(issues).where(eq(issues.id, parsedInput.id));
    if (!issue) throw new Error("Issue not found");

    const allowed = TEAM_TRANSITIONS[issue.status] ?? [];
    if (!allowed.includes(parsedInput.to)) {
      throw new Error(`Cannot move from ${issue.status} to ${parsedInput.to}`);
    }
    if (parsedInput.to === "issued" && !roleHasPermission(ctx.user.role, "issue.issue")) {
      throw new Error("Only managers can issue findings");
    }
    if (
      CLOSE_TARGETS.includes(parsedInput.to) &&
      !roleHasPermission(ctx.user.role, "issue.close")
    ) {
      throw new Error("Only managers can close, reopen, or accept risk");
    }
    if (parsedInput.to === "issued" && !issue.ownerUserId) {
      throw new Error("Assign an owner before issuing");
    }

    await db.transaction(async (tx) => {
      await tx
        .update(issues)
        .set({
          status: parsedInput.to,
          closedAt: parsedInput.to === "closed_verified" ? new Date() : null,
        })
        .where(eq(issues.id, parsedInput.id));
      await tx.insert(issueStatusHistory).values({
        issueId: parsedInput.id,
        fromStatus: issue.status,
        toStatus: parsedInput.to,
        actorId: ctx.user.id,
        note: parsedInput.note,
      });
    });

    revalidatePath("/issues");
    revalidatePath(`/issues/${parsedInput.id}`);
    return { ok: true };
  });

export const addTeamRemediationUpdate = authActionClient("issue.edit")
  .inputSchema(teamRemediationUpdateSchema)
  .action(async ({ parsedInput, ctx }) => {
    await db.insert(remediationUpdates).values({
      issueId: parsedInput.issueId,
      authorId: ctx.user.id,
      narrative: parsedInput.narrative,
    });
    revalidatePath(`/issues/${parsedInput.issueId}`);
    return { ok: true };
  });

export const decideExtension = authActionClient("issue.close")
  .inputSchema(decideExtensionSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [change] = await db
      .select()
      .from(issueDueDateChanges)
      .where(eq(issueDueDateChanges.id, parsedInput.changeId));
    if (!change) throw new Error("Request not found");
    if (change.status !== "requested") throw new Error("Already decided");

    await db.transaction(async (tx) => {
      await tx
        .update(issueDueDateChanges)
        .set({
          status: parsedInput.approve ? "approved" : "rejected",
          decidedBy: ctx.user.id,
          decidedAt: new Date(),
        })
        .where(eq(issueDueDateChanges.id, change.id));
      if (parsedInput.approve) {
        await tx
          .update(issues)
          .set({ dueDate: change.requestedDueDate })
          .where(eq(issues.id, change.issueId));
      }
    });

    revalidatePath(`/issues/${change.issueId}`);
    return { ok: true };
  });
