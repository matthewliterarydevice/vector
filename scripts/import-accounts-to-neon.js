require("dotenv").config({ path: require("path").join(__dirname, "..", ".env.local") });
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const ACCOUNT_TABLE = "vector_account_state";
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--source") {
  throw new Error("Usage: npm run import:accounts -- --source /path/to/accounts.json");
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const sourcePath = path.resolve(args[1]);
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
if (!source || typeof source.users !== "object" || Array.isArray(source.users)) {
  throw new Error("The source file must contain an accounts object with a users map.");
}
if (!Object.keys(source.users).length) throw new Error("The source contains no accounts to import.");

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

async function importAccounts() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${ACCOUNT_TABLE} (
        id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
        data JSONB NOT NULL
      )
    `);
    await client.query(
      `INSERT INTO ${ACCOUNT_TABLE} (id, data) VALUES (TRUE, $1::jsonb) ON CONFLICT (id) DO NOTHING`,
      [JSON.stringify({ users: {} })],
    );
    const result = await client.query(`SELECT data FROM ${ACCOUNT_TABLE} WHERE id = TRUE FOR UPDATE`);
    const existingUsers = result.rows[0]?.data?.users;
    if (!existingUsers || Object.keys(existingUsers).length) {
      throw new Error("Neon already contains accounts; refusing to overwrite them.");
    }
    await client.query(`UPDATE ${ACCOUNT_TABLE} SET data = $1 WHERE id = TRUE`, [JSON.stringify(source)]);
    await client.query("COMMIT");
    console.log(`Imported ${Object.keys(source.users).length} profiles. Players must prove profile ownership with their original Vector password.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

importAccounts()
  .catch(error => {
    console.error("Account import failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
