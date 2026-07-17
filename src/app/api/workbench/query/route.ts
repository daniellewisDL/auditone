import { eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { datasets, testRuns } from "@/server/db/schema";
import { authorize, UnauthorizedError } from "@/server/auth/authorize";
import { datasetViewName, runQuery } from "@/server/duckdb/runner";

const bodySchema = z.object({
  sql: z.string().min(1).max(50000),
  savedTestId: z.uuid().optional(),
});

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

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ready = (
    await db.select().from(datasets).where(isNull(datasets.archivedAt))
  ).filter((d) => d.ingestStatus === "ready");

  const [run] = await db
    .insert(testRuns)
    .values({
      savedTestId: parsed.data.savedTestId ?? null,
      sqlText: parsed.data.sql,
      status: "running",
      createdBy: userId,
    })
    .returning({ id: testRuns.id });

  try {
    const result = await runQuery(
      parsed.data.sql,
      ready.map((d) => ({ id: d.id, viewName: datasetViewName(d.name) })),
    );
    await db
      .update(testRuns)
      .set({
        status: "succeeded",
        durationMs: result.durationMs,
        rowCount: result.rowCount,
      })
      .where(eq(testRuns.id, run.id));
    return NextResponse.json({ runId: run.id, ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Query failed";
    await db
      .update(testRuns)
      .set({ status: "failed", error: message })
      .where(eq(testRuns.id, run.id));
    return NextResponse.json({ runId: run.id, error: message }, { status: 422 });
  }
}
