const functions = require("@google-cloud/functions-framework");

functions.http("acmHello", (req, res) => {
  const visitor = typeof req.query.name === "string" && req.query.name.trim()
    ? req.query.name.trim()
    : "ACM Reviewer";

  res.status(200).json({
    status: "ok",
    service: "Google Cloud Run Functions (Gen 2)",
    greeting: `Hello, ${visitor}!`,
    author: "Bal Govind B (AM.SC.U4CSE25028)",
    timestamp: new Date().toISOString(),
  });
});
