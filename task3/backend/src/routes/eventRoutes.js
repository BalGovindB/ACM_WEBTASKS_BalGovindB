const express = require("express");
const { query } = require("../db");
const { requireAuth } = require("../middleware/auth");
const { parsePositiveId, validateEventInput } = require("../utils/validators");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const sig = typeof req.query.sig === "string" ? req.query.sig.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const conditions = [];
    const params = [];

    if (sig && sig !== "All") {
      params.push(sig);
      conditions.push(`e.sig = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(e.title ILIKE $${params.length} OR e.venue ILIKE $${params.length} OR e.description ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await query(
      `SELECT
         e.id, e.title, e.sig, e.description, e.venue, e.event_date,
         e.capacity, e.created_by, e.created_at,
         u.name AS creator_name,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS confirmed_count
       FROM events e
       JOIN users u ON u.id = e.created_by
       LEFT JOIN registrations r ON r.event_id = e.id
       ${whereClause}
       GROUP BY e.id, u.name
       ORDER BY e.event_date ASC, e.id DESC`,
      params
    );

    return res.status(200).json({ events: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const eventId = parsePositiveId(req.params.id);
    if (!eventId) {
      return res.status(400).json({ error: "Invalid event ID." });
    }

    const eventResult = await query(
      `SELECT e.*, u.name AS creator_name
       FROM events e
       JOIN users u ON u.id = e.created_by
       WHERE e.id = $1`,
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({ error: "Event not found." });
    }

    const regResult = await query(
      `SELECT r.id, r.user_id, r.status, r.notes, r.created_at,
              u.name AS user_name, u.roll_no
       FROM registrations r
       JOIN users u ON u.id = r.user_id
       WHERE r.event_id = $1
       ORDER BY r.created_at ASC`,
      [eventId]
    );

    return res.status(200).json({
      event: eventResult.rows[0],
      registrations: regResult.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const { data, error } = validateEventInput(req.body);
    if (error) return res.status(400).json({ error });

    const result = await query(
      `INSERT INTO events (title, sig, description, venue, event_date, capacity, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.title,
        data.sig,
        data.description,
        data.venue,
        data.eventDate,
        data.capacity,
        req.user.id,
      ]
    );

    return res.status(201).json({ event: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put("/:id", requireAuth, async (req, res, next) => {
  try {
    const eventId = parsePositiveId(req.params.id);
    if (!eventId) {
      return res.status(400).json({ error: "Invalid event ID." });
    }

    const existing = await query("SELECT id, created_by FROM events WHERE id = $1", [eventId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Event not found." });
    }

    if (existing.rows[0].created_by !== req.user.id) {
      return res.status(403).json({ error: "You can only edit events that you created." });
    }

    const { data, error } = validateEventInput(req.body);
    if (error) return res.status(400).json({ error });

    const confirmedRes = await query(
      "SELECT COUNT(*)::int AS count FROM registrations WHERE event_id = $1 AND status = 'confirmed'",
      [eventId]
    );
    const confirmedCount = confirmedRes.rows[0].count;
    if (data.capacity < confirmedCount) {
      return res.status(400).json({
        error: `Capacity cannot be less than currently confirmed attendees (${confirmedCount}).`,
      });
    }

    const updated = await query(
      `UPDATE events
       SET title = $1, sig = $2, description = $3, venue = $4, event_date = $5, capacity = $6
       WHERE id = $7
       RETURNING *`,
      [
        data.title,
        data.sig,
        data.description,
        data.venue,
        data.eventDate,
        data.capacity,
        eventId,
      ]
    );

    return res.status(200).json({ event: updated.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const eventId = parsePositiveId(req.params.id);
    if (!eventId) {
      return res.status(400).json({ error: "Invalid event ID." });
    }

    const existing = await query("SELECT id, created_by FROM events WHERE id = $1", [eventId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Event not found." });
    }

    if (existing.rows[0].created_by !== req.user.id) {
      return res.status(403).json({ error: "You can only delete events that you created." });
    }

    await query("DELETE FROM events WHERE id = $1", [eventId]);
    return res.status(200).json({ message: "Event deleted successfully.", id: eventId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
