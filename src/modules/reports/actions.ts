"use server";

import { asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { authActionClient } from "@/lib/safe-action";
import { roleHasPermission } from "@/lib/permissions";
import { db } from "@/server/db";
import {
  reportBlocks,
  reportDistribution,
  reports,
  reportSignoffs,
  reportVersions,
} from "@/server/db/schema";
import { draftSection } from "@/server/ai/provider";
import { pullEngagementData } from "./queries";
import {
  addBlockSchema,
  blockIdSchema,
  createReportSchema,
  distributeReportSchema,
  moveBlockSchema,
  reportIdSchema,
  transitionReportSchema,
  updateBlockTextSchema,
} from "./schema";

const DEFAULT_BLOCKS = [
  { type: "heading" as const, content: { text: "" } },
  { type: "exec_summary_ai" as const, content: { text: "" } },
  { type: "scope_auto" as const, content: null },
  { type: "findings_table_auto" as const, content: null },
];

export const createReport = authActionClient("report.edit")
  .inputSchema(createReportSchema)
  .action(async ({ parsedInput, ctx }) => {
    const id = await db.transaction(async (tx) => {
      const [report] = await tx
        .insert(reports)
        .values({ ...parsedInput, createdBy: ctx.user.id })
        .returning({ id: reports.id });
      await tx.insert(reportBlocks).values(
        DEFAULT_BLOCKS.map((b, i) => ({
          reportId: report.id,
          orderIndex: i,
          type: b.type,
          content:
            b.type === "heading" ? { text: parsedInput.title } : b.content,
        })),
      );
      return report.id;
    });
    revalidatePath("/reports");
    return { id };
  });

export const addBlock = authActionClient("report.edit")
  .inputSchema(addBlockSchema)
  .action(async ({ parsedInput }) => {
    const existing = await db
      .select({ orderIndex: reportBlocks.orderIndex })
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, parsedInput.reportId))
      .orderBy(desc(reportBlocks.orderIndex))
      .limit(1);
    await db.insert(reportBlocks).values({
      reportId: parsedInput.reportId,
      orderIndex: (existing[0]?.orderIndex ?? -1) + 1,
      type: parsedInput.type,
      content: parsedInput.type.endsWith("_auto") ? null : { text: "" },
    });
    revalidatePath(`/reports/${parsedInput.reportId}`);
    return { ok: true };
  });

export const updateBlockText = authActionClient("report.edit")
  .inputSchema(updateBlockTextSchema)
  .action(async ({ parsedInput }) => {
    const [block] = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.id, parsedInput.blockId));
    if (!block) throw new Error("Block not found");
    await assertEditable(block.reportId);
    await db
      .update(reportBlocks)
      .set({ content: { text: parsedInput.text } })
      .where(eq(reportBlocks.id, parsedInput.blockId));
    revalidatePath(`/reports/${block.reportId}`);
    return { ok: true };
  });

export const removeBlock = authActionClient("report.edit")
  .inputSchema(blockIdSchema)
  .action(async ({ parsedInput }) => {
    const [block] = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.id, parsedInput.blockId));
    if (!block) throw new Error("Block not found");
    await assertEditable(block.reportId);
    await db.delete(reportBlocks).where(eq(reportBlocks.id, parsedInput.blockId));
    revalidatePath(`/reports/${block.reportId}`);
    return { ok: true };
  });

export const moveBlock = authActionClient("report.edit")
  .inputSchema(moveBlockSchema)
  .action(async ({ parsedInput }) => {
    const [block] = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.id, parsedInput.blockId));
    if (!block) throw new Error("Block not found");
    await assertEditable(block.reportId);
    const siblings = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, block.reportId))
      .orderBy(asc(reportBlocks.orderIndex));
    const idx = siblings.findIndex((b) => b.id === block.id);
    const swapWith = parsedInput.direction === "up" ? siblings[idx - 1] : siblings[idx + 1];
    if (!swapWith) return { ok: true };
    await db.transaction(async (tx) => {
      await tx
        .update(reportBlocks)
        .set({ orderIndex: swapWith.orderIndex })
        .where(eq(reportBlocks.id, block.id));
      await tx
        .update(reportBlocks)
        .set({ orderIndex: block.orderIndex })
        .where(eq(reportBlocks.id, swapWith.id));
    });
    revalidatePath(`/reports/${block.reportId}`);
    return { ok: true };
  });

/** Re-pull engagement data into every auto block (frozen snapshot). */
export const refreshAutoBlocks = authActionClient("report.edit")
  .inputSchema(reportIdSchema)
  .action(async ({ parsedInput }) => {
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, parsedInput.reportId));
    if (!report) throw new Error("Report not found");
    await assertEditable(report.id);

    const data = await pullEngagementData(report.engagementId);
    const blocks = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, report.id));

    for (const block of blocks) {
      if (block.type === "scope_auto") {
        await db
          .update(reportBlocks)
          .set({ content: { snapshot: { scopeText: data.scopeText }, refreshedAt: new Date().toISOString() } })
          .where(eq(reportBlocks.id, block.id));
      } else if (block.type === "findings_table_auto") {
        await db
          .update(reportBlocks)
          .set({ content: { snapshot: { findings: data.findings }, refreshedAt: new Date().toISOString() } })
          .where(eq(reportBlocks.id, block.id));
      }
    }
    revalidatePath(`/reports/${report.id}`);
    return { ok: true };
  });

/** AI-draft the exec summary block (IIA Std 11.2/15.1; auditor reviews). */
export const draftExecSummary = authActionClient("report.edit")
  .inputSchema(blockIdSchema)
  .action(async ({ parsedInput }) => {
    const [block] = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.id, parsedInput.blockId));
    if (!block || block.type !== "exec_summary_ai") throw new Error("Block not found");
    const [report] = await db.select().from(reports).where(eq(reports.id, block.reportId));
    if (!report) throw new Error("Report not found");
    await assertEditable(report.id);

    const data = await pullEngagementData(report.engagementId);
    const text = await draftSection("exec_summary", {
      engagement: data.engagement,
      scope: data.scopeText,
      findings: data.findings.map((f) => ({
        title: f.title,
        severity: f.severityLabel,
        condition: f.condition,
        effect: f.effect,
        recommendation: f.recommendation,
      })),
    });

    await db
      .update(reportBlocks)
      .set({ content: { text, aiDrafted: true } })
      .where(eq(reportBlocks.id, block.id));
    revalidatePath(`/reports/${report.id}`);
    return { ok: true };
  });

/**
 * Report lifecycle. Approval and issuance snapshot the full block set as an
 * immutable version (IIA Std 15.1; reissue path supports Std 11.4).
 */
export const transitionReport = authActionClient("report.edit")
  .inputSchema(transitionReportSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, parsedInput.reportId));
    if (!report) throw new Error("Report not found");

    const allowed: Record<string, string[]> = {
      draft: ["in_review"],
      in_review: ["approved", "draft"],
      approved: ["issued", "draft"],
      issued: ["draft"], // reopen for reissue (Std 11.4)
    };
    if (!allowed[report.status]?.includes(parsedInput.to)) {
      throw new Error(`Cannot move from ${report.status} to ${parsedInput.to}`);
    }
    if (
      parsedInput.to === "approved" &&
      !roleHasPermission(ctx.user.role, "report.approve")
    ) {
      throw new Error("Only managers can approve reports");
    }
    if (parsedInput.to === "issued" && !roleHasPermission(ctx.user.role, "report.issue")) {
      throw new Error("Only managers can issue reports");
    }

    await db.transaction(async (tx) => {
      let versionNo = report.currentVersionNo;
      if (parsedInput.to === "approved" || parsedInput.to === "issued") {
        versionNo += 1;
        const blocks = await tx
          .select()
          .from(reportBlocks)
          .where(eq(reportBlocks.reportId, report.id))
          .orderBy(asc(reportBlocks.orderIndex));
        await tx.insert(reportVersions).values({
          reportId: report.id,
          versionNo,
          blocksSnapshot: blocks,
          note: parsedInput.to === "issued" ? "Issued" : "Approved",
          createdBy: ctx.user.id,
        });
        await tx.insert(reportSignoffs).values({
          reportId: report.id,
          versionNo,
          role: parsedInput.to === "issued" ? "approver" : "reviewer",
          userId: ctx.user.id,
        });
      }
      await tx
        .update(reports)
        .set({
          status: parsedInput.to,
          currentVersionNo: versionNo,
          issuedAt: parsedInput.to === "issued" ? new Date() : report.issuedAt,
        })
        .where(eq(reports.id, report.id));
    });

    revalidatePath(`/reports/${report.id}`);
    revalidatePath("/reports");
    return { ok: true };
  });

export const distributeReport = authActionClient("report.issue")
  .inputSchema(distributeReportSchema)
  .action(async ({ parsedInput }) => {
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, parsedInput.reportId));
    if (!report) throw new Error("Report not found");
    if (report.status !== "issued") throw new Error("Issue the report first");
    await db
      .insert(reportDistribution)
      .values({
        reportId: parsedInput.reportId,
        recipientUserId: parsedInput.recipientUserId,
      })
      .onConflictDoNothing();
    revalidatePath(`/reports/${parsedInput.reportId}`);
    return { ok: true };
  });

async function assertEditable(reportId: string) {
  const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
  if (!report) throw new Error("Report not found");
  if (report.status === "issued") {
    throw new Error("Issued reports are locked — return to draft to reissue (Std 11.4)");
  }
}
