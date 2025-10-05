const path = require("path");
const express = require("express");
const resumesRoute = require("./routes/resumes");
const jobsRoute = require("./routes/jobs");
const askRoute = require("./routes/ask");

const app = express();
app.use(express.json());

// API routes
app.use("/api/resumes", resumesRoute);
app.use("/api/jobs", jobsRoute);
app.use("/api/ask", askRoute);

// serve static frontend (absolute path)
app.use(express.static(path.join(__dirname, "..", "public")));

// simple health for the dashboard
app.get("/healthz", (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

module.exports = app;
