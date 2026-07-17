import "server-only";
import { DuckDBInstance } from "@duckdb/node-api";
import { mkdir } from "node:fs/promises";
import path from "node:path";

// All DuckDB usage is isolated behind this module (worker-thread upgrade
// path). Every query runs in a fresh in-memory instance: dataset parquet
// files are registered as views, then external file access is switched OFF
// so user SQL cannot read or write arbitrary paths.

const DATA_DIR = process.env.DATA_DIR ?? "./data";
export const DATASETS_DIR = path.join(DATA_DIR, "datasets");

const MAX_RESULT_ROWS = 5000;
const QUERY_TIMEOUT_MS = 30_000;

export type QueryResult = {
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
};

export function datasetParquetPath(datasetId: string): string {
  return path.join(DATASETS_DIR, `${datasetId}.parquet`);
}

/** Sanitize a dataset name into a stable SQL identifier. */
export function datasetViewName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return base || "dataset";
}

async function withInstance<T>(fn: (conn: Awaited<ReturnType<DuckDBInstance["connect"]>>) => Promise<T>): Promise<T> {
  const instance = await DuckDBInstance.create(":memory:", {
    memory_limit: "512MB",
    threads: "2",
  });
  const conn = await instance.connect();
  try {
    return await fn(conn);
  } finally {
    conn.closeSync();
  }
}

/**
 * Ingest an uploaded CSV file into parquet + return row count and profile.
 * (XLSX is converted to CSV by the caller before this runs.)
 */
export async function ingestCsvToParquet(
  csvPath: string,
  datasetId: string,
): Promise<{
  rowCount: number;
  profile: {
    name: string;
    inferredType: string;
    nullPct: number | null;
    distinctCount: number | null;
    minValue: string | null;
    maxValue: string | null;
  }[];
}> {
  await mkdir(DATASETS_DIR, { recursive: true });
  const parquetPath = datasetParquetPath(datasetId);

  return withInstance(async (conn) => {
    await conn.run(
      `CREATE TABLE ingest AS SELECT * FROM read_csv_auto('${csvPath.replaceAll("'", "''")}')`,
    );
    const countReader = await conn.runAndReadAll(`SELECT count(*)::BIGINT AS n FROM ingest`);
    const rowCount = Number((countReader.getRowObjects()[0] as { n: unknown }).n);

    await conn.run(
      `COPY ingest TO '${parquetPath.replaceAll("'", "''")}' (FORMAT PARQUET)`,
    );

    const summaryReader = await conn.runAndReadAll(`SUMMARIZE ingest`);
    const profile = summaryReader.getRowObjects().map((r) => {
      const row = r as Record<string, unknown>;
      return {
        name: String(row.column_name),
        inferredType: String(row.column_type),
        nullPct: row.null_percentage != null ? Math.round(Number(row.null_percentage)) : null,
        distinctCount: row.approx_unique != null ? Number(row.approx_unique) : null,
        minValue: row.min != null ? String(row.min).slice(0, 200) : null,
        maxValue: row.max != null ? String(row.max).slice(0, 200) : null,
      };
    });

    return { rowCount, profile };
  });
}

/**
 * Run user SQL with every ready dataset registered as a view. External file
 * access is disabled before the user SQL executes.
 */
export async function runQuery(
  sql: string,
  datasets: { id: string; viewName: string }[],
): Promise<QueryResult> {
  const started = Date.now();
  return withInstance(async (conn) => {
    // Materialize (not views — views would read files lazily AFTER the
    // sandbox lock below and fail; tables load now, while access is allowed).
    for (const ds of datasets) {
      const p = datasetParquetPath(ds.id).replaceAll("'", "''");
      await conn.run(
        `CREATE TABLE "${ds.viewName}" AS SELECT * FROM read_parquet('${p}')`,
      );
    }
    // Lock the sandbox: no file reads/writes from user SQL.
    await conn.run(`SET enable_external_access = false`);

    const timeout = setTimeout(() => conn.interrupt(), QUERY_TIMEOUT_MS);
    try {
      const reader = await conn.runAndReadAll(sql);
      const columns = reader.columnNames();
      const allRows = reader.getRows();
      const truncated = allRows.length > MAX_RESULT_ROWS;
      const rows = allRows.slice(0, MAX_RESULT_ROWS).map((row) =>
        row.map((v) => {
          if (v === null || v === undefined) return null;
          if (typeof v === "bigint") return Number(v);
          if (typeof v === "object") return String(v);
          return v;
        }),
      );
      return {
        columns,
        rows,
        rowCount: allRows.length,
        truncated,
        durationMs: Date.now() - started,
      };
    } finally {
      clearTimeout(timeout);
    }
  });
}
