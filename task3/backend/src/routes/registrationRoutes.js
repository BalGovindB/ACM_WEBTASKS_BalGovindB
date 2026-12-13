const express = require("express");
const { query } = require("../db");
const { requireAuth } = require("../middleware/auth");
const { parsePositiveId, validateRsvpUpdate } = require("../utils/validators");

const router = express.Router();

router.get("/my", requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT r.id, r.event_id, r.status, r.notes, r.created_at,
              e.title AS event_title, e.sig, e.venue, e.event_date, e.capacity
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.user_id = $1
       ORDER BY e.event_date ASC`,
      [req.user.id]
    );
    return res.status(200).json({ registrations: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const eventId = parsePositiveId(req.body?.eventId);
    if (!eventId) {
      return res.status(400).json({ error: "A valid eventId is required." });
    }

    const notes = typeof req.body?.notes === "string" ? req.body.notes.trim() : "";
    if (notes.length > 250) {
      return res.status(400).json({ error: "Notes must be 250 characters or fewer." });
    }

    const eventResult = await query("SELECT id, capacity FROM events WHERE id = $1", [eventId]);
    if (eventResult.rows.length === 0) {
      return res.status(404).json({ error: "Event not found." });
    }

    const duplicate = await query(
      "SELECT id FROM registrations WHERE user_id = $1 AND event_id = $2",
      [req.user.id, eventId]
    );
    if (duplicate.rows.length > 0) {
      return res.status(400).json({ error: "You have already registered for this event." });
    }

    const countResult = await query(
      "SELECT COUNT(*)::int AS count FROM registrations WHERE event_id = $1 AND status = 'confirmed'",
      [eventId]
    );
    const confirmedCount = countResult.rows[0].count;
    const status = confirmedCount >= eventResult.rows[0].capacity ? "waitlisted" : "confirmed";

    const insertResult = await query(
      `INSERT INTO registrations (user_id, event_id, status, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, eventId, status, notes]
    );

    return res.status(201).json({ registration: insertResult.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put("/:id", requireAuth, async (req, res, next) => {
  try {
    const regId = parsePositiveId(req.params.id);
    if (!regId) {
      return res.status(400).json({ error: "Invalid registration ID." });
    }

    const existing = await query("SELECT * FROM registrations WHERE id = $1", [regId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Registration not found." });
    }

    if (existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only modify your own registration." });
    }

    const { data, error } = validateRsvpUpdate(req.body);
    if (error) return res.status(400).json({ error });

    if (data.status === "confirmed" && existing.rows[0].status !== "confirmed") {
      const ev = await query("SELECT capacity FROM events WHERE id = $1", [existing.rows[0].event_id]);
      const countRes = await query(
        "SELECT COUNT(*)::int AS count FROM registrations WHERE event_id = $1 AND status = 'confirmed'",
        [existing.rows[0].event_id]
      );
      if (countRes.rows[0].count >= ev.rows[0].capacity) {
        return res.status(400).json({ error: "Event is already at full capacity." });
      }
    }

    const updated = await query(
      `UPDATE registrations
       SET status = $1, notes = $2
       WHERE id = $3
       RETURNING *`,
      [data.status, data.notes, regId]
    );

    return res.status(200).json({ registration: updated.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const regId = parsePositiveId(req.params.id);
    if (!regId) {
      return res.status(400).json({ error: "Invalid registration ID." });
    }

    const existing = await query("SELECT id, user_id FROM registrations WHERE id = $1", [regId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Registration not found." });
    }

    if (existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only cancel your own registration." });
    }

    await query("DELETE FROM registrations WHERE id = $1", [regId]);
    return res.status(200).json({ message: "Registration cancelled.", id: regId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
