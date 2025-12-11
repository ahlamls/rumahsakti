const path = require("path");
const express = require("express");
const { PORT, HOST } = require("./config");
const { initDb, seedIfEmpty } = require("./db");
const publicRoutes = require("./routes/public");
const adminRoutes = require("./routes/admin");
const { startScheduler } = require("./status");

async function bootstrap() {
  await initDb();
  await seedIfEmpty();

  const app = express();

  app.use(express.json());
  const publicDir = path.join(__dirname, "..", "public");
  app.use(express.static(publicDir));

  app.use(publicRoutes);
  app.use("/api/admin", adminRoutes);

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "server error" });
  });

  app.listen(PORT, HOST, () => {
    console.log(`rumahsakti running on http://${HOST}:${PORT}`);
  });

  startScheduler();
}

bootstrap().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
