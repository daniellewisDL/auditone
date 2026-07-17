import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { attachments, datasets } from "@/server/db/schema";
import { authorize, UnauthorizedError } from "@/server/auth/authorize";
import { putFile } from "@/server/files/storage";
import { ingestDataset } from "@/server/duckdb/ingest";

const MAX_DATASET_BYTES = 200 * 1024 * 1024; // 200 MB

export async function POST(request: Request) {
  let userId: string;
  try {
    const user = await authorize("workbench.run");
    userId = user.id;
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
    throw e;
  }

  const form = await request.formData();
  const file = form.get("file");
  const name = String(form.get("name") ?? "");
  if (!(file instanceof File) || !name) {
    return NextResponse.json({ error: "Missing file or name" }, { status: 400 });
  }
  if (!/\.(csv|xlsx?)$/i.test(file.name)) {
    return NextResponse.json(
      { error: "Only CSV and Excel files are supported" },
      { status: 400 },
    );
  }
  if (file.size > MAX_DATASET_BYTES) {
    return NextResponse.json({ error: "File exceeds 200 MB limit" }, { status: 413 });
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
      uploadedBy: userId,
    })
    .returning({ id: attachments.id });

  const [dataset] = await db
    .insert(datasets)
    .values({
      name,
      sourceAttachmentId: attachment.id,
      ingestStatus: "processing",
      createdBy: userId,
    })
    .returning({ id: datasets.id });

  try {
    await ingestDataset(dataset.id, buffer, file.name);
  } catch (e) {
    return NextResponse.json(
      {
        id: dataset.id,
        error: e instanceof Error ? e.message : "Ingest failed",
      },
      { status: 422 },
    );
  }

  return NextResponse.json({ id: dataset.id });
}
