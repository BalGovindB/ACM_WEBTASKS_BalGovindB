const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcryptjs");

process.env.DATABASE_URL = "postgresql://postgres:test@localhost:5432/test_acm";
process.env.JWT_SECRET = "test_secret_key_for_unit_routes";

const db = require("../src/db");
const app = require("../src/app");

async function withServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("Task 3 Express routes enforce auth, ownership (403), validation (400), and CRUD codes", async (t) => {
  const passwordHash = await bcrypt.hash("secret123", 10);

  const mockQuery = t.mock.method(db.pool, "query", async (sql, params = []) => {
    if (sql.startsWith("SELECT 1")) return { rows: [{ "?column?": 1 }] };

    if (sql.includes("SELECT id FROM users WHERE email = $1")) {
      return { rows: params[0] === "taken@acm.local" ? [{ id: 9 }] : [] };
    }

    if (sql.includes("INSERT INTO users")) {
      return {
        rows: [
          {
            id: 1,
            name: params[0],
            email: params[1],
            roll_no: params[2],
            created_at: "2026-12-13T10:00:00Z",
          },
        ],
      };
    }

    if (sql.includes("FROM users WHERE email = $1")) {
      if (params[0] !== "bal@acm.local") return { rows: [] };
      return {
        rows: [
          {
            id: 1,
            name: "Bal Govind B",
            email: "bal@acm.local",
            roll_no: "AM.SC.U4CSE25028",
            password_hash: passwordHash,
          },
        ],
      };
    }

    if (sql.includes("FROM events e") && sql.includes("GROUP BY e.id")) {
      return {
        rows: [
          {
            id: 10,
            title: "Express CRUD Workshop",
            sig: "SIG DEV",
            description: "Build REST APIs with parameterized SQL.",
            venue: "Lab 1",
            event_date: "2026-12-20T10:00:00.000Z",
            capacity: 40,
            created_by: 1,
            creator_name: "Bal Govind B",
            confirmed_count: 5,
          },
        ],
      };
    }

    if (sql.includes("FROM events e") && sql.includes("WHERE e.id = $1")) {
      if (params[0] === 999) return { rows: [] };
      return {
        rows: [
          {
            id: 10,
            title: "Express CRUD Workshop",
            sig: "SIG DEV",
            description: "Build REST APIs with parameterized SQL.",
            venue: "Lab 1",
            event_date: "2026-12-20T10:00:00.000Z",
            capacity: 40,
            created_by: 1,
            creator_name: "Bal Govind B",
          },
        ],
      };
    }

    if (sql.includes("FROM registrations r") && sql.includes("WHERE r.event_id = $1")) {
      return { rows: [] };
    }

    if (sql.includes("FROM registrations r") && sql.includes("WHERE r.user_id = $1")) {
      return {
        rows: [
          {
            id: 50,
            event_id: 10,
            status: "confirmed",
            notes: "Laptop",
            event_title: "Express CRUD Workshop",
            sig: "SIG DEV",
          },
        ],
      };
    }

    if (sql.includes("INSERT INTO events")) {
      return {
        rows: [
          {
            id: 11,
            title: params[0],
            sig: params[1],
            description: params[2],
            venue: params[3],
            event_date: params[4],
            capacity: params[5],
            created_by: params[6],
          },
        ],
      };
    }

    if (sql.includes("SELECT id, created_by FROM events WHERE id = $1")) {
      if (params[0] === 999) return { rows: [] };
      if (params[0] === 22) return { rows: [{ id: 22, created_by: 99 }] };
      return { rows: [{ id: params[0], created_by: 1 }] };
    }

    if (sql.includes("UPDATE events")) {
      return {
        rows: [
          {
            id: params[6],
            title: params[0],
            sig: params[1],
            description: params[2],
            venue: params[3],
            event_date: params[4],
            capacity: params[5],
            created_by: 1,
          },
        ],
      };
    }

    if (sql.includes("DELETE FROM events WHERE id = $1")) {
      return { rows: [] };
    }

    if (sql.includes("SELECT id, capacity FROM events WHERE id = $1") || sql.includes("SELECT capacity FROM events WHERE id = $1")) {
      if (params[0] === 999) return { rows: [] };
      return { rows: [{ id: params[0], capacity: 5 }] };
    }

    if (sql.includes("SELECT id FROM registrations WHERE user_id = $1 AND event_id = $2")) {
      return { rows: [] };
    }

    if (sql.includes("COUNT(*)::int AS count FROM registrations")) {
      return { rows: [{ count: 5 }] };
    }

    if (sql.includes("INSERT INTO registrations")) {
      return {
        rows: [
          {
            id: 50,
            user_id: params[0],
            event_id: params[1],
            status: params[2],
            notes: params[3],
          },
        ],
      };
    }

    if (sql.includes("SELECT * FROM registrations WHERE id = $1")) {
      return { rows: [{ id: params[0], user_id: 1, event_id: 10, status: "waitlisted" }] };
    }

    if (sql.includes("UPDATE registrations")) {
      return { rows: [{ id: params[2], user_id: 1, event_id: 10, status: params[0], notes: params[1] }] };
    }

    if (sql.includes("SELECT id, user_id FROM registrations WHERE id = $1")) {
      return { rows: [{ id: params[0], user_id: params[0] === 55 ? 99 : 1 }] };
    }

    if (sql.includes("DELETE FROM registrations WHERE id = $1")) {
      return { rows: [] };
    }

    throw new Error(`Unexpected mocked SQL: ${sql}`);
  });

  await withServer(async (baseUrl) => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);

    const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test",
        email: "taken@acm.local",
        rollNo: "AM.SC.U4CSE25000",
        password: "password123",
      }),
    });
    assert.equal(dupReg.status, 400);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "bal@acm.local", password: "wrongpassword" }),
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "bal@acm.local", password: "secret123" }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    assert.ok(token);

    const listRes = await fetch(`${baseUrl}/api/events?sig=SIG%20DEV`);
    assert.equal(listRes.status, 200);

    const detailRes = await fetch(`${baseUrl}/api/events/10`);
    assert.equal(detailRes.status, 200);

    const myRsvpsRes = await fetch(`${baseUrl}/api/registrations/my`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(myRsvpsRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/events/999`);
    assert.equal(missingRes.status, 404);

    const unauthCreate = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(unauthCreate.status, 401);

    const createEvent = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: "Docker Basics",
        sig: "SIG DEV",
        description: "Hands-on container workshop for beginners.",
        venue: "Lab 2",
        eventDate: "2026-12-25T10:00:00.000Z",
        capacity: 30,
      }),
    });
    assert.equal(createEvent.status, 201);

    const forbiddenEdit = await fetch(`${baseUrl}/api/events/22`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: "Hijack",
        sig: "SIG DEV",
        description: "Should fail with 403.",
        venue: "Lab 2",
        eventDate: "2026-12-25T10:00:00.000Z",
        capacity: 30,
      }),
    });
    assert.equal(forbiddenEdit.status, 403);

    const lowerCapEdit = await fetch(`${baseUrl}/api/events/10`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: "Too Small",
        sig: "SIG DEV",
        description: "Capacity below confirmed count should fail.",
        venue: "Lab 3",
        eventDate: "2026-12-25T10:00:00.000Z",
        capacity: 2,
      }),
    });
    assert.equal(lowerCapEdit.status, 400);

    const updateEvent = await fetch(`${baseUrl}/api/events/10`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: "Updated Event",
        sig: "SIG DEV",
        description: "Updated description text.",
        venue: "Lab 3",
        eventDate: "2026-12-25T10:00:00.000Z",
        capacity: 35,
      }),
    });
    assert.equal(updateEvent.status, 200);

    const rsvpWaitlist = await fetch(`${baseUrl}/api/registrations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ eventId: 10, notes: "Need socket" }),
    });
    assert.equal(rsvpWaitlist.status, 201);
    const rsvpBody = await rsvpWaitlist.json();
    assert.equal(rsvpBody.registration.status, "waitlisted");

    const rsvpConfirmFull = await fetch(`${baseUrl}/api/registrations/50`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "confirmed", notes: "" }),
    });
    assert.equal(rsvpConfirmFull.status, 400);

    const rsvpNoteUpdate = await fetch(`${baseUrl}/api/registrations/50`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "waitlisted", notes: "Updated note" }),
    });
    assert.equal(rsvpNoteUpdate.status, 200);

    const forbiddenCancel = await fetch(`${baseUrl}/api/registrations/55`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(forbiddenCancel.status, 403);

    const ownCancel = await fetch(`${baseUrl}/api/registrations/50`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(ownCancel.status, 200);

    const delEvent = await fetch(`${baseUrl}/api/events/10`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delEvent.status, 200);
  });

  assert.ok(mockQuery.mock.callCount() > 0);
});
