import "server-only";
import { asc, count, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import {
  aiSettings,
  appSettings,
  ratingSchemeLevels,
  ratingSchemes,
  riskScaleLevels,
  riskScales,
  templates,
  users,
} from "@/server/db/schema";
import { authorize } from "@/server/auth/authorize";

/** First-run detection for the /setup flow (unauthenticated by design). */
export async function hasAnyUsers(): Promise<boolean> {
  const [row] = await db.select({ n: count() }).from(users);
  return (row?.n ?? 0) > 0;
}

export async function listUsers() {
  await authorize("users.manage");
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      availableHoursPerYear: users.availableHoursPerYear,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.name));
}

export async function listRiskScales() {
  await authorize("settings.manage");
  const scales = await db
    .select()
    .from(riskScales)
    .where(isNull(riskScales.archivedAt))
    .orderBy(asc(riskScales.name));
  const levels = await db
    .select()
    .from(riskScaleLevels)
    .orderBy(asc(riskScaleLevels.sortOrder));
  return scales.map((s) => ({
    ...s,
    levels: levels.filter((l) => l.scaleId === s.id),
  }));
}

export async function listRatingSchemes() {
  await authorize("settings.manage");
  const schemes = await db
    .select()
    .from(ratingSchemes)
    .where(isNull(ratingSchemes.archivedAt))
    .orderBy(asc(ratingSchemes.name));
  const levels = await db
    .select()
    .from(ratingSchemeLevels)
    .orderBy(asc(ratingSchemeLevels.sortOrder));
  return schemes.map((s) => ({
    ...s,
    levels: levels.filter((l) => l.schemeId === s.id),
  }));
}

export async function listTemplates() {
  await authorize("settings.manage");
  return db
    .select()
    .from(templates)
    .where(isNull(templates.archivedAt))
    .orderBy(asc(templates.name));
}

export async function getAiSettingsForUi() {
  await authorize("settings.manage");
  const [row] = await db.select().from(aiSettings).limit(1);
  if (!row) return null;
  // The key itself never leaves the server.
  return {
    provider: row.provider,
    baseUrl: row.baseUrl,
    model: row.model,
    enabled: row.enabled,
    hasKey: !!row.encryptedApiKey,
  };
}

export async function getAppSettings() {
  await authorize("settings.manage");
  const [row] = await db.select().from(appSettings).limit(1);
  return row ?? null;
}
