const express = require("express");
const { pool, query } = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  ORDER_TRANSITIONS,
  parsePositiveId,
  validateOrderInput,
} = require("../utils/validators");

const router = express.Router();

async function attachOrderItems(orders) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const itemsRes = await query(
    "SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC",
    [orderIds]
  );

  const byOrderId = new Map();
  for (const item of itemsRes.rows) {
    if (!byOrderId.has(item.order_id)) byOrderId.set(item.order_id, []);
    byOrderId.get(item.order_id).push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: byOrderId.get(order.id) || [],
  }));
}

/* ---------------- Customer Order Placement & History ---------------- */

router.post(
  "/",
  requireAuth,
  requireRole("customer"),
  async (req, res, next) => {
    const { data, error } = validateOrderInput(req.body);
    if (error) return res.status(400).json({ error });

    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");

      const restRes = await client.query("SELECT id FROM restaurants WHERE id = $1", [
        data.restaurantId,
      ]);
      if (restRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ error: "Restaurant not found." });
      }

      const menuItemIds = data.items.map((item) => item.menuItemId);
      const menuRes = await client.query(
        `SELECT id, restaurant_id, name, price, is_available
         FROM menu_items
         WHERE id = ANY($1::int[])`,
        [menuItemIds]
      );

      const menuById = new Map(menuRes.rows.map((m) => [m.id, m]));
      let totalAmount = 0;
      const lineItems = [];

      for (const reqItem of data.items) {
        const dbItem = menuById.get(reqItem.menuItemId);
        if (!dbItem) {
          await client.query("ROLLBACK");
          return res.status(404).json({ error: `Menu item #${reqItem.menuItemId} not found.` });
        }
        if (dbItem.restaurant_id !== data.restaurantId) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            error: "All items in an order must belong to the same restaurant.",
          });
        }
        if (!dbItem.is_available) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            error: `"${dbItem.name}" is currently out of stock.`,
          });
        }

        const unitPrice = Number(dbItem.price);
        const subtotal = Number((unitPrice * reqItem.quantity).toFixed(2));
        totalAmount = Number((totalAmount + subtotal).toFixed(2));

        lineItems.push({
          menuItemId: dbItem.id,
          name: dbItem.name,
          unitPrice,
          quantity: reqItem.quantity,
          subtotal,
        });
      }

      const orderRes = await client.query(
        `INSERT INTO orders (customer_id, restaurant_id, status, total_amount)
         VALUES ($1, $2, 'Pending', $3)
         RETURNING *`,
        [req.user.id, data.restaurantId, totalAmount]
      );
      const order = orderRes.rows[0];

      const insertedItems = [];
      for (const item of lineItems) {
        const itemRes = await client.query(
          `INSERT INTO order_items
             (order_id, menu_item_id, item_name_snapshot, unit_price, quantity, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [order.id, item.menuItemId, item.name, item.unitPrice, item.quantity, item.subtotal]
        );
        insertedItems.push(itemRes.rows[0]);
      }

      await client.query("COMMIT");
      return res.status(201).json({ order: { ...order, items: insertedItems } });
    } catch (err) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }
      return next(err);
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);

router.get(
  "/my",
  requireAuth,
  requireRole("customer"),
  async (req, res, next) => {
    try {
      const ordersRes = await query(
        `SELECT o.*, r.name AS restaurant_name, r.location AS restaurant_location
         FROM orders o
         JOIN restaurants r ON r.id = o.restaurant_id
         WHERE o.customer_id = $1
         ORDER BY o.created_at DESC`,
        [req.user.id]
      );
      const orders = await attachOrderItems(ordersRes.rows);
      return res.status(200).json({ orders });
    } catch (err) {
      return next(err);
    }
  }
);

/* ---------------- Restaurant Admin Order Management ---------------- */

router.get(
  "/restaurant/incoming",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const restRes = await query("SELECT id FROM restaurants WHERE owner_id = $1", [req.user.id]);
      if (restRes.rows.length === 0) {
        return res.status(200).json({
          orders: [],
          stats: { totalOrders: 0, pendingOrders: 0, deliveredRevenue: 0 },
        });
      }

      const restaurantId = restRes.rows[0].id;
      const ordersRes = await query(
        `SELECT o.*, u.name AS customer_name, u.email AS customer_email
         FROM orders o
         JOIN users u ON u.id = o.customer_id
         WHERE o.restaurant_id = $1
         ORDER BY o.created_at DESC`,
        [restaurantId]
      );

      const orders = await attachOrderItems(ordersRes.rows);
      const stats = {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === "Pending").length,
        deliveredRevenue: Number(
          orders
            .filter((o) => o.status === "Delivered")
            .reduce((sum, o) => sum + Number(o.total_amount), 0)
            .toFixed(2)
        ),
      };

      return res.status(200).json({ orders, stats });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  "/:id/status",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const orderId = parsePositiveId(req.params.id);
      if (!orderId) return res.status(400).json({ error: "Invalid order ID." });

      const nextStatus = typeof req.body?.status === "string" ? req.body.status.trim() : "";
      if (!nextStatus) return res.status(400).json({ error: "status is required." });

      const restRes = await query("SELECT id FROM restaurants WHERE owner_id = $1", [req.user.id]);
      if (restRes.rows.length === 0) {
        return res.status(404).json({ error: "Restaurant profile not found." });
      }
      const adminRestaurantId = restRes.rows[0].id;

      const orderRes = await query("SELECT * FROM orders WHERE id = $1", [orderId]);
      if (orderRes.rows.length === 0) {
        return res.status(404).json({ error: "Order not found." });
      }

      const order = orderRes.rows[0];
      if (order.restaurant_id !== adminRestaurantId) {
        return res.status(403).json({ error: "You can only manage orders for your own restaurant." });
      }

      const allowedNext = ORDER_TRANSITIONS[order.status] || [];
      if (!allowedNext.includes(nextStatus)) {
        return res.status(400).json({
          error: `Invalid status transition from "${order.status}" to "${nextStatus}". Allowed: ${allowedNext.join(", ") || "none"}.`,
        });
      }

      const updated = await query(
        `UPDATE orders
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [nextStatus, orderId]
      );

      return res.status(200).json({ order: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

/* ---------------- Single Order Lookup ---------------- */

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const orderId = parsePositiveId(req.params.id);
    if (!orderId) return res.status(400).json({ error: "Invalid order ID." });

    const orderRes = await query(
      `SELECT o.*, r.name AS restaurant_name, r.owner_id
       FROM orders o
       JOIN restaurants r ON r.id = o.restaurant_id
       WHERE o.id = $1`,
      [orderId]
    );

    if (orderRes.rows.length === 0) {
      return res.status(404).json({ error: "Order not found." });
    }

    const order = orderRes.rows[0];
    const isOwnerCustomer = req.user.role === "customer" && order.customer_id === req.user.id;
    const isOwnerAdmin = req.user.role === "restaurant_admin" && order.owner_id === req.user.id;

    if (!isOwnerCustomer && !isOwnerAdmin) {
      return res.status(403).json({ error: "You do not have permission to view this order." });
    }

    const [enriched] = await attachOrderItems([order]);
    return res.status(200).json({ order: enriched });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
