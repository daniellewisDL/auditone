import "server-only";
import { asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import {
  datasetColumns,
  datasets,
  engagements,
  savedTests,
  testRuns,
  users,
  workpapers,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";
import { datasetViewName } from "@/server/duckdb/runner";

export async function listDatasets() {
  await authorize("workbench.view");
  const rows = await db
    .select()
    .from(datasets)
    .where(isNull(datasets.archivedAt))
    .orderBy(desc(datasets.createdAt));
  return rows.map((d) => ({ ...d, viewName: datasetViewName(d.name) }));
}

export async function getDataset(id: string) {
  await authorize("workbench.view");
  const [dataset] = await db.select().from(datasets).where(eq(datasets.id, id));
  if (!dataset) return null;
  const columns = await db
    .select()
    .from(datasetColumns)
    .where(eq(datasetColumns.datasetId, id))
    .orderBy(asc(datasetColumns.sortOrder));
  return { ...dataset, viewName: datasetViewName(dataset.name), columns };
}

export async function listSavedTests() {
  await authorize("workbench.view");
  const tests = await db
    .select({
      id: savedTests.id,
      name: savedTests.name,
      description: savedTests.description,
      sqlText: savedTests.sqlText,
      createdByName: users.name,
    })
    .from(savedTests)
    .leftJoin(users, eq(savedTests.createdBy, users.id))
    .where(isNull(savedTests.archivedAt))
    .orderBy(asc(savedTests.name));

  const runs = await db
    .select()
    .from(testRuns)
    .orderBy(desc(testRuns.createdAt));

  return tests.map((t) => ({
    ...t,
    lastRun: runs.find((r) => r.savedTestId === t.id) ?? null,
  }));
}

/** Open workpapers a test run can be linked into as evidence. */
export async function listWorkpapersForLinking() {
  await authorize("workbench.view");
  return db
    .select({
      id: workpapers.id,
      refNo: workpapers.refNo,
      title: workpapers.title,
      engagementTitle: engagements.title,
    })
    .from(workpapers)
    .innerJoin(engagements, eq(workpapers.engagementId, engagements.id))
    .where(isNull(workpapers.archivedAt))
    .orderBy(desc(workpapers.createdAt));
}

export async function listRecentRuns(limit = 20) {
  await authorize("workbench.view");
  return db
    .select({
      id: testRuns.id,
      sqlText: testRuns.sqlText,
      status: testRuns.status,
      rowCount: testRuns.rowCount,
      durationMs: testRuns.durationMs,
      createdAt: testRuns.createdAt,
      savedTestId: testRuns.savedTestId,
    })
    .from(testRuns)
    .orderBy(desc(testRuns.createdAt))
    .limit(limit);
}
