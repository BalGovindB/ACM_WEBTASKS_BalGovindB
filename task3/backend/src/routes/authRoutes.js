const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { query } = require("../db");
const { requireAuth } = require("../middleware/auth");
const { validateRegisterInput, validateLoginInput } = require("../utils/validators");

const router = express.Router();

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables.");
  }
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, rollNo: user.roll_no },
    secret,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res, next) => {
  try {
    const { data, error } = validateRegisterInput(req.body);
    if (error) return res.status(400).json({ error });

    const existing = await query("SELECT id FROM users WHERE email = $1", [data.email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const result = await query(
      `INSERT INTO users (name, email, roll_no, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, roll_no, created_at`,
      [data.name, data.email, data.rollNo, passwordHash]
    );

    const user = result.rows[0];
    const token = createToken(user);
    return res.status(201).json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { data, error } = validateLoginInput(req.body);
    if (error) return res.status(400).json({ error });

    const result = await query(
      "SELECT id, name, email, roll_no, password_hash FROM users WHERE email = $1",
      [data.email]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const userRow = result.rows[0];
    const passwordMatches = await bcrypt.compare(data.password, userRow.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      roll_no: userRow.roll_no,
    };
    const token = createToken(user);
    return res.status(200).json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      "SELECT id, name, email, roll_no, created_at FROM users WHERE id = $1",
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User account not found." });
    }
    return res.status(200).json({ user: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
