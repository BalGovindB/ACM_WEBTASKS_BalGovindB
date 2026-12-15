const express = require("express");
const { query } = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  parsePositiveId,
  validateRestaurantInput,
  validateMenuItemInput,
} = require("../utils/validators");

const router = express.Router();

async function getAdminRestaurant(ownerId) {
  const res = await query("SELECT * FROM restaurants WHERE owner_id = $1", [ownerId]);
  return res.rows[0] || null;
}

/* ---------------- Admin Routes (placed before /:id) ---------------- */

router.get(
  "/mine/profile",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) {
        return res.status(200).json({ restaurant: null, categories: [], menuItems: [] });
      }

      const [catRes, menuRes] = await Promise.all([
        query("SELECT * FROM categories WHERE restaurant_id = $1 ORDER BY name ASC", [restaurant.id]),
        query(
          `SELECT m.*, c.name AS category_name
           FROM menu_items m
           LEFT JOIN categories c ON c.id = m.category_id
           WHERE m.restaurant_id = $1
           ORDER BY m.id DESC`,
          [restaurant.id]
        ),
      ]);

      return res.status(200).json({
        restaurant,
        categories: catRes.rows,
        menuItems: menuRes.rows,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/mine/profile",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const existing = await getAdminRestaurant(req.user.id);
      if (existing) {
        return res.status(400).json({ error: "You already have a restaurant profile. Use PUT to update it." });
      }

      const { data, error } = validateRestaurantInput(req.body);
      if (error) return res.status(400).json({ error });

      const created = await query(
        `INSERT INTO restaurants (owner_id, name, description, location, contact_phone)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [req.user.id, data.name, data.description, data.location, data.contactPhone]
      );

      return res.status(201).json({ restaurant: created.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  "/mine/profile",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const existing = await getAdminRestaurant(req.user.id);
      if (!existing) {
        return res.status(404).json({ error: "Create your restaurant profile first." });
      }

      const { data, error } = validateRestaurantInput(req.body);
      if (error) return res.status(400).json({ error });

      const updated = await query(
        `UPDATE restaurants
         SET name = $1, description = $2, location = $3, contact_phone = $4
         WHERE id = $5
         RETURNING *`,
        [data.name, data.description, data.location, data.contactPhone, existing.id]
      );

      return res.status(200).json({ restaurant: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/mine/categories",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) {
        return res.status(400).json({ error: "Create your restaurant profile before adding categories." });
      }

      const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      if (name.length < 2) {
        return res.status(400).json({ error: "Category name must be at least 2 characters." });
      }

      const created = await query(
        "INSERT INTO categories (restaurant_id, name) VALUES ($1, $2) RETURNING *",
        [restaurant.id, name]
      );

      return res.status(201).json({ category: created.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/mine/menu",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) {
        return res.status(400).json({ error: "Create your restaurant profile before adding menu items." });
      }

      const { data, error } = validateMenuItemInput(req.body);
      if (error) return res.status(400).json({ error });

      if (data.categoryId) {
        const catCheck = await query(
          "SELECT id FROM categories WHERE id = $1 AND restaurant_id = $2",
          [data.categoryId, restaurant.id]
        );
        if (catCheck.rows.length === 0) {
          return res.status(400).json({ error: "Selected category does not belong to your restaurant." });
        }
      }

      const created = await query(
        `INSERT INTO menu_items (restaurant_id, category_id, name, description, price, is_available)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          restaurant.id,
          data.categoryId,
          data.name,
          data.description,
          data.price,
          data.isAvailable,
        ]
      );

      return res.status(201).json({ menuItem: created.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  "/mine/menu/:itemId",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const itemId = parsePositiveId(req.params.itemId);
      if (!itemId) return res.status(400).json({ error: "Invalid menu item ID." });

      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) return res.status(404).json({ error: "Restaurant profile not found." });

      const existing = await query("SELECT * FROM menu_items WHERE id = $1", [itemId]);
      if (existing.rows.length === 0) return res.status(404).json({ error: "Menu item not found." });
      if (existing.rows[0].restaurant_id !== restaurant.id) {
        return res.status(403).json({ error: "You can only edit items in your own restaurant." });
      }

      const { data, error } = validateMenuItemInput(req.body);
      if (error) return res.status(400).json({ error });

      if (data.categoryId) {
        const catCheck = await query(
          "SELECT id FROM categories WHERE id = $1 AND restaurant_id = $2",
          [data.categoryId, restaurant.id]
        );
        if (catCheck.rows.length === 0) {
          return res.status(400).json({ error: "Selected category does not belong to your restaurant." });
        }
      }

      const updated = await query(
        `UPDATE menu_items
         SET category_id = $1, name = $2, description = $3, price = $4, is_available = $5
         WHERE id = $6
         RETURNING *`,
        [data.categoryId, data.name, data.description, data.price, data.isAvailable, itemId]
      );

      return res.status(200).json({ menuItem: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  "/mine/menu/:itemId/availability",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const itemId = parsePositiveId(req.params.itemId);
      if (!itemId) return res.status(400).json({ error: "Invalid menu item ID." });
      if (typeof req.body?.isAvailable !== "boolean") {
        return res.status(400).json({ error: "isAvailable boolean is required." });
      }

      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) return res.status(404).json({ error: "Restaurant profile not found." });

      const existing = await query("SELECT restaurant_id FROM menu_items WHERE id = $1", [itemId]);
      if (existing.rows.length === 0) return res.status(404).json({ error: "Menu item not found." });
      if (existing.rows[0].restaurant_id !== restaurant.id) {
        return res.status(403).json({ error: "You can only update items in your own restaurant." });
      }

      const updated = await query(
        "UPDATE menu_items SET is_available = $1 WHERE id = $2 RETURNING *",
        [req.body.isAvailable, itemId]
      );

      return res.status(200).json({ menuItem: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  "/mine/menu/:itemId",
  requireAuth,
  requireRole("restaurant_admin"),
  async (req, res, next) => {
    try {
      const itemId = parsePositiveId(req.params.itemId);
      if (!itemId) return res.status(400).json({ error: "Invalid menu item ID." });

      const restaurant = await getAdminRestaurant(req.user.id);
      if (!restaurant) return res.status(404).json({ error: "Restaurant profile not found." });

      const existing = await query("SELECT restaurant_id FROM menu_items WHERE id = $1", [itemId]);
      if (existing.rows.length === 0) return res.status(404).json({ error: "Menu item not found." });
      if (existing.rows[0].restaurant_id !== restaurant.id) {
        return res.status(403).json({ error: "You can only delete items in your own restaurant." });
      }

      await query("DELETE FROM menu_items WHERE id = $1", [itemId]);
      return res.status(200).json({ message: "Menu item deleted.", id: itemId });
    } catch (err) {
      return next(err);
    }
  }
);

/* ---------------- Public / Customer Browsing Routes ---------------- */

router.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    if (!search) {
      const result = await query(
        `SELECT r.*, COUNT(m.id)::int AS menu_count
         FROM restaurants r
         LEFT JOIN menu_items m ON m.restaurant_id = r.id
         GROUP BY r.id
         ORDER BY r.id DESC`
      );
      return res.status(200).json({ restaurants: result.rows });
    }

    const pattern = `%${search}%`;
    const result = await query(
      `SELECT DISTINCT r.*,
         (SELECT COUNT(*)::int FROM menu_items m2 WHERE m2.restaurant_id = r.id) AS menu_count
       FROM restaurants r
       LEFT JOIN menu_items m ON m.restaurant_id = r.id
       WHERE r.name ILIKE $1 OR r.location ILIKE $1 OR m.name ILIKE $1
       ORDER BY r.id DESC`,
      [pattern]
    );
    return res.status(200).json({ restaurants: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const restaurantId = parsePositiveId(req.params.id);
    if (!restaurantId) return res.status(400).json({ error: "Invalid restaurant ID." });

    const restRes = await query("SELECT * FROM restaurants WHERE id = $1", [restaurantId]);
    if (restRes.rows.length === 0) {
      return res.status(404).json({ error: "Restaurant not found." });
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const menuParams = [restaurantId];
    let searchSql = "";
    if (search) {
      menuParams.push(`%${search}%`);
      searchSql = "AND (m.name ILIKE $2 OR m.description ILIKE $2)";
    }

    const [catRes, menuRes] = await Promise.all([
      query("SELECT * FROM categories WHERE restaurant_id = $1 ORDER BY name ASC", [restaurantId]),
      query(
        `SELECT m.*, c.name AS category_name
         FROM menu_items m
         LEFT JOIN categories c ON c.id = m.category_id
         WHERE m.restaurant_id = $1 ${searchSql}
         ORDER BY c.name NULLS LAST, m.name ASC`,
        menuParams
      ),
    ]);

    return res.status(200).json({
      restaurant: restRes.rows[0],
      categories: catRes.rows,
      menuItems: menuRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
