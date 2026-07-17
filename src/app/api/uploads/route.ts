import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { attachmentLinks, attachments } from "@/server/db/schema";
import { authorize, UnauthorizedError } from "@/server/auth/authorize";
import { getSession } from "@/server/auth/session";
import { putFile } from "@/server/files/storage";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB

// Subject types auditees may attach evidence to from the portal.
const AUDITEE_SUBJECTS = new Set(["remediation_update"]);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const subjectType = String(form.get("subjectType") ?? "");
  const subjectId = String(form.get("subjectId") ?? "");

  if (!(file instanceof File) || !subjectType || !subjectId) {
    return NextResponse.json({ error: "Missing file or subject" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "File exceeds 100 MB limit" }, { status: 413 });
  }

  try {
    if (session.user.role === "auditee") {
      if (!AUDITEE_SUBJECTS.has(subjectType)) throw new UnauthorizedError();
      // Ownership of the remediation update is validated in Phase 5's
      // portal actions, which create the update before the upload runs.
    } else {
      await authorize("engagement.edit");
    }
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
    throw e;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await putFile(buffer);

  const [attachment] = await db
    .insert(attachments)
    .values({
      storageKey: stored.storageKey,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: stored.sizeBytes,
      sha256: stored.sha256,
      uploadedBy: session.user.id,
    })
    .returning({ id: attachments.id });

  await db.insert(attachmentLinks).values({
    attachmentId: attachment.id,
    subjectType,
    subjectId,
  });

  return NextResponse.json({ id: attachment.id });
}
