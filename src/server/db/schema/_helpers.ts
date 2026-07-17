import { text, timestamp, uuid } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

/** Time-ordered UUID primary key (UUIDv7) generated app-side. */
export const pk = () =>
  uuid("id")
    .primaryKey()
    .$defaultFn(() => uuidv7());

export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date()),
};

/** Who created the row. References users.id (Better Auth text id). */
export const createdBy = () => text("created_by");

/** Soft-delete marker used only where an audit trail matters. */
export const archivedAt = () => timestamp("archived_at", { withTimezone: true });
