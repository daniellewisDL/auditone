"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { db } from "@/server/db";
import {
  issueDueDateChanges,
  issueStatusHistory,
  issues,
  remediationUpdates,
} from "@/server/db/schema";
import { requirePortalUser } from "@/server/auth/authorize";
import {
  portalExtensionRequestSchema,
  portalRemediationUpdateSchema,
} from "./schema";

// Portal actions: auditee-only, always scoped to issues the signed-in user
// owns. The ownership check runs inside every action — never trust the id
// from the client alone.

const portalActionClient = createSafeActionClient({
  handleServerError(e) {
    return e instanceof Error ? e.message : "Something went wrong";
  },
}).use(async ({ next }) => {
  const user = await requirePortalUser();
  return next({ ctx: { user } });
});

async function requireOwnedIssue(issueId: string, userId: string) {
  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.id, issueId), eq(issues.ownerUserId, userId)));
  if (!issue || issue.status === "draft") throw new Error("Issue not found");
  return issue;
}

/**
 * Auditee posts a remediation update. The first update on an issued/reopened
 * issue moves it to in_remediation; "mark evidence submitted" moves it to
 * evidence_submitted for auditor verification (IIA Std 15.2).
 */
export const addPortalRemediationUpdate = portalActionClient
  .inputSchema(portalRemediationUpdateSchema)
  .action(async ({ parsedInput, ctx }) => {
    const issue = await requireOwnedIssue(parsedInput.issueId, ctx.user.id);
    if (["closed_verified", "risk_accepted"].includes(issue.status)) {
      throw new Error("This issue is closed");
    }

    const updateId = await db.transaction(async (tx) => {
      const [update] = await tx
        .insert(remediationUpdates)
        .values({
          issueId: issue.id,
          authorId: ctx.user.id,
          narrative: parsedInput.narrative,
        })
        .returning({ id: remediationUpdates.id });

      let newStatus: typeof issue.status | null = null;
      if (parsedInput.markEvidenceSubmitted && issue.status !== "evidence_submitted") {
        newStatus = "evidence_submitted";
      } else if (["issued", "reopened"].includes(issue.status)) {
        newStatus = "in_remediation";
      }

      if (newStatus) {
        await tx.update(issues).set({ status: newStatus }).where(eq(issues.id, issue.id));
        await tx.insert(issueStatusHistory).values({
          issueId: issue.id,
          fromStatus: issue.status,
          toStatus: newStatus,
          actorId: ctx.user.id,
          note: parsedInput.markEvidenceSubmitted
            ? "Owner marked evidence submitted"
            : "Owner posted a remediation update",
        });
      }
      return update.id;
    });

    revalidatePath(`/portal/issues/${issue.id}`);
    revalidatePath("/portal");
    return { updateId };
  });

export const requestDueDateExtension = portalActionClient
  .inputSchema(portalExtensionRequestSchema)
  .action(async ({ parsedInput, ctx }) => {
    const issue = await requireOwnedIssue(parsedInput.issueId, ctx.user.id);
    if (["closed_verified", "risk_accepted"].includes(issue.status)) {
      throw new Error("This issue is closed");
    }
    await db.insert(issueDueDateChanges).values({
      issueId: issue.id,
      previousDueDate: issue.dueDate,
      requestedDueDate: parsedInput.requestedDueDate,
      reason: parsedInput.reason,
      requestedBy: ctx.user.id,
    });
    revalidatePath(`/portal/issues/${issue.id}`);
    return { ok: true };
  });
