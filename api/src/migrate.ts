import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";

/**
 * Runs schema.sql. It is written entirely with IF NOT EXISTS, so this is safe to
 * run on every deploy — which is how Railway is configured to call it.
 */
const here = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(join(here, "schema.sql"), "utf8");

try {
  await pool.query(sql);
  console.log("migration ok");
} catch (err) {
  console.error("migration failed:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
