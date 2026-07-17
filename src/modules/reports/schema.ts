import { z } from "zod";

export const createReportSchema = z.object({
  engagementId: z.uuid(),
  title: z.string().min(1).max(300),
});

export const addBlockSchema = z.object({
  reportId: z.uuid(),
  type: z.enum([
    "heading",
    "rich_text",
    "exec_summary_ai",
    "scope_auto",
    "findings_table_auto",
  ]),
});

export const updateBlockTextSchema = z.object({
  blockId: z.uuid(),
  text: z.string().max(100000),
});

export const blockIdSchema = z.object({ blockId: z.uuid() });

export const moveBlockSchema = z.object({
  blockId: z.uuid(),
  direction: z.enum(["up", "down"]),
});

export const reportIdSchema = z.object({ reportId: z.uuid() });

export const transitionReportSchema = z.object({
  reportId: z.uuid(),
  to: z.enum(["in_review", "approved", "issued", "draft"]),
});

export const distributeReportSchema = z.object({
  reportId: z.uuid(),
  recipientUserId: z.string().min(1),
});
