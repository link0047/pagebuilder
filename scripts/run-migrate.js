import { Pool } from "@neondatabase/serverless";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve, basename } from "node:path";

const { DATABASE_URL } = process.env;

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

// Optional: run a single file, e.g. `tsx scripts/migrate.ts 001_init.sql`
const only = process.argv[2];
const migrationsDir = resolve(import.meta.dirname, "..", "migrations");

async function attempt() {
  try {
    const value = await promise;
    return [null, value];
  } catch (error) {
    return [error instanceof Error ? error : new Error(String(error)), null];
  }
}

async function runMigrations() {
  const files = only
    ? [basename(only)]
    : (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();

  if (files.length === 0) {
    console.log("No migration files found.");
    return;
  }

  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    for (const file of files) {
      console.log(`Running migration: ${file}`);
      const sql = await readFile(join(migrationsDir, file), "utf-8");

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
    console.log("All migrations executed successfully!");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error("Error executing migrations:", error);
  process.exit(1);
});
