import { foreignKey, index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { archivedAt, createdBy, pk, timestamps } from "./_helpers";

// The audit universe (IIA Std 9.1 — understanding governance, risk
// management, and control processes).

export const entityTypeEnum = pgEnum("entity_type", ["division", "process", "entity"]);
export const entityStatusEnum = pgEnum("entity_status", ["active", "inactive"]);

export const entities = pgTable(
  "entities",
  {
    id: pk(),
    parentId: uuid("parent_id"),
    type: entityTypeEnum("type").notNull().default("entity"),
    name: text("name").notNull(),
    description: text("description"),
    // Business-owner contact (not a system user; auditee users link at issue level)
    ownerName: text("owner_name"),
    ownerEmail: text("owner_email"),
    businessContext: text("business_context"), // systems, volumes, regulatory notes
    status: entityStatusEnum("status").notNull().default("active"),
    ...timestamps,
    createdBy: createdBy(),
    archivedAt: archivedAt(),
  },
  (t) => [
    foreignKey({ columns: [t.parentId], foreignColumns: [t.id] }),
    index("entities_parent_idx").on(t.parentId),
  ],
);
