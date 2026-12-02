"use strict";

const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const NO_ACCOUNT_WRITE = Symbol("no account write");

function createAccountStorage({
  dataDir,
  legacyDataFile,
  databaseUrl,
  accountTable = "vector_account_state",
}) {
  if (!databaseUrl && (!fs.existsSync(dataDir) || !fs.statSync(dataDir).isDirectory())) {
    throw new Error(`Account data directory does not exist: ${dataDir}`);
  }
  const dataFile = path.join(dataDir, "accounts.json");
  if (!databaseUrl && dataFile !== legacyDataFile && !fs.existsSync(dataFile) && fs.existsSync(legacyDataFile)) {
    throw new Error(`Copy existing account data from ${legacyDataFile} to ${dataFile} before setting DATA_DIR.`);
  }

  const pool = databaseUrl
    ? new Pool({ connectionString: databaseUrl, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 })
    : null;

  if (pool) {
    pool.on("error", error => console.error("Neon account storage connection error:", error));
  }

  function readLocalAccounts() {
    if (!fs.existsSync(dataFile)) return { users: {} };
    try {
      return JSON.parse(fs.readFileSync(dataFile, "utf8"));
    } catch (error) {
      throw new Error(`Failed to read account data from ${dataFile}.`, { cause: error });
    }
  }

  function writeLocalAccounts(db) {
    const tmp = `${dataFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, dataFile);
  }

  async function readAccounts() {
    if (!pool) return readLocalAccounts();
    const result = await pool.query(`SELECT data FROM ${accountTable} WHERE id = TRUE`);
    if (!result.rows.length) throw new Error("Neon account storage has not been initialized.");
    return result.rows[0].data;
  }

  async function updateAccounts(update) {
    if (!pool) {
      const db = readLocalAccounts();
      const result = update(db);
      if (result !== NO_ACCOUNT_WRITE) writeLocalAccounts(db);
      return result === NO_ACCOUNT_WRITE ? null : result;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(`SELECT data FROM ${accountTable} WHERE id = TRUE FOR UPDATE`);
      if (!result.rows.length) throw new Error("Neon account storage has not been initialized.");
      const db = result.rows[0].data;
      const value = update(db);
      if (value === NO_ACCOUNT_WRITE) {
        await client.query("ROLLBACK");
        return null;
      }
      await client.query(`UPDATE ${accountTable} SET data = $1 WHERE id = TRUE`, [JSON.stringify(db)]);
      await client.query("COMMIT");
      return value;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError([error, rollbackError], "Account update failed and its transaction could not be rolled back.");
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async function initializeStorage() {
    if (!pool) {
      readLocalAccounts();
      return;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${accountTable} (
        id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
        data JSONB NOT NULL
      )
    `);
    await pool.query(
      `INSERT INTO ${accountTable} (id, data) VALUES (TRUE, $1::jsonb) ON CONFLICT (id) DO NOTHING`,
      [JSON.stringify({ users: {} })],
    );
  }

  return {
    NO_ACCOUNT_WRITE,
    readLocalAccounts,
    writeLocalAccounts,
    readAccounts,
    updateAccounts,
    initializeStorage,
  };
}

module.exports = { createAccountStorage, NO_ACCOUNT_WRITE };
