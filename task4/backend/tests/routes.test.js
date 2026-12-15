const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const jwt = require("jsonwebtoken");

process.env.DATABASE_URL = "postgresql://postgres:test@localhost:5432/test_food";
process.env.JWT_SECRET = "test_secret_key_for_food_routes";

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

test("Task 4 Express routes enforce RBAC, menu CRUD, server-side pricing, and order transitions", async (t) => {
  const customerToken = jwt.sign(
    { id: 1, email: "cust@acm.local", name: "Cust", role: "customer" },
    process.env.JWT_SECRET
  );
  const otherCustomerToken = jwt.sign(
    { id: 9, email: "other@acm.local", name: "Other", role: "customer" },
    process.env.JWT_SECRET
  );
  const adminToken = jwt.sign(
    { id: 2, email: "admin@acm.local", name: "Admin", role: "restaurant_admin" },
    process.env.JWT_SECRET
  );

  t.mock.method(db.pool, "query", async (sql, params = []) => {
    if (sql.startsWith("SELECT 1")) return { rows: [{ "?column?": 1 }] };

    if (sql.includes("SELECT * FROM restaurants WHERE owner_id = $1")) {
      return { rows: [{ id: 1, owner_id: 2, name: "Campus Kitchen" }] };
    }
    if (sql.includes("SELECT id FROM restaurants WHERE owner_id = $1")) {
      return { rows: [{ id: 1 }] };
    }
    if (sql.includes("FROM restaurants r")) {
      return { rows: [{ id: 1, name: "Campus Kitchen", menu_count: 1 }] };
    }
    if (sql.includes("SELECT * FROM restaurants WHERE id = $1")) {
      if (params[0] === 999) return { rows: [] };
      return { rows: [{ id: params[0], name: "Campus Kitchen" }] };
    }
    if (sql.includes("FROM categories WHERE restaurant_id = $1")) {
      return { rows: [{ id: 3, restaurant_id: 1, name: "Meals" }] };
    }
    if (sql.includes("FROM menu_items m")) {
      return { rows: [{ id: 5, restaurant_id: 1, name: "Masala Dosa", price: "70.00", is_available: true }] };
    }
    if (sql.includes("INSERT INTO menu_items")) {
      return { rows: [{ id: 8, restaurant_id: 1, name: params[2], price: params[4], is_available: params[5] }] };
    }
    if (sql.includes("SELECT * FROM menu_items WHERE id = $1")) {
      return { rows: [{ id: params[0], restaurant_id: 1, name: "Masala Dosa" }] };
    }
    if (sql.includes("SELECT restaurant_id FROM menu_items WHERE id = $1")) {
      return { rows: [{ restaurant_id: 1 }] };
    }
    if (sql.includes("UPDATE menu_items SET is_available = $1")) {
      return { rows: [{ id: params[1], is_available: params[0] }] };
    }
    if (sql.includes("DELETE FROM menu_items WHERE id = $1")) {
      return { rows: [] };
    }
    if (sql.includes("FROM orders o") && sql.includes("WHERE o.customer_id = $1")) {
      return {
        rows: [
          {
            id: 100,
            customer_id: 1,
            restaurant_id: 1,
            status: "Pending",
            total_amount: "140.00",
            restaurant_name: "Campus Kitchen",
          },
        ],
      };
    }
    if (sql.includes("FROM orders o") && sql.includes("WHERE o.restaurant_id = $1")) {
      return {
        rows: [
          { id: 100, restaurant_id: 1, status: "Pending", total_amount: "140.00" },
          { id: 101, restaurant_id: 1, status: "Delivered", total_amount: "200.00" },
        ],
      };
    }
    if (sql.includes("SELECT * FROM order_items WHERE order_id = ANY")) {
      return { rows: [] };
    }
    if (sql.includes("FROM orders o") && sql.includes("WHERE o.id = $1")) {
      return {
        rows: [{ id: params[0], customer_id: 1, restaurant_id: 1, owner_id: 2, status: "Pending" }],
      };
    }
    if (sql.includes("SELECT * FROM orders WHERE id = $1")) {
      return { rows: [{ id: params[0], restaurant_id: 1, status: "Pending" }] };
    }
    if (sql.includes("UPDATE orders")) {
      return { rows: [{ id: params[1], restaurant_id: 1, status: params[0] }] };
    }

    throw new Error(`Unexpected pool.query SQL: ${sql}`);
  });

  t.mock.method(db.pool, "connect", async () => ({
    async query(sql) {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") return { rows: [] };
      if (sql.includes("SELECT id FROM restaurants WHERE id = $1")) return { rows: [{ id: 1 }] };
      if (sql.includes("FROM menu_items")) {
        return {
          rows: [
            { id: 5, restaurant_id: 1, name: "Masala Dosa", price: "70.00", is_available: true },
            { id: 6, restaurant_id: 1, name: "Samosa", price: "20.00", is_available: false },
          ],
        };
      }
      if (sql.includes("INSERT INTO orders")) {
        return { rows: [{ id: 100, customer_id: 1, restaurant_id: 1, status: "Pending", total_amount: "140.00" }] };
      }
      if (sql.includes("INSERT INTO order_items")) {
        return { rows: [{ id: 1, order_id: 100, item_name_snapshot: "Masala Dosa", quantity: 2, subtotal: "140.00" }] };
      }
      throw new Error(`Unexpected client.query SQL: ${sql}`);
    },
    release() {},
  }));

  await withServer(async (baseUrl) => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);

    const restList = await fetch(`${baseUrl}/api/restaurants?search=Dosa`);
    assert.equal(restList.status, 200);

    const restMissing = await fetch(`${baseUrl}/api/restaurants/999`);
    assert.equal(restMissing.status, 404);

    const custAdminBlocked = await fetch(`${baseUrl}/api/restaurants/mine/profile`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custAdminBlocked.status, 403);

    const addMenu = await fetch(`${baseUrl}/api/restaurants/mine/menu`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: "Idli", description: "Steamed", price: 40 }),
    });
    assert.equal(addMenu.status, 201);

    const toggleStock = await fetch(`${baseUrl}/api/restaurants/mine/menu/5/availability`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isAvailable: false }),
    });
    assert.equal(toggleStock.status, 200);

    const delMenu = await fetch(`${baseUrl}/api/restaurants/mine/menu/5`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delMenu.status, 200);

    const adminOrderBlocked = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ restaurantId: 1, items: [{ menuItemId: 5, quantity: 1 }] }),
    });
    assert.equal(adminOrderBlocked.status, 403);

    const outOfStockOrder = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ restaurantId: 1, items: [{ menuItemId: 6, quantity: 1 }] }),
    });
    assert.equal(outOfStockOrder.status, 400);

    const validOrder = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ restaurantId: 1, items: [{ menuItemId: 5, quantity: 2 }] }),
    });
    assert.equal(validOrder.status, 201);
    const created = await validOrder.json();
    assert.equal(created.order.total_amount, "140.00");

    const otherOrderRead = await fetch(`${baseUrl}/api/orders/100`, {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    assert.equal(otherOrderRead.status, 403);

    const ownerOrderRead = await fetch(`${baseUrl}/api/orders/100`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(ownerOrderRead.status, 200);

    const incomingRes = await fetch(`${baseUrl}/api/orders/restaurant/incoming`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(incomingRes.status, 200);
    const incomingJson = await incomingRes.json();
    assert.equal(incomingJson.stats.deliveredRevenue, 200);

    const illegalJump = await fetch(`${baseUrl}/api/orders/100/status`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: "Delivered" }),
    });
    assert.equal(illegalJump.status, 400);

    const legalAccept = await fetch(`${baseUrl}/api/orders/100/status`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: "Accepted" }),
    });
    assert.equal(legalAccept.status, 200);
  });
});
