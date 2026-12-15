require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool, query } = require("./db");

async function seedDb() {
  const passwordHash = await bcrypt.hash("demo1234", 10);

  await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'customer')
     ON CONFLICT (email) DO NOTHING`,
    ["Demo Customer", "customer@acm.local", passwordHash]
  );

  const adminRes = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'restaurant_admin')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ["Campus Kitchen Admin", "admin@acm.local", passwordHash]
  );
  const adminId = adminRes.rows[0].id;

  const restRes = await query(
    `INSERT INTO restaurants (owner_id, name, description, location, contact_phone)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (owner_id) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [
      adminId,
      "Amrita Spice Kitchen",
      "Fresh South Indian meals, snacks, and beverages prepared on campus.",
      "Academic Block Canteen",
      "+91 9876543210",
    ]
  );
  const restaurantId = restRes.rows[0].id;

  const existingItems = await query(
    "SELECT COUNT(*)::int AS count FROM menu_items WHERE restaurant_id = $1",
    [restaurantId]
  );

  if (existingItems.rows[0].count === 0) {
    const mealsCat = await query(
      `INSERT INTO categories (restaurant_id, name)
       VALUES ($1, 'Meals')
       ON CONFLICT (restaurant_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [restaurantId]
    );
    const snacksCat = await query(
      `INSERT INTO categories (restaurant_id, name)
       VALUES ($1, 'Snacks & Drinks')
       ON CONFLICT (restaurant_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [restaurantId]
    );

    await query(
      `INSERT INTO menu_items (restaurant_id, category_id, name, description, price, is_available)
       VALUES
         ($1, $2, 'Masala Dosa', 'Crispy crepe served with sambar and coconut chutney.', 70.00, true),
         ($1, $2, 'Veg Meals Thali', 'Steamed rice, sambar, rasam, poriyal, and curd.', 95.00, true),
         ($1, $3, 'Cold Coffee', 'Chilled espresso blend with milk and cocoa.', 60.00, true),
         ($1, $3, 'Pazham Pori', 'Golden banana fritters served hot.', 35.00, true)`,
      [restaurantId, mealsCat.rows[0].id, snacksCat.rows[0].id]
    );
    console.log("Seeded demo customer, restaurant admin, and 4 menu items.");
  } else {
    console.log("Demo menu items already present; skipped item seeding.");
  }
}

seedDb()
  .catch((err) => {
    console.error("Failed to seed Task 4 database:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
