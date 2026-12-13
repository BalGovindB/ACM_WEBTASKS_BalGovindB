const express = require("express");
const cors = require("cors");
const { query } = require("./db");
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function parseAllowedOrigins() {
  const raw = process.env.CORS_ORIGIN || "";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const allowedOrigins = parseAllowedOrigins();

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.status(200).json({
    service: "ACM Task 3 - Tech Event & Workshop RSVP API",
    health: "/api/health",
  });
});

app.get("/api/health", async (req, res, next) => {
  try {
    await query("SELECT 1");
    return res.status(200).json({ status: "ok", database: "connected" });
  } catch (err) {
    return next(err);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/registrations", registrationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
