const express = require("express");
const { POLL_INTERVAL_MS } = require("../config");
const { getProjectsWithStatuses } = require("../projects");

const router = express.Router();

router.get("/api/config", (req, res) => {
  res.json({ pollIntervalMs: POLL_INTERVAL_MS });
});

router.get("/api/projects", async (req, res) => {
  try {
    const projects = await getProjectsWithStatuses();
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: "failed to load projects" });
  }
});

module.exports = router;
