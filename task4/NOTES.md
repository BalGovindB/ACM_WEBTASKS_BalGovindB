# Task 4 Notes — Full-Stack Food Ordering Mobile Application

## Architecture Decisions
- **Server-Side Price & Stock Validation inside PostgreSQL Transactions:** Never trust `total_amount` or item prices sent from the mobile app. `POST /api/orders` opens a transaction (`BEGIN`), fetches real prices and `is_available` flags from `menu_items`, rejects unavailable or cross-restaurant items, writes `orders` + `order_items`, and `COMMIT`s atomically.
- **Price Snapshots in `order_items`:** Storing `item_name_snapshot` and `unit_price` on `order_items` ensures that if an admin edits a price or deletes a dish next week, past receipts remain accurate.
- **Explicit Order State Machine (`ORDER_TRANSITIONS`):** Both backend (`PUT /api/orders/:id/status`) and mobile UI (`AdminOrdersScreen`) enforce sequential transitions (`Pending -> Accepted/Rejected -> Preparing -> Ready for Pickup -> Delivered`), preventing skipped or reversed stages.
- **Single-Restaurant Cart Guard in `CartContext`:** Attempting to add an item from a different restaurant triggers a confirmation prompt (`Replace Cart?`) before clearing the existing cart, while logging out automatically resets cart state.
- **Zero Fragile Native Navigation Libraries:** Used a clean typed root/tab switcher with core React Native components + `@react-native-async-storage/async-storage` to keep the codebase minimal and avoid C++/Gradle native-linking friction during APK builds. Verified with `tsc --noEmit` under `strict: true`.
- **Safe Menu Item Editing & 5-Stage Order Tracking:** `AdminMenuScreen` preserves existing `is_available` stock state when editing price/details so out-of-stock dishes are not accidentally re-enabled, while `CustomerOrdersScreen` adds a 5-stage visual progress bar and `All / Current / Previous` order filters.

## Key Problems Considered & Solutions
1. **Cross-Tenant Data Leak (Customer A seeing Customer B's order, or Admin A editing Admin B's menu):**
   - *Solution:* Every admin route derives `restaurant_id` from `req.user.id` (`WHERE owner_id = $1`), and every item/order update checks ownership before modifying rows (`403 Forbidden` on mismatch).
2. **Route Ordering Conflict in Express (`/api/restaurants/mine/profile` vs `/api/restaurants/:id`):**
   - *Solution:* Defined all `/mine/...` routes *before* `/:id` in `restaurantRoutes.js` so Express never treats `"mine"` as a restaurant ID. Similarly, `/api/orders/my` and `/api/orders/restaurant/incoming` are registered before `/api/orders/:id`.
3. **Physical Device Cannot Reach `localhost`:**
   - *Solution:* `src/config/env.ts` uses `10.0.2.2` only in `__DEV__` (Android emulator) and requires your HTTPS Render URL for release APK builds tested on a physical phone.

## Interview Q&A Cheat Sheet

1. **Q: How does role-based access control (RBAC) work between Customer and Restaurant Admin?**
   - **A:** On login/signup, the user's `role` (`customer` or `restaurant_admin`) is stored in PostgreSQL and signed inside the JWT payload. On the mobile app, `App.tsx` routes to `CustomerTabs` or `AdminTabs` based on `user.role`. On the Express backend, `requireAuth` verifies the JWT (`401` if invalid) and `requireRole(role)` blocks wrong-role requests (`403 Forbidden`).
2. **Q: Why wrap order creation in `BEGIN` / `COMMIT` / `ROLLBACK`?**
   - **A:** An order creates one row in `orders` and multiple rows in `order_items`. Without a transaction, a crash midway would leave an empty order without items. `ROLLBACK` guarantees all-or-nothing atomicity.
3. **Q: Why not trust the cart total calculated in React Native?**
   - **A:** A mobile client can be intercepted or hold stale cached prices/stock flags. Re-querying `menu_items` inside the backend transaction guarantees accurate pricing and blocks out-of-stock orders.
4. **Q: How do you prevent invalid order status jumps?**
   - **A:** `ORDER_TRANSITIONS` maps each status to allowed next statuses (e.g., `Accepted -> ["Preparing"]`). `PUT /api/orders/:id/status` checks this map and returns `400` if an admin attempts an illegal transition like `Pending -> Delivered`.
5. **Q: Why do `order_items` store `unit_price` and `item_name_snapshot` when `menu_item_id` is already a foreign key?**
   - **A:** If the restaurant later changes the price of Masala Dosa from Rs. 70 to Rs. 85 or deletes the menu item (`ON DELETE SET NULL`), historical receipts must still show the exact name and price the customer paid.
