/**
 * DEV ONLY: drop everything and re-apply migrations.
 *   pnpm db:reset   (then /setup and optionally pnpm db:seed)
 */
import "dotenv/config";
import { execSync } from "node:child_process";
import postgres from "postgres";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to reset a production database");
  }

  const sql = postgres(url, { max: 1 });
  console.log("Dropping schemas public and drizzle…");
  await sql.unsafe(
    "DROP SCHEMA public CASCADE; CREATE SCHEMA public; DROP SCHEMA IF EXISTS drizzle CASCADE;",
  );
  await sql.end();

  console.log("Re-applying migrations…");
  execSync("pnpm drizzle-kit migrate", { stdio: "inherit" });
  console.log("Reset complete. Visit /setup to create the admin account.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
