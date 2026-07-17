import {
  date,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { ratingSchemeLevels } from "./admin";
import { users } from "./auth";
import { engagements } from "./engagements";
import { entities } from "./universe";

// Issues & exceptions (IIA Std 14.2–14.5; risk acceptance → Std 11.5;
// remediation verification → Std 15.2).

export const issueStatusEnum = pgEnum("issue_status", [
  "draft",
  "issued",
  "in_remediation",
  "evidence_submitted",
  "closed_verified",
  "risk_accepted",
  "reopened",
]);

export const issues = pgTable(
  "issues",
  {
    id: pk(),
    engagementId: uuid("engagement_id").references(() => engagements.id), // null = ad-hoc
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id),
    title: text("title").notNull(),
    // Structured finding per IIA Std 14.2/14.3.
    condition: text("condition"),
    criteria: text("criteria"),
    cause: text("cause"),
    effect: text("effect"),
    rootCauseCategory: text("root_cause_category"),
    severityLevelId: uuid("severity_level_id").references(() => ratingSchemeLevels.id),
    recommendation: text("recommendation"),
    managementResponse: text("management_response"),
    // The auditee portal user accountable for remediation.
    ownerUserId: text("owner_user_id").references(() => users.id),
    dueDate: date("due_date"),
    // NOTE: "overdue" is DERIVED (due_date < now AND status not closed) — never stored.
    status: issueStatusEnum("status").notNull().default("draft"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    ...timestamps,
    createdBy: createdBy(),
    archivedAt: archivedAt(),
  },
  (t) => [
    index("issues_engagement_idx").on(t.engagementId),
    index("issues_owner_idx").on(t.ownerUserId),
    index("issues_status_idx").on(t.status),
  ],
);

export const issueStatusHistory = pgTable(
  "issue_status_history",
  {
    id: pk(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    fromStatus: issueStatusEnum("from_status"),
    toStatus: issueStatusEnum("to_status").notNull(),
    actorId: text("actor_id")
      .notNull()
      .references(() => users.id),
    note: text("note"),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("issue_status_history_issue_idx").on(t.issueId)],
);

// The portal interaction surface: both auditees and auditors post updates;
// evidence files attach via attachment_links(subject_type: "remediation_update").
export const remediationUpdates = pgTable(
  "remediation_updates",
  {
    id: pk(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    narrative: text("narrative").notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("remediation_updates_issue_idx").on(t.issueId)],
);

export const dueDateChangeStatusEnum = pgEnum("due_date_change_status", [
  "requested",
  "approved",
  "rejected",
]);

export const issueDueDateChanges = pgTable(
  "issue_due_date_changes",
  {
    id: pk(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    previousDueDate: date("previous_due_date"),
    requestedDueDate: date("requested_due_date").notNull(),
    reason: text("reason").notNull(),
    status: dueDateChangeStatusEnum("status").notNull().default("requested"),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => users.id),
    decidedBy: text("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("issue_due_date_changes_issue_idx").on(t.issueId)],
);
