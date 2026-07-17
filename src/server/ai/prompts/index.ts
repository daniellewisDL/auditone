// Prompt registry — every AI feature's prompt lives here so the full AI
// surface is auditable in one place. Extend by adding a DraftKind and a
// builder; nothing else changes.

export type DraftKind = "exec_summary" | "finding_narrative";

type BuiltPrompt = { system: string; user: string };

const SYSTEM_BASE =
  "You are an experienced internal audit report writer. Write in clear, " +
  "professional, board-appropriate business English. Be factual and concise; " +
  "never invent facts that are not in the provided data. Output plain text " +
  "paragraphs without markdown headings.";

export const PROMPTS: Record<DraftKind, (ctx: Record<string, unknown>) => BuiltPrompt> = {
  exec_summary: (ctx) => ({
    system: SYSTEM_BASE,
    user:
      `Draft an executive summary (2-4 paragraphs) for an internal audit report.\n\n` +
      `Engagement: ${JSON.stringify(ctx.engagement ?? {})}\n` +
      `Scope: ${JSON.stringify(ctx.scope ?? "")}\n` +
      `Findings: ${JSON.stringify(ctx.findings ?? [])}\n\n` +
      `Cover: the engagement objective, overall conclusion, and the most ` +
      `significant findings with their business impact. The auditor will review ` +
      `and edit this draft before use.`,
  }),
  finding_narrative: (ctx) => ({
    system: SYSTEM_BASE,
    user:
      `Draft a finding narrative for an internal audit report using the ` +
      `condition / criteria / cause / effect structure.\n\n` +
      `Finding data: ${JSON.stringify(ctx.finding ?? {})}\n\n` +
      `Write 1-2 tight paragraphs weaving the elements together, followed by ` +
      `the recommendation. The auditor will review and edit this draft.`,
  }),
};
