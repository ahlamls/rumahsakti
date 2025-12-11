const express = require("express");
const { withAuth } = require("../auth");
const { clearStatus } = require("../status");
const { dbAll, dbRun } = require("../db");

const router = express.Router();

router.use(withAuth);

router.get("/projects", async (req, res) => {
  try {
    const projects = await dbAll("SELECT * FROM projects ORDER BY id ASC");
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: "failed to load projects" });
  }
});

router.post("/projects", async (req, res) => {
  const { name, icon = null } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  try {
    const result = await dbRun("INSERT INTO projects (name, icon) VALUES (?, ?)", [
      name,
      icon,
    ]);
    res.json({ id: result.lastID, name, icon });
  } catch (err) {
    res.status(500).json({ error: "failed to create project" });
  }
});

router.put("/projects/:id", async (req, res) => {
  const { name, icon } = req.body;
  const id = req.params.id;
  if (!name) return res.status(400).json({ error: "name required" });
  try {
    await dbRun("UPDATE projects SET name = ?, icon = ? WHERE id = ?", [name, icon, id]);
    res.json({ id, name, icon });
  } catch (err) {
    res.status(500).json({ error: "failed to update project" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  const id = req.params.id;
  try {
    await dbRun("DELETE FROM projects WHERE id = ?", [id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "failed to delete project" });
  }
});

router.get("/projects/:projectId/services", async (req, res) => {
  const projectId = req.params.projectId;
  try {
    const services = await dbAll(
      "SELECT * FROM services WHERE project_id = ? ORDER BY id ASC",
      [projectId]
    );
    res.json({ services });
  } catch (err) {
    res.status(500).json({ error: "failed to load services" });
  }
});

router.post("/projects/:projectId/services", async (req, res) => {
  const projectId = req.params.projectId;
  const {
    name,
    url,
    expected_code = 200,
    expected_response = null,
    match_type = "exact",
    timeout_ms = 5000,
    slow_threshold_ms = 3000,
    icon = null,
    enabled = 1,
  } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: "name and url required" });
  }
  try {
    const result = await dbRun(
      `INSERT INTO services (project_id, name, url, expected_code, expected_response, match_type, timeout_ms, slow_threshold_ms, icon, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        name,
        url,
        expected_code,
        expected_response,
        match_type,
        timeout_ms,
        slow_threshold_ms,
        icon,
        enabled ? 1 : 0,
      ]
    );
    res.json({ id: result.lastID });
  } catch (err) {
    res.status(500).json({ error: "failed to create service" });
  }
});

router.put("/services/:id", async (req, res) => {
  const id = req.params.id;
  const {
    name,
    url,
    expected_code,
    expected_response,
    match_type,
    timeout_ms,
    slow_threshold_ms,
    icon,
    enabled,
  } = req.body;
  const fields = [];
  const values = [];
  const addField = (key, val) => {
    if (val !== undefined) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
  };
  addField("name", name);
  addField("url", url);
  addField("expected_code", expected_code);
  addField("expected_response", expected_response);
  addField("match_type", match_type);
  addField("timeout_ms", timeout_ms);
  addField("slow_threshold_ms", slow_threshold_ms);
  addField("icon", icon);
  if (enabled !== undefined) {
    fields.push("enabled = ?");
    values.push(enabled ? 1 : 0);
  }
  if (!fields.length) {
    return res.status(400).json({ error: "no fields to update" });
  }
  values.push(id);
  try {
    await dbRun(`UPDATE services SET ${fields.join(", ")} WHERE id = ?`, values);
    clearStatus(id);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: "failed to update service" });
  }
});

router.delete("/services/:id", async (req, res) => {
  const id = req.params.id;
  try {
    await dbRun("DELETE FROM services WHERE id = ?", [id]);
    clearStatus(id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "failed to delete service" });
  }
});

module.exports = router;
