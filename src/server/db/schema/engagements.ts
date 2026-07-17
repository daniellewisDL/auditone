import {
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { ratingSchemeLevels, templates } from "./admin";
import { users } from "./auth";
import { planItems } from "./planning";
import { entities } from "./universe";

// Engagement planning & execution (IIA Principles 13 & 14; supervision → Std 12.3).

export const engagementPhaseEnum = pgEnum("engagement_phase", [
  "planning",
  "fieldwork",
  "reporting",
  "wrapup",
]);

export const engagements = pgTable(
  "engagements",
  {
    id: pk(),
    planItemId: uuid("plan_item_id").references(() => planItems.id),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id),
    title: text("title").notNull(),
    phase: engagementPhaseEnum("phase").notNull().default("planning"),
    startDate: date("start_date"),
    endDate: date("end_date"),
    leadId: text("lead_id").references(() => users.id),
    // Overall opinion from the engagement_opinion rating scheme.
    opinionLevelId: uuid("opinion_level_id").references(() => ratingSchemeLevels.id),
    objective: text("objective"),
    ...timestamps,
    createdBy: createdBy(),
    archivedAt: archivedAt(),
  },
  (t) => [index("engagements_entity_idx").on(t.entityId)],
);

export const engagementTeamRoleEnum = pgEnum("engagement_team_role", ["lead", "member"]);

export const engagementTeam = pgTable(
  "engagement_team",
  {
    id: pk(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    role: engagementTeamRoleEnum("role").notNull().default("member"),
    ...timestamps,
  },
  (t) => [unique("engagement_team_uq").on(t.engagementId, t.userId)],
);

export const docStatusEnum = pgEnum("doc_status", ["draft", "final"]);

// Objectives & scope (IIA Std 13.3).
export const scopeDocs = pgTable("scope_docs", {
  id: pk(),
  engagementId: uuid("engagement_id")
    .notNull()
    .references(() => engagements.id, { onDelete: "cascade" }),
  content: jsonb("content").notNull(), // Tiptap doc JSON
  status: docStatusEnum("status").notNull().default("draft"),
  ...timestamps,
  createdBy: createdBy(),
});

// Risk & control matrix (IIA Std 13.2 engagement risk assessment + 13.4 criteria).
export const rcmRows = pgTable(
  "rcm_rows",
  {
    id: pk(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    riskDescription: text("risk_description").notNull(),
    controlDescription: text("control_description"),
    controlType: text("control_type"), // preventive | detective | ...
    controlFrequency: text("control_frequency"),
    assertion: text("assertion"),
    testApproach: text("test_approach"),
    workProgramStepId: uuid("work_program_step_id"),
    ...timestamps,
  },
  (t) => [index("rcm_rows_engagement_idx").on(t.engagementId)],
);

// Work program (IIA Std 13.6), instantiated from a template.
export const workPrograms = pgTable("work_programs", {
  id: pk(),
  engagementId: uuid("engagement_id")
    .notNull()
    .references(() => engagements.id, { onDelete: "cascade" }),
  templateId: uuid("template_id").references(() => templates.id),
  name: text("name").notNull(),
  ...timestamps,
  createdBy: createdBy(),
});

export const stepStatusEnum = pgEnum("step_status", [
  "not_started",
  "in_progress",
  "complete",
  "not_applicable",
]);

export const workProgramSteps = pgTable(
  "work_program_steps",
  {
    id: pk(),
    workProgramId: uuid("work_program_id")
      .notNull()
      .references(() => workPrograms.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    description: text("description").notNull(),
    assignedTo: text("assigned_to").references(() => users.id),
    status: stepStatusEnum("status").notNull().default("not_started"),
    conclusion: text("conclusion"),
    ...timestamps,
  },
  (t) => [index("work_program_steps_wp_idx").on(t.workProgramId)],
);

export const workpaperStatusEnum = pgEnum("workpaper_status", [
  "draft",
  "in_review",
  "approved",
]);

// Engagement documentation (IIA Std 14.6). Sign-off is two user+timestamp
// pairs (preparer/reviewer) — deliberately not a generic workflow engine.
export const workpapers = pgTable(
  "workpapers",
  {
    id: pk(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    stepId: uuid("step_id").references(() => workProgramSteps.id),
    refNo: text("ref_no").notNull(), // e.g. "A-1"
    title: text("title").notNull(),
    content: jsonb("content"), // Tiptap doc JSON
    status: workpaperStatusEnum("status").notNull().default("draft"),
    preparerId: text("preparer_id").references(() => users.id),
    preparedAt: timestamp("prepared_at", { withTimezone: true }),
    reviewerId: text("reviewer_id").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
    createdBy: createdBy(),
    archivedAt: archivedAt(),
  },
  (t) => [
    unique("workpapers_ref_uq").on(t.engagementId, t.refNo),
    index("workpapers_engagement_idx").on(t.engagementId),
  ],
);

export const reviewNoteStatusEnum = pgEnum("review_note_status", ["open", "cleared"]);

// Review & supervision trail (IIA Std 12.3).
export const reviewNotes = pgTable(
  "review_notes",
  {
    id: pk(),
    workpaperId: uuid("workpaper_id")
      .notNull()
      .references(() => workpapers.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    text: text("text").notNull(),
    status: reviewNoteStatusEnum("status").notNull().default("open"),
    clearedBy: text("cleared_by").references(() => users.id),
    clearedAt: timestamp("cleared_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("review_notes_workpaper_idx").on(t.workpaperId)],
);
