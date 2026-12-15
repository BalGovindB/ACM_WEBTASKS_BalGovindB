# Task 3 Notes — Full-Stack Event & Workshop RSVP Manager

## Architecture Decisions
- **Raw `pg` Parameterized Queries vs Heavy ORM:** Chose `pg` with explicit `$1, $2` placeholders so every `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN`, and `COUNT` query is directly visible and easy to explain during technical review without ORM magic.
- **3-Table Normalized Schema:** `users`, `events`, and `registrations` form a clean many-to-many relationship (`users` <-> `events` via `registrations`). Using `UNIQUE(user_id, event_id)` enforces one registration per user per event at the database layer, not just in JavaScript.
- **Ownership Authorization (`403 Forbidden`):** Even though any logged-in student can create events or RSVP, only the creator (`created_by === req.user.id`) can `PUT`/`DELETE` an event, and only the registrant (`user_id === req.user.id`) can `PUT`/`DELETE` their RSVP.
- **Separate `app.js` and `server.js`:** Allows importing `app` cleanly in test scripts without binding a network port automatically.
- **XSS-Safe DOM Rendering & Accessible Modals:** Frontend builds cards with `document.createElement()` and `.textContent` instead of raw template string `innerHTML`, preventing stored XSS if an event title/description contains `<script>` tags. Dialogs use `closedby="any"` (with backdrop fallback), `overscroll-behavior: contain`, and `close` event cleanup so pressing `Esc` never leaves confirmation promises unresolved.
- **Capacity Protection on Edits:** `PUT /api/events/:id` checks existing `confirmed` registrations so an organizer cannot shrink event capacity below the number of already-confirmed attendees (`400`).

## Problems Anticipated & How They Are Solved
1. **CORS Blocking Between Vercel & Render:**
   - *Cause:* Browsers enforce Same-Origin Policy and reject cross-domain API requests unless `Access-Control-Allow-Origin` matches the exact origin (including scheme, without a trailing `/`).
   - *Fix:* `app.js` parses comma-separated origins from `CORS_ORIGIN` and strips trailing slashes automatically.
2. **SSL Errors Connecting Locally vs Cloud Neon/Render Postgres:**
   - *Cause:* Cloud PostgreSQL requires TLS/SSL, while default local PostgreSQL does not.
   - *Fix:* `src/db.js` enables `ssl: { rejectUnauthorized: false }` automatically for non-localhost connection strings (and allows explicit `DB_SSL=true/false`).
3. **Race/Capacity Overbooking on `PUT` Status Updates:**
   - *Cause:* Updating an RSVP from `waitlisted`/`cancelled` to `confirmed` could exceed event capacity if unchecked.
   - *Fix:* `PUT /api/registrations/:id` re-counts currently `confirmed` rows before allowing a transition into `confirmed`.

## Interview Q&A Cheat Sheet

1. **Q: How do you prevent SQL injection in this project?**
   - **A:** Every query passes values separately in the parameter array (`query("SELECT ... WHERE id = $1", [eventId])`) instead of string concatenation. PostgreSQL parses the SQL structure before binding parameters, so user input can never alter SQL syntax.
2. **Q: Why use `ON DELETE CASCADE` on foreign keys?**
   - **A:** If an event is deleted from `events`, all child rows in `registrations` referencing that `event_id` are removed automatically by PostgreSQL, avoiding orphaned records and foreign-key errors.
3. **Q: Explain the difference between `400`, `401`, `403`, `404`, and `500` in your API.**
   - **A:** `400` = invalid client input (bad email, missing title, duplicate RSVP). `401` = missing or invalid JWT (not logged in). `403` = logged in, but trying to edit/delete someone else's event or RSVP. `404` = event/registration ID or route doesn't exist. `500` = unexpected server/DB failure.
4. **Q: How does the frontend update the page without reloading?**
   - **A:** Form submissions call `e.preventDefault()`, send `fetch()` JSON requests, await the API response, and re-render only the `#events-list` and `#my-rsvps-list` containers in the DOM while toggling loading and status banners.
5. **Q: Why hash passwords with `bcryptjs` instead of storing plain text or SHA-256?**
   - **A:** `bcrypt` includes per-user random salt (stopping rainbow tables) and an adjustable work factor (`10` rounds) that slows brute-force attacks far more effectively than fast hashes like SHA-256.
