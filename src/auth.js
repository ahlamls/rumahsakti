const { ADMIN_PASSWORD } = require("./config");

function withAuth(req, res, next) {
  const supplied =
    req.headers["x-admin-password"] ||
    (req.headers.authorization || "").replace("Bearer ", "");
  if (supplied && supplied === ADMIN_PASSWORD) {
    return next();
  }
  res.status(401).json({ error: "unauthorized" });
}

module.exports = { withAuth };
