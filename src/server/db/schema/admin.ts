import { boolean, integer, jsonb, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";

// Configurable methodology artifacts (IIA Std 9.3 Methodologies).

export const riskScaleTypeEnum = pgEnum("risk_scale_type", ["likelihood", "impact", "composite"]);

export const riskScales = pgTable("risk_scales", {
  id: pk(),
  name: text("name").notNull(),
  type: riskScaleTypeEnum("type").notNull(),
  description: text("description"),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const riskScaleLevels = pgTable("risk_scale_levels", {
  id: pk(),
  scaleId: uuid("scale_id")
    .notNull()
    .references(() => riskScales.id, { onDelete: "cascade" }),
  label: text("label").notNull(), // e.g. "High"
  value: integer("value").notNull(), // numeric weight used in composite scoring
  color: text("color").notNull().default("#6b7280"),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const ratingSchemeKindEnum = pgEnum("rating_scheme_kind", [
  "issue_severity",
  "engagement_opinion",
]);

export const ratingSchemes = pgTable("rating_schemes", {
  id: pk(),
  name: text("name").notNull(),
  kind: ratingSchemeKindEnum("kind").notNull(),
  description: text("description"),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const ratingSchemeLevels = pgTable("rating_scheme_levels", {
  id: pk(),
  schemeId: uuid("scheme_id")
    .notNull()
    .references(() => ratingSchemes.id, { onDelete: "cascade" }),
  label: text("label").notNull(), // e.g. "Critical", "Satisfactory"
  description: text("description"),
  color: text("color").notNull().default("#6b7280"),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const templateTypeEnum = pgEnum("template_type", [
  "work_program",
  "report",
  "scope_doc",
]);

export const templates = pgTable("templates", {
  id: pk(),
  name: text("name").notNull(),
  type: templateTypeEnum("type").notNull(),
  description: text("description"),
  content: jsonb("content").notNull(), // shape depends on type (steps list / block layout / doc skeleton)
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const aiProviderEnum = pgEnum("ai_provider", [
  "anthropic",
  "openai",
  "azure_openai",
  "ollama",
]);

// Single-row table (enforced in the actions layer): the BYO-key AI config.
export const aiSettings = pgTable("ai_settings", {
  id: pk(),
  provider: aiProviderEnum("provider").notNull(),
  encryptedApiKey: text("encrypted_api_key"), // AES-256-GCM, key from APP_ENCRYPTION_KEY env
  baseUrl: text("base_url"), // Azure endpoint / Ollama host
  model: text("model").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  ...timestamps,
});

// Single-row org settings.
export const appSettings = pgTable("app_settings", {
  id: pk(),
  orgName: text("org_name").notNull().default("Internal Audit"),
  logoAttachmentId: uuid("logo_attachment_id"),
  ...timestamps,
});
