import {
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { users } from "./auth";
import { riskAssessments } from "./risk";
import { entities } from "./universe";

// Dynamic audit planning (IIA Std 9.4; capacity → Std 10.2).

export const planStatusEnum = pgEnum("plan_status", ["draft", "approved", "superseded"]);

export const auditPlans = pgTable("audit_plans", {
  id: pk(),
  year: integer("year").notNull().unique(),
  title: text("title").notNull(),
  status: planStatusEnum("status").notNull().default("draft"),
  ...timestamps,
  createdBy: createdBy(),
});

export const planItemStatusEnum = pgEnum("plan_item_status", [
  "proposed",
  "approved",
  "in_progress",
  "complete",
  "deferred",
  "cancelled",
]);

export const planItemTypeEnum = pgEnum("plan_item_type", [
  "assurance",
  "advisory",
  "follow_up",
  "other",
]);

// Mutable working state; approved history lives in plan_versions below.
export const planItems = pgTable(
  "plan_items",
  {
    id: pk(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => auditPlans.id, { onDelete: "cascade" }),
    entityId: uuid("entity_id").references(() => entities.id),
    title: text("title").notNull(),
    type: planItemTypeEnum("type").notNull().default("assurance"),
    quarter: integer("quarter"), // 1-4, null = unscheduled
    estimatedHours: integer("estimated_hours").notNull().default(0),
    // The risk assessment that drove inclusion — the "risk-based" audit trail.
    driverAssessmentId: uuid("driver_assessment_id").references(() => riskAssessments.id),
    rationale: text("rationale"),
    status: planItemStatusEnum("status").notNull().default("proposed"),
    engagementId: uuid("engagement_id"), // set once an engagement is spawned
    ...timestamps,
    createdBy: createdBy(),
    archivedAt: archivedAt(),
  },
  (t) => [index("plan_items_plan_idx").on(t.planId)],
);

// Snapshot-on-approval versioning: every approval/amendment row-copies the
// current items. Diffs between versions are computed at read time.
export const planVersions = pgTable(
  "plan_versions",
  {
    id: pk(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => auditPlans.id, { onDelete: "cascade" }),
    versionNo: integer("version_no").notNull(),
    reason: text("reason").notNull(), // "Initial approval", "Q2 amendment: emerging risk X"
    approvedBy: text("approved_by")
      .notNull()
      .references(() => users.id),
    approvedAt: timestamp("approved_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamps.createdAt,
  },
  (t) => [unique("plan_versions_uq").on(t.planId, t.versionNo)],
);

export const planVersionItems = pgTable(
  "plan_version_items",
  {
    id: pk(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => planVersions.id, { onDelete: "cascade" }),
    planItemId: uuid("plan_item_id").notNull(), // original item id, for diffing
    snapshot: jsonb("snapshot").notNull(), // full item state at approval time
    createdAt: timestamps.createdAt,
  },
  (t) => [index("plan_version_items_version_idx").on(t.versionId)],
);

export const planAllocations = pgTable(
  "plan_allocations",
  {
    id: pk(),
    planItemId: uuid("plan_item_id")
      .notNull()
      .references(() => planItems.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    hours: numeric("hours", { precision: 7, scale: 1 }).notNull(),
    ...timestamps,
  },
  (t) => [unique("plan_allocations_uq").on(t.planItemId, t.userId)],
);
