import {
  bigint,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { attachments } from "./common";
import { engagements, workpapers } from "./engagements";

// Data testing workbench (IIA Std 14.1 analytics evidence; Std 10.3 tech resources).

export const ingestStatusEnum = pgEnum("ingest_status", [
  "pending",
  "processing",
  "ready",
  "failed",
]);

export const datasets = pgTable("datasets", {
  id: pk(),
  name: text("name").notNull(),
  engagementId: uuid("engagement_id").references(() => engagements.id),
  sourceAttachmentId: uuid("source_attachment_id")
    .notNull()
    .references(() => attachments.id),
  parquetStorageKey: text("parquet_storage_key"),
  rowCount: bigint("row_count", { mode: "number" }),
  ingestStatus: ingestStatusEnum("ingest_status").notNull().default("pending"),
  ingestError: text("ingest_error"),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const datasetColumns = pgTable(
  "dataset_columns",
  {
    id: pk(),
    datasetId: uuid("dataset_id")
      .notNull()
      .references(() => datasets.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    inferredType: text("inferred_type").notNull(),
    nullPct: integer("null_pct"),
    distinctCount: bigint("distinct_count", { mode: "number" }),
    minValue: text("min_value"),
    maxValue: text("max_value"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("dataset_columns_dataset_idx").on(t.datasetId)],
);

export const savedTests = pgTable("saved_tests", {
  id: pk(),
  name: text("name").notNull(),
  description: text("description"),
  sqlText: text("sql_text").notNull(),
  // Which dataset(s) the SQL references, keyed by the table alias used in SQL.
  datasetBindings: jsonb("dataset_bindings").notNull().default([]),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const testRunStatusEnum = pgEnum("test_run_status", [
  "running",
  "succeeded",
  "failed",
]);

export const testRuns = pgTable("test_runs", {
  id: pk(),
  savedTestId: uuid("saved_test_id").references(() => savedTests.id), // null = ad-hoc query
  sqlText: text("sql_text").notNull(), // SQL as actually run (frozen)
  status: testRunStatusEnum("status").notNull().default("running"),
  durationMs: integer("duration_ms"),
  rowCount: bigint("row_count", { mode: "number" }),
  resultStorageKey: text("result_storage_key"), // result parquet/csv on disk
  error: text("error"),
  ...timestamps,
  createdBy: createdBy(),
});

// How analytic results become engagement evidence.
export const workpaperTestLinks = pgTable(
  "workpaper_test_links",
  {
    id: pk(),
    workpaperId: uuid("workpaper_id")
      .notNull()
      .references(() => workpapers.id, { onDelete: "cascade" }),
    testRunId: uuid("test_run_id")
      .notNull()
      .references(() => testRuns.id),
    ...timestamps,
  },
  (t) => [unique("workpaper_test_links_uq").on(t.workpaperId, t.testRunId)],
);
