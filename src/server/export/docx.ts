import "server-only";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  blockFindings,
  blockScopeText,
  blockText,
  type ReportRenderData,
} from "./render-report";

// Editable Word export — clean structure, not pixel parity with the PDF.
export async function reportToDocx(data: ReportRenderData): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: `${data.orgName} — Internal Audit`,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      text: `${data.engagementTitle} · ${data.entityName} · v${data.versionNo}${
        data.issuedAt ? ` · Issued ${data.issuedAt}` : " · DRAFT"
      }`,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ text: "" }),
  ];

  const pushParagraphs = (text: string) => {
    for (const p of text.split(/\n{2,}/)) {
      if (p.trim()) children.push(new Paragraph({ text: p.trim() }));
    }
  };

  for (const block of data.blocks) {
    switch (block.type) {
      case "heading":
        children.push(
          new Paragraph({
            text: blockText(block) || data.title,
            heading: HeadingLevel.HEADING_1,
          }),
        );
        break;
      case "rich_text":
        pushParagraphs(blockText(block));
        break;
      case "exec_summary_ai":
        children.push(
          new Paragraph({ text: "Executive Summary", heading: HeadingLevel.HEADING_2 }),
        );
        pushParagraphs(blockText(block));
        break;
      case "scope_auto": {
        const scope = blockScopeText(block);
        if (scope) {
          children.push(
            new Paragraph({
              text: "Objectives & Scope",
              heading: HeadingLevel.HEADING_2,
            }),
          );
          pushParagraphs(scope);
        }
        break;
      }
      case "findings_table_auto": {
        const findings = blockFindings(block);
        if (findings.length === 0) break;
        children.push(
          new Paragraph({
            text: "Findings & Recommendations",
            heading: HeadingLevel.HEADING_2,
          }),
        );
        const headerRow = new TableRow({
          children: ["Finding", "Rating", "Recommendation", "Management Response"].map(
            (h) =>
              new TableCell({
                children: [
                  new Paragraph({ children: [new TextRun({ text: h, bold: true })] }),
                ],
              }),
          ),
        });
        const rows = findings.map(
          (f) =>
            new TableRow({
              children: [
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: f.title, bold: true })],
                    }),
                    ...(f.condition ? [new Paragraph({ text: f.condition })] : []),
                  ],
                }),
                new TableCell({
                  children: [new Paragraph({ text: f.severityLabel ?? "—" })],
                }),
                new TableCell({
                  children: [new Paragraph({ text: f.recommendation ?? "" })],
                }),
                new TableCell({
                  children: [
                    new Paragraph({ text: f.managementResponse ?? "" }),
                    ...(f.dueDate ? [new Paragraph({ text: `Due ${f.dueDate}` })] : []),
                  ],
                }),
              ],
            }),
        );
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...rows],
          }),
        );
        break;
      }
    }
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc) as Promise<Buffer>;
}
