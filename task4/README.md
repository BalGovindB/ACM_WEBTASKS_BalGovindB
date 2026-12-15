# Task 4 — Full-Stack Food Ordering Mobile Application

- **Author:** Bal Govind B (`AM.SC.U4CSE25028`)
- **Implementation Scope:** Complete PostgreSQL schema, Express + JWT RBAC backend (`npm test` passing), and strict TypeScript React Native client (`tsc --noEmit` passing). Cloud deployment and physical Android APK build instructions are documented in Sections 4–5 below.

---

## 1. Architecture Overview

```text
[ React Native + TS App ]  <-- REST JSON + Bearer JWT -->  [ Express.js API (Render) ]  <-- pg Pool -->  [ PostgreSQL (Neon/Render) ]
  task4/mobile/                                              task4/backend/                                task4/schema.sql
  ├── AuthScreen                                             ├── /api/auth
  ├── CustomerTabs (Browse, Cart, Orders)                    ├── /api/restaurants
  └── AdminTabs (Orders, Menu, Profile)                      └── /api/orders (Transactional + State Machine)
```

---

## 2. Database Schema (`schema.sql`)

Six normalized PostgreSQL tables:
1. `users`: Customer and `restaurant_admin` accounts (`role` CHECK constraint)
2. `restaurants`: One restaurant profile per admin (`owner_id` FK -> `users.id`)
3. `categories`: Menu categories scoped to a restaurant
4. `menu_items`: Food items, prices (`NUMERIC(10, 2)`), and `is_available` stock flag
5. `orders`: Order header, server-computed `total_amount`, and enforced 5-stage `status`
6. `order_items`: Immutable snapshots (`item_name_snapshot`, `unit_price`, `quantity`, `subtotal`) so future menu price edits never alter historical orders

---

## 3. API Documentation

### Auth (`/api/auth`)
- `POST /api/auth/register` (`201`, `400`) — Register `customer` or `restaurant_admin`
- `POST /api/auth/login` (`200`, `400`, `401`) — Issue JWT containing `{ id, email, name, role }`
- `GET /api/auth/me` (`200`, `401`) — Restore logged-in session

### Restaurants & Menus (`/api/restaurants`)
- `GET /api/restaurants?search=` (`200`) — Browse/search restaurants and matching food items
- `GET /api/restaurants/:id?search=` (`200`, `400`, `404`) — View restaurant profile, categories, and menu
- `GET /api/restaurants/mine/profile` (`200`, `401`, `403`) — Admin: fetch own restaurant, categories, and menu
- `POST /api/restaurants/mine/profile` (`201`, `400`, `401`, `403`) — Admin: create restaurant profile
- `PUT /api/restaurants/mine/profile` (`200`, `400`, `401`, `403`, `404`) — Admin: update restaurant info
- `POST /api/restaurants/mine/categories` (`201`, `400`, `401`, `403`) — Admin: create menu category
- `POST /api/restaurants/mine/menu` (`201`, `400`, `401`, `403`) — Admin: add menu item
- `PUT /api/restaurants/mine/menu/:itemId` (`200`, `400`, `401`, `403`, `404`) — Admin: edit menu item
- `PUT /api/restaurants/mine/menu/:itemId/availability` (`200`, `400`, `401`, `403`, `404`) — Admin: toggle In Stock / Out of Stock
- `DELETE /api/restaurants/mine/menu/:itemId` (`200`, `400`, `401`, `403`, `404`) — Admin: delete menu item

### Orders (`/api/orders`)
- `POST /api/orders` (`201`, `400`, `401`, `403`, `404`) — Customer: transactional order creation (validates single restaurant, `is_available`, and computes total on server)
- `GET /api/orders/my` (`200`, `401`, `403`) — Customer: order history and live stage tracking
- `GET /api/orders/restaurant/incoming` (`200`, `401`, `403`) — Admin: restaurant orders + summary stats (`totalOrders`, `pendingOrders`, `deliveredRevenue`)
- `PUT /api/orders/:id/status` (`200`, `400`, `401`, `403`, `404`) — Admin: step-by-step transition (`Pending -> Accepted/Rejected -> Preparing -> Ready for Pickup -> Delivered`)
- `GET /api/orders/:id` (`200`, `401`, `403`, `404`) — Customer/Admin owner-only order detail view

---

## 4. Backend Setup & Deployment

```powershell
cd task4/backend
npm install
Copy-Item .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and JWT_SECRET
npm run db:init
npm run db:seed
npm run dev
```
*(Demo users seeded: `customer@acm.local` / `demo1234` and `admin@acm.local` / `demo1234`)*

Deploy `task4/backend` on **Render** (`npm install` / `npm start`) with `DATABASE_URL` and `JWT_SECRET` configured in Render Environment Variables.

---

## 5. React Native Android Setup, Testing & APK Build (Manual Steps)

Because `node`, `java` (JDK 17), and the **Android SDK** are required to compile native Android binaries:

1. **Install Prerequisites:**
   - Node.js LTS (`winget install OpenJS.NodeJS.LTS`)
   - JDK 17 (`winget install EclipseAdoptium.Temurin.17.JDK`)
   - Android Studio + Android SDK Platform & Build-Tools (`ANDROID_HOME` configured)
2. **Generate Native Android Wrapper & Merge Mobile Source:**
   ```powershell
   npx @react-native-community/cli init FoodOrderingNative --skip-install
   # Copy the generated android/, ios/, index.js, babel.config.js, metro.config.js into task4/mobile/
   cd task4/mobile
   npm install
   ```
3. **Point App to Deployed Backend:**
   Update the production URL in [`task4/mobile/src/config/env.ts`](./mobile/src/config/env.ts) to your deployed Render API URL (`https://<your-task4-api>.onrender.com/api`).
4. **Test on Physical Android Phone:**
   - Enable **Developer Options** and **USB Debugging** on your Android phone and plug in via USB (`adb devices` should list your phone).
   - Run `npx react-native run-android`.
5. **Build Standalone Release APK (PowerShell):**
   ```powershell
   cd task4/mobile/android
   .\gradlew.bat assembleRelease
   ```
   Copy `android/app/build/outputs/apk/release/app-release.apk` to `task4/releases/app-release.apk`, install it on your phone (with laptop unplugged), and capture screenshots/short demo video for submission.
