const { Pool } = require("pg");

function shouldUseSsl(connectionString) {
  if (process.env.DB_SSL === "true") return true;
  if (process.env.DB_SSL === "false") return false;
  return !connectionString.includes("localhost") && !connectionString.includes("127.0.0.1");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing. Set it in your .env file.");
}

const pool = new Pool({
  connectionString,
  ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
});

function query(text, params = []) {
  return pool.query(text, params);
}

module.exports = { pool, query };
