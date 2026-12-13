require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool, query } = require("./db");

async function seedDb() {
  const passwordHash = await bcrypt.hash("acm12345", 10);

  const userRes = await query(
    `INSERT INTO users (name, email, roll_no, password_hash)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ["Bal Govind B", "bal@acm.local", "AM.SC.U4CSE25028", passwordHash]
  );
  const userId = userRes.rows[0].id;

  const existing = await query("SELECT COUNT(*)::int AS count FROM events");
  if (existing.rows[0].count === 0) {
    await query(
      `INSERT INTO events (title, sig, description, venue, event_date, capacity, created_by)
       VALUES
         ($1, $2, $3, $4, $5, $6, $7),
         ($8, $9, $10, $11, $12, $13, $14),
         ($15, $16, $17, $18, $19, $20, $21)`,
      [
        "Express & PostgreSQL CRUD Workshop",
        "SIG DEV",
        "Hands-on workshop building RESTful APIs with parameterized SQL queries and clean HTTP status handling.",
        "Amrita Lab A-204",
        "2026-12-20T10:30:00.000Z",
        45,
        userId,
        "Intro to Web Security & OWASP",
        "SIG Cyber",
        "Practical walkthrough of SQL injection, XSS defense, and JWT authentication pitfalls.",
        "Cyber Seminar Hall",
        "2026-12-22T14:00:00.000Z",
        60,
        userId,
        "Applied ML Model Evaluation Sprint",
        "SIG AI",
        "Learn train/validation splits, precision-recall tradeoffs, and baseline benchmarking in Python.",
        "AI Studio B-101",
        "2026-12-26T09:30:00.000Z",
        35,
        userId,
      ]
    );
    console.log("Seeded 3 sample ACM events.");
  } else {
    console.log("Events table already contains data; skipped event seeding.");
  }
}

seedDb()
  .catch((err) => {
    console.error("Failed to seed database:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
