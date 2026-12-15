# Task 3 — Tech Event & Workshop RSVP Manager

- **Author:** Bal Govind B (`AM.SC.U4CSE25028`)
- **Live Frontend (Vercel):** https://acm-webtasks-task3.vercel.app
- **Live Backend (Render):** https://acm-webtasks-balgovindb-1.onrender.com
- **Demo Credentials:** `bal@acm.local` / `acm12345` *(note: Render free tier may take ~30–50s to wake on first request)*

---

## 1. Architecture Overview

```text
[ Browser UI (Vercel) ]  <-- Fetch API + JWT -->  [ Express.js REST API (Render) ]  <-- pg Pool ($1..$n) -->  [ PostgreSQL (Neon) ]
  task3/frontend/                                  task3/backend/                                             task3/schema.sql
```

- **Database:** PostgreSQL with 3 normalized tables (`users`, `events`, `registrations`), primary keys, foreign keys (`ON DELETE CASCADE`), `CHECK` constraints, and `UNIQUE(user_id, event_id)` to prevent duplicate RSVPs.
- **Backend:** Node.js + Express.js with parameterized `pg` queries, `bcryptjs` password hashing, JWT authentication, input validation, and explicit HTTP status handling (`200`, `201`, `400`, `401`, `403`, `404`, `500`).
- **Frontend:** Responsive HTML/CSS/Vanilla JS SPA using `fetch()` to update events, RSVPs, loading spinners, error banners, and success notifications without full-page reloads.

---

## 2. Database Schema

See [`schema.sql`](./schema.sql):
- `users (id PK, name, email UNIQUE, roll_no, password_hash, created_at)`
- `events (id PK, title, sig, description, venue, event_date, capacity, created_by FK -> users.id, created_at)`
- `registrations (id PK, user_id FK -> users.id, event_id FK -> events.id, status, notes, created_at, UNIQUE(user_id, event_id))`

---

## 3. Local Setup Instructions

### Prerequisites
- Node.js LTS (v20+)
- A PostgreSQL database (local PostgreSQL or free cloud database on **Neon**)

### Steps
1. **Install backend dependencies:**
   ```powershell
   cd task3/backend
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN`:
   ```powershell
   Copy-Item .env.example .env
   ```
3. **Initialize schema and optional sample events:**
   ```powershell
   npm run db:init
   npm run db:seed
   ```
   *(Seed account created: `bal@acm.local` / `acm12345`)*
4. **Run the Express API:**
   ```powershell
   npm run dev
   ```
   Expected output: `Task 3 API running at http://localhost:5000`
5. **Run the Frontend:**
   In a second terminal, serve `task3/frontend`:
   ```powershell
   cd task3/frontend
   npx serve -p 5500
   ```
   Open `http://localhost:5500` in your browser.

---

## 4. API Endpoints

| Method | Endpoint | Auth | Purpose | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify server + PostgreSQL health | `200`, `500` |
| `POST` | `/api/auth/register` | Public | Register account and issue JWT | `201`, `400`, `500` |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT | `200`, `400`, `401`, `500` |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch authenticated user profile | `200`, `401`, `404` |
| `GET` | `/api/events` | Public | List/filter (`?sig=&search=`) events with confirmed counts | `200`, `500` |
| `GET` | `/api/events/:id` | Public | Fetch single event + participant list | `200`, `400`, `404` |
| `POST` | `/api/events` | Bearer JWT | Create new event | `201`, `400`, `401` |
| `PUT` | `/api/events/:id` | Owner JWT | Edit an event you created | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/events/:id` | Owner JWT | Delete an event you created | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/registrations/my` | Bearer JWT | List current user's RSVPs | `200`, `401` |
| `POST` | `/api/registrations` | Bearer JWT | RSVP to event (auto `confirmed` or `waitlisted`) | `201`, `400`, `401`, `404` |
| `PUT` | `/api/registrations/:id` | Owner JWT | Update your RSVP status/notes | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/registrations/:id` | Owner JWT | Cancel your RSVP | `200`, `400`, `401`, `403`, `404` |

---

## 5. Cloud Deployment Guide (Neon + Render + Vercel)

1. **PostgreSQL on Neon (`neon.tech`):**
   - Create a project, copy the pooled connection string (`DATABASE_URL`), and run `npm run db:init` locally once pointing at Neon's `DATABASE_URL` (or paste `schema.sql` into Neon's SQL Editor).
2. **Express Backend on Render (`render.com`):**
   - New Web Service -> connect your GitHub repo -> set **Root Directory** to `task3/backend`.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL, no trailing slash).
3. **Frontend on Vercel (`vercel.com`):**
   - Update `PRODUCTION_API_URL` in `task3/frontend/config.js` to `https://<your-render-service>.onrender.com/api`.
   - Deploy `task3/frontend` as a static project on Vercel.
   - Copy the Vercel URL back into Render's `CORS_ORIGIN` env var.
