const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication token is required." });
  }

  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "Authentication token is empty." });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ error: "Server JWT configuration is missing." });
    }
    const payload = jwt.verify(token, secret);
    req.user = {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

function requireRole(expectedRole) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication is required." });
    }
    if (req.user.role !== expectedRole) {
      return res.status(403).json({
        error: `Access restricted to ${expectedRole} accounts.`,
      });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
