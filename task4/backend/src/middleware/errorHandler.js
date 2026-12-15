function notFoundHandler(req, res) {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }
  if (err.code === "23505") {
    return res.status(400).json({ error: "A record with this unique value already exists." });
  }
  if (err.code === "23503" || err.code === "22P02") {
    return res.status(400).json({ error: "Invalid reference or parameter format." });
  }
  console.error("Unhandled Task 4 error:", err);
  return res.status(500).json({ error: "Internal server error." });
}

module.exports = { notFoundHandler, errorHandler };
