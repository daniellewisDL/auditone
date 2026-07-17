import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { Readable } from "node:stream";
import { db } from "@/server/db";
import {
  attachmentLinks,
  attachments,
  issues,
  remediationUpdates,
} from "@/server/db/schema";
import { getSession } from "@/server/auth/session";
import { getFileStream } from "@/server/files/storage";

/**
 * Authorization-gated download. Team members can fetch any file; auditees
 * only files linked to remediation updates on issues they own.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  const [attachment] = await db.select().from(attachments).where(eq(attachments.id, id));
  if (!attachment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (session.user.role === "auditee") {
    // The file must be linked to a remediation update on an issue this
    // auditee owns — nothing else is ever served to portal users.
    const links = await db
      .select({ subjectId: attachmentLinks.subjectId })
      .from(attachmentLinks)
      .where(
        and(
          eq(attachmentLinks.attachmentId, id),
          eq(attachmentLinks.subjectType, "remediation_update"),
        ),
      );
    let allowed = false;
    for (const link of links) {
      const [update] = await db
        .select({ issueId: remediationUpdates.issueId })
        .from(remediationUpdates)
        .where(eq(remediationUpdates.id, link.subjectId));
      if (!update) continue;
      const [issue] = await db
        .select({ ownerUserId: issues.ownerUserId })
        .from(issues)
        .where(eq(issues.id, update.issueId));
      if (issue?.ownerUserId === session.user.id) {
        allowed = true;
        break;
      }
    }
    if (!allowed) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
  }

  const stream = Readable.toWeb(getFileStream(attachment.storageKey)) as ReadableStream;
  return new NextResponse(stream, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(attachment.sizeBytes),
      "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.filename)}"`,
    },
  });
}
