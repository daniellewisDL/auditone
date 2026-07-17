import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";

// Local-disk storage for the self-hosted deployment. The interface is kept
// narrow (put/getStream/delete) so an S3 backend can slot in later.

const DATA_DIR = process.env.DATA_DIR ?? "./data";
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

export type StoredFile = {
  storageKey: string;
  sha256: string;
  sizeBytes: number;
};

export async function putFile(buffer: Buffer): Promise<StoredFile> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  // Content-addressed with a uuid suffix so identical files never collide
  // with differing metadata rows.
  const storageKey = `${sha256.slice(0, 2)}/${sha256}-${randomUUID().slice(0, 8)}`;
  const filePath = path.join(UPLOADS_DIR, storageKey);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, buffer);
  return { storageKey, sha256, sizeBytes: buffer.byteLength };
}

export function getFileStream(storageKey: string): Readable {
  assertSafeKey(storageKey);
  return createReadStream(path.join(UPLOADS_DIR, storageKey));
}

export async function deleteFile(storageKey: string): Promise<void> {
  assertSafeKey(storageKey);
  await unlink(path.join(UPLOADS_DIR, storageKey)).catch(() => {});
}

function assertSafeKey(storageKey: string) {
  if (storageKey.includes("..") || path.isAbsolute(storageKey)) {
    throw new Error("Invalid storage key");
  }
}
