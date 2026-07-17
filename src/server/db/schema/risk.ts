import {
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { riskScaleLevels, riskScales } from "./admin";
import { users } from "./auth";
import { entities } from "./universe";

// Risk assessment + continuous monitoring (IIA Std 9.1 & 9.4).

export const riskFactors = pgTable("risk_factors", {
  id: pk(),
  name: text("name").notNull(),
  description: text("description"),
  weight: numeric("weight", { precision: 5, scale: 2 }).notNull().default("1"),
  scaleId: uuid("scale_id")
    .notNull()
    .references(() => riskScales.id),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const assessmentStatusEnum = pgEnum("assessment_status", ["draft", "final"]);

export const riskAssessments = pgTable(
  "risk_assessments",
  {
    id: pk(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id),
    period: text("period").notNull(), // e.g. "2026-Q3" or "2026"
    status: assessmentStatusEnum("status").notNull().default("draft"),
    // Weighted composite, denormalized and FROZEN at finalization — history is
    // never recomputed when factors/scales change later.
    compositeScore: numeric("composite_score", { precision: 8, scale: 2 }),
    finalizedAt: timestamp("finalized_at", { withTimezone: true }),
    finalizedBy: text("finalized_by").references(() => users.id),
    ...timestamps,
    createdBy: createdBy(),
  },
  (t) => [
    unique("risk_assessments_entity_period_uq").on(t.entityId, t.period),
    index("risk_assessments_entity_idx").on(t.entityId),
  ],
);

export const riskAssessmentScores = pgTable(
  "risk_assessment_scores",
  {
    id: pk(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => riskAssessments.id, { onDelete: "cascade" }),
    factorId: uuid("factor_id")
      .notNull()
      .references(() => riskFactors.id),
    levelId: uuid("level_id")
      .notNull()
      .references(() => riskScaleLevels.id),
    // Numeric value copied from the level at scoring time (frozen history).
    value: integer("value").notNull(),
    rationale: text("rationale"),
    ...timestamps,
  },
  (t) => [unique("risk_assessment_scores_uq").on(t.assessmentId, t.factorId)],
);

// Key risk indicators per entity — continuous monitoring between cycles.
export const kris = pgTable("kris", {
  id: pk(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id),
  name: text("name").notNull(),
  description: text("description"),
  unit: text("unit"), // e.g. "%", "count", "$k"
  targetValue: numeric("target_value", { precision: 14, scale: 2 }),
  warnThreshold: numeric("warn_threshold", { precision: 14, scale: 2 }),
  alertThreshold: numeric("alert_threshold", { precision: 14, scale: 2 }),
  // Post-M1 hook: a saved workbench test can feed this KRI automatically.
  savedTestId: uuid("saved_test_id"),
  ...timestamps,
  createdBy: createdBy(),
  archivedAt: archivedAt(),
});

export const kriValueSourceEnum = pgEnum("kri_value_source", ["manual", "test"]);

export const kriValues = pgTable(
  "kri_values",
  {
    id: pk(),
    kriId: uuid("kri_id")
      .notNull()
      .references(() => kris.id, { onDelete: "cascade" }),
    value: numeric("value", { precision: 14, scale: 2 }).notNull(),
    asOfDate: date("as_of_date").notNull(),
    source: kriValueSourceEnum("source").notNull().default("manual"),
    note: text("note"),
    ...timestamps,
    createdBy: createdBy(),
  },
  (t) => [index("kri_values_kri_idx").on(t.kriId, t.asOfDate)],
);

export const refreshCycleStatusEnum = pgEnum("refresh_cycle_status", [
  "open",
  "completed",
]);

// Groups a period's assessments (quarterly refresh) and any resulting
// plan-change proposals — the "dynamic plan" loop of Std 9.4.
export const riskRefreshCycles = pgTable("risk_refresh_cycles", {
  id: pk(),
  period: text("period").notNull().unique(),
  status: refreshCycleStatusEnum("status").notNull().default("open"),
  notes: text("notes"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  ...timestamps,
  createdBy: createdBy(),
});
