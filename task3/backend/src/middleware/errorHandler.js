function notFoundHandler(req, res) {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }

  if (err.code === "23505") {
    return res.status(400).json({ error: "A matching record already exists." });
  }

  if (err.code === "23503" || err.code === "22P02") {
    return res.status(400).json({ error: "Invalid reference or parameter format." });
  }

  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Internal server error." });
}

module.exports = { notFoundHandler, errorHandler };
