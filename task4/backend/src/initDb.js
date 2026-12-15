require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { pool } = require("./db");

async function initDb() {
  const schemaPath = path.resolve(__dirname, "../../schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(sql);
  console.log("Task 4 database schema initialized successfully.");
}

initDb()
  .catch((err) => {
    console.error("Failed to initialize Task 4 schema:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
