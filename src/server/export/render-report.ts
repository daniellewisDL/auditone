import "server-only";

// One rendering path: report blocks -> print-ready HTML. Puppeteer prints
// this to PDF; the docx builder maps the same block data to Word content.

export type BlockData = {
  type: string;
  content: unknown;
};

export type ReportRenderData = {
  title: string;
  entityName: string;
  engagementTitle: string;
  orgName: string;
  issuedAt: string | null;
  versionNo: number;
  blocks: BlockData[];
};

type Finding = {
  title: string;
  severityLabel: string | null;
  severityColor: string | null;
  condition: string | null;
  recommendation: string | null;
  managementResponse: string | null;
  dueDate: string | null;
};

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replaceAll("\n", "<br/>")}</p>`)
    .join("");
}

export function blockText(block: BlockData): string {
  return ((block.content as { text?: string })?.text ?? "");
}

export function blockScopeText(block: BlockData): string {
  const c = block.content as { snapshot?: { scopeText?: string } } | null;
  return c?.snapshot?.scopeText ?? "";
}

export function blockFindings(block: BlockData): Finding[] {
  const c = block.content as { snapshot?: { findings?: Finding[] } } | null;
  return c?.snapshot?.findings ?? [];
}

export function renderReportHtml(data: ReportRenderData): string {
  const body = data.blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return `<h1>${esc(blockText(block) || data.title)}</h1>`;
        case "rich_text":
          return paragraphs(blockText(block));
        case "exec_summary_ai":
          return `<h2>Executive Summary</h2>${paragraphs(blockText(block))}`;
        case "scope_auto": {
          const scope = blockScopeText(block);
          return scope
            ? `<h2>Objectives &amp; Scope</h2>${paragraphs(scope)}`
            : "";
        }
        case "findings_table_auto": {
          const findings = blockFindings(block);
          if (findings.length === 0) return "";
          const rows = findings
            .map(
              (f) => `<tr>
                <td><strong>${esc(f.title)}</strong><br/>${esc(f.condition ?? "")}</td>
                <td style="color:${f.severityColor ?? "#374151"}">${esc(f.severityLabel ?? "—")}</td>
                <td>${esc(f.recommendation ?? "")}</td>
                <td>${esc(f.managementResponse ?? "")}${f.dueDate ? `<br/><em>Due ${esc(f.dueDate)}</em>` : ""}</td>
              </tr>`,
            )
            .join("");
          return `<h2>Findings &amp; Recommendations</h2>
            <table>
              <thead><tr><th>Finding</th><th>Rating</th><th>Recommendation</th><th>Management Response</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>`;
        }
        default:
          return "";
      }
    })
    .join("\n");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  @page { margin: 25mm 20mm; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #111827; font-size: 11pt; line-height: 1.5; }
  header.cover { border-bottom: 3px solid #111827; margin-bottom: 24px; padding-bottom: 12px; }
  header.cover .org { font-size: 10pt; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280; }
  header.cover .meta { font-size: 9pt; color: #6b7280; margin-top: 4px; }
  h1 { font-size: 20pt; margin: 0 0 4px; }
  h2 { font-size: 13pt; margin-top: 24px; border-bottom: 1px solid #d1d5db; padding-bottom: 4px; page-break-after: avoid; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-top: 8px; }
  th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; }
  tr { page-break-inside: avoid; }
</style>
</head>
<body>
  <header class="cover">
    <div class="org">${esc(data.orgName)} — Internal Audit</div>
    <div class="meta">
      ${esc(data.engagementTitle)} · ${esc(data.entityName)} · Version ${data.versionNo}
      ${data.issuedAt ? ` · Issued ${esc(data.issuedAt)}` : " · DRAFT"}
    </div>
  </header>
  ${body}
</body>
</html>`;
}
