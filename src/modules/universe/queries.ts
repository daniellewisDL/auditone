import "server-only";
import { asc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import { entities } from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

export type EntityRow = typeof entities.$inferSelect;

export async function listEntities(): Promise<EntityRow[]> {
  await authorize("universe.view");
  return db
    .select()
    .from(entities)
    .where(isNull(entities.archivedAt))
    .orderBy(asc(entities.name));
}

export async function getEntity(id: string): Promise<EntityRow | null> {
  await authorize("universe.view");
  const [row] = await db.select().from(entities).where(eq(entities.id, id));
  return row ?? null;
}

export type EntityTreeNode = EntityRow & { children: EntityTreeNode[] };

/** Arrange the flat entity list into a parent → child tree. */
export function buildEntityTree(rows: EntityRow[]): EntityTreeNode[] {
  const byId = new Map<string, EntityTreeNode>(
    rows.map((r) => [r.id, { ...r, children: [] }]),
  );
  const roots: EntityTreeNode[] = [];
  for (const node of byId.values()) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
