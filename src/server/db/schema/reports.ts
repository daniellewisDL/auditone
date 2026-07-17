import {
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
import { createdBy, pk, timestamps } from "./_helpers";
import { users } from "./auth";
import { engagements } from "./engagements";

// Report writing & issuance (IIA Std 15.1, 11.3; versioning/reissue → Std 11.4).

export const reportStatusEnum = pgEnum("report_status", [
  "draft",
  "in_review",
  "approved",
  "issued",
]);

export const reports = pgTable("reports", {
  id: pk(),
  engagementId: uuid("engagement_id")
    .notNull()
    .references(() => engagements.id),
  title: text("title").notNull(),
  status: reportStatusEnum("status").notNull().default("draft"),
  currentVersionNo: integer("current_version_no").notNull().default(0),
  issuedAt: timestamp("issued_at", { withTimezone: true }),
  ...timestamps,
  createdBy: createdBy(),
});

export const reportBlockTypeEnum = pgEnum("report_block_type", [
  "heading",
  "rich_text",
  "exec_summary_ai",
  "scope_auto",
  "findings_table_auto",
  "rating_summary_auto",
  "finding_detail",
]);

export const reportBlocks = pgTable(
  "report_blocks",
  {
    id: pk(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull().default(0),
    type: reportBlockTypeEnum("type").notNull(),
    config: jsonb("config"), // e.g. which issue ids a findings table includes
    // Text blocks: Tiptap doc JSON. Auto blocks: a FROZEN snapshot of the data
    // pulled at last refresh — issued reports never mutate when sources change.
    content: jsonb("content"),
    ...timestamps,
  },
  (t) => [index("report_blocks_report_idx").on(t.reportId)],
);

export const reportVersions = pgTable(
  "report_versions",
  {
    id: pk(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    versionNo: integer("version_no").notNull(),
    // Full block-set snapshot at sign-off transition / issuance.
    blocksSnapshot: jsonb("blocks_snapshot").notNull(),
    note: text("note"),
    createdAt: timestamps.createdAt,
    createdBy: createdBy(),
  },
  (t) => [unique("report_versions_uq").on(t.reportId, t.versionNo)],
);

export const signoffRoleEnum = pgEnum("signoff_role", ["preparer", "reviewer", "approver"]);

export const reportSignoffs = pgTable(
  "report_signoffs",
  {
    id: pk(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    versionNo: integer("version_no").notNull(),
    role: signoffRoleEnum("role").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("report_signoffs_report_idx").on(t.reportId)],
);

// Who can see an issued report — feeds the auditee portal "my reports" view.
export const reportDistribution = pgTable(
  "report_distribution",
  {
    id: pk(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    recipientUserId: text("recipient_user_id")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [unique("report_distribution_uq").on(t.reportId, t.recipientUserId)],
);
