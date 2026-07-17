import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/server/db";
import {
  appSettings,
  engagements,
  entities,
  reportBlocks,
  reportDistribution,
  reports,
  reportVersions,
} from "@/server/db/schema";
import { roleHasPermission } from "@/lib/permissions";
import { getSession } from "@/server/auth/session";
import { reportToDocx } from "@/server/export/docx";
import { htmlToPdf } from "@/server/export/pdf";
import { renderReportHtml, type BlockData } from "@/server/export/render-report";

/**
 * Export a report as PDF (?format=pdf, default) or Word (?format=docx).
 * Team members export any report; auditees only issued reports distributed
 * to them (issued snapshot only).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { reportId } = await params;
  const format = new URL(request.url).searchParams.get("format") ?? "pdf";

  const [report] = await db
    .select({
      id: reports.id,
      title: reports.title,
      status: reports.status,
      currentVersionNo: reports.currentVersionNo,
      issuedAt: reports.issuedAt,
      engagementTitle: engagements.title,
      entityName: entities.name,
    })
    .from(reports)
    .innerJoin(engagements, eq(reports.engagementId, engagements.id))
    .innerJoin(entities, eq(engagements.entityId, entities.id))
    .where(eq(reports.id, reportId));
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAuditee = session.user.role === "auditee";
  if (isAuditee) {
    const dist = await db
      .select()
      .from(reportDistribution)
      .where(eq(reportDistribution.reportId, reportId));
    const allowed =
      report.status === "issued" &&
      dist.some((d) => d.recipientUserId === session.user.id);
    if (!allowed) return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  } else if (!roleHasPermission(session.user.role, "report.view")) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  // Auditees get the immutable issued snapshot; the team gets live blocks.
  let blocks: BlockData[];
  if (isAuditee) {
    const versions = await db
      .select()
      .from(reportVersions)
      .where(eq(reportVersions.reportId, reportId));
    const latest = versions.sort((a, b) => b.versionNo - a.versionNo)[0];
    blocks = (latest?.blocksSnapshot ?? []) as BlockData[];
  } else {
    blocks = await db
      .select()
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, reportId))
      .orderBy(asc(reportBlocks.orderIndex));
  }

  const [org] = await db.select().from(appSettings).limit(1);
  const renderData = {
    title: report.title,
    entityName: report.entityName,
    engagementTitle: report.engagementTitle,
    orgName: org?.orgName ?? "Internal Audit",
    issuedAt: report.issuedAt ? report.issuedAt.toISOString().slice(0, 10) : null,
    versionNo: report.currentVersionNo,
    blocks,
  };

  const filenameBase = report.title.replace(/[^\w\- ]+/g, "").slice(0, 80) || "report";

  if (format === "docx") {
    const buffer = await reportToDocx(renderData);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filenameBase}.docx"`,
      },
    });
  }

  const pdf = await htmlToPdf(renderReportHtml(renderData));
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filenameBase}.pdf"`,
    },
  });
}
