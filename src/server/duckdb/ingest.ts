import "server-only";
import { eq } from "drizzle-orm";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { datasetColumns, datasets } from "@/server/db/schema";
import { ingestCsvToParquet } from "./runner";

/**
 * Ingest an uploaded extract (CSV or XLSX) into parquet + column profile.
 * XLSX is converted to CSV first (first worksheet) so no DuckDB extensions
 * are needed — important for air-gapped self-hosts.
 */
export async function ingestDataset(
  datasetId: string,
  buffer: Buffer,
  filename: string,
): Promise<void> {
  const tmpDir = path.join(os.tmpdir(), "auditone-ingest");
  await mkdir(tmpDir, { recursive: true });
  const tmpCsv = path.join(tmpDir, `${datasetId}.csv`);

  try {
    if (/\.xlsx?$/i.test(filename)) {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
      const sheet = workbook.worksheets[0];
      if (!sheet) throw new Error("The workbook has no worksheets");
      const lines: string[] = [];
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = (row.values as unknown[]).slice(1); // exceljs is 1-indexed
        lines.push(
          values
            .map((v) => {
              const s =
                v == null
                  ? ""
                  : typeof v === "object" && v !== null && "text" in (v as object)
                    ? String((v as { text: unknown }).text)
                    : String(v);
              return `"${s.replaceAll('"', '""')}"`;
            })
            .join(","),
        );
      });
      await writeFile(tmpCsv, lines.join("\n"), "utf8");
    } else {
      await writeFile(tmpCsv, buffer);
    }

    const { rowCount, profile } = await ingestCsvToParquet(tmpCsv, datasetId);

    await db.transaction(async (tx) => {
      await tx
        .update(datasets)
        .set({
          ingestStatus: "ready",
          rowCount,
          parquetStorageKey: `datasets/${datasetId}.parquet`,
          ingestError: null,
        })
        .where(eq(datasets.id, datasetId));
      await tx.delete(datasetColumns).where(eq(datasetColumns.datasetId, datasetId));
      if (profile.length > 0) {
        await tx.insert(datasetColumns).values(
          profile.map((c, i) => ({ ...c, datasetId, sortOrder: i })),
        );
      }
    });
  } catch (e) {
    await db
      .update(datasets)
      .set({
        ingestStatus: "failed",
        ingestError: e instanceof Error ? e.message : "Ingest failed",
      })
      .where(eq(datasets.id, datasetId));
    throw e;
  } finally {
    await unlink(tmpCsv).catch(() => {});
  }
}
