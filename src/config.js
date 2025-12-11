const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  PORT: process.env.PORT || 21337,
  HOST: process.env.HOST || "0.0.0.0",
  POLL_INTERVAL_MS: Number(process.env.POLL_INTERVAL_MS || 10000),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "RoemahSakt!1337",
  DB_PATH: process.env.DB_PATH || path.join(__dirname, "..", "data.sqlite"),
};
