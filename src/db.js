const sqlite3 = require("sqlite3").verbose();
const { DB_PATH } = require("./config");

const db = new sqlite3.Database(DB_PATH);

function initDb() {
  db.serialize(() => {
    db.run("PRAGMA foreign_keys = ON");
    db.run(
      `CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon TEXT NULL
      )`
    );
    db.run(
      `CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        expected_code INTEGER NOT NULL DEFAULT 200,
        expected_response TEXT NULL,
        match_type TEXT NOT NULL DEFAULT 'exact',
        timeout_ms INTEGER NOT NULL DEFAULT 5000,
        slow_threshold_ms INTEGER NOT NULL DEFAULT 3000,
        icon TEXT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )`
    );
  });

  return migrateColumns();
}

function seedIfEmpty() {
  return new Promise((resolve, reject) => {
    db.get("SELECT COUNT(*) AS count FROM projects", (err, row) => {
      if (err) return reject(err);
      if (row.count > 0) return resolve();
      db.serialize(() => {
        db.run("INSERT INTO projects (name, icon) VALUES (?, ?)", ["project", "🛰️"]);
        db.run("INSERT INTO projects (name, icon) VALUES (?, ?)", ["project-2", "⚙️"]);

        const stmt = db.prepare(
          `INSERT INTO services (project_id, name, url, expected_code, expected_response, match_type, timeout_ms, slow_threshold_ms, icon)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        stmt.run(1, "API", "https://example.com/api/health", 200, null, "exact", 5000, 3000, "🔌");
        stmt.run(1, "Auth", "https://example.com/auth/health", 200, null, "exact", 5000, 3000, "🔐");
        stmt.run(1, "Jobs", "https://example.com/jobs/health", 200, null, "exact", 5000, 3000, "📦");
        stmt.run(1, "DB", "https://example.com/db/health", 200, null, "exact", 5000, 3000, "🗄️");
        stmt.run(2, "Cache", "https://example.com/cache/health", 200, null, "exact", 5000, 3000, "⚡");
        stmt.run(2, "Search", "https://example.com/search/health", 200, null, "exact", 5000, 3000, "🔍");
        stmt.run(2, "Stream", "https://example.com/stream/health", 200, null, "exact", 5000, 3000, "📡");
        stmt.run(2, "Billing", "https://example.com/billing/health", 200, null, "exact", 5000, 3000, "💳");
        stmt.finalize(resolve);
      });
    });
  });
}

async function migrateColumns() {
  await ensureColumn("projects", "icon", "icon TEXT NULL");
  await ensureColumn(
    "services",
    "icon",
    "icon TEXT NULL"
  );
}

async function ensureColumn(table, column, definition) {
  const cols = await dbAll(`PRAGMA table_info(${table})`);
  const has = cols.some((c) => c.name === column);
  if (!has) {
    await dbRun(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  }
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function runCallback(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function getProjects() {
  return dbAll("SELECT id, name, icon FROM projects ORDER BY id ASC");
}

async function getEnabledServices() {
  return dbAll("SELECT * FROM services WHERE enabled = 1 ORDER BY id ASC");
}

async function getServicesByProject(projectId) {
  return dbAll("SELECT * FROM services WHERE project_id = ? ORDER BY id ASC", [
    projectId,
  ]);
}

module.exports = {
  db,
  initDb,
  seedIfEmpty,
  dbAll,
  dbGet,
  dbRun,
  getProjects,
  getEnabledServices,
  getServicesByProject,
};
