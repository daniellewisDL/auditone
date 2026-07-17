import { bigint, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";
import { users } from "./auth";

export const attachments = pgTable("attachments", {
  id: pk(),
  storageKey: text("storage_key").notNull().unique(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  sha256: text("sha256").notNull(),
  uploadedBy: text("uploaded_by").references(() => users.id),
  ...timestamps,
  archivedAt: archivedAt(),
});

// Polymorphic link: any domain row can hold attachments.
export const attachmentLinks = pgTable(
  "attachment_links",
  {
    id: pk(),
    attachmentId: uuid("attachment_id")
      .notNull()
      .references(() => attachments.id, { onDelete: "cascade" }),
    subjectType: text("subject_type").notNull(), // e.g. "workpaper", "issue", "remediation_update", "entity"
    subjectId: uuid("subject_id").notNull(),
    ...timestamps,
  },
  (t) => [index("attachment_links_subject_idx").on(t.subjectType, t.subjectId)],
);

export const comments = pgTable(
  "comments",
  {
    id: pk(),
    subjectType: text("subject_type").notNull(),
    subjectId: uuid("subject_id").notNull(),
    body: text("body").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [index("comments_subject_idx").on(t.subjectType, t.subjectId)],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: pk(),
    subjectType: text("subject_type").notNull(),
    subjectId: uuid("subject_id").notNull(),
    action: text("action").notNull(), // e.g. "created", "status_changed", "signed_off"
    detail: jsonb("detail"),
    actorId: text("actor_id").references(() => users.id),
    createdAt: timestamps.createdAt,
    createdBy: createdBy(),
  },
  (t) => [index("activity_log_subject_idx").on(t.subjectType, t.subjectId)],
);
