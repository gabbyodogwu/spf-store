const express = require("express");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// POST /api/admin/login
router.post("/login", (req, res) => {
  const { username, password } = req.body;

  const validUsername = process.env.ADMIN_USERNAME || "admin";
  const validPassword = process.env.ADMIN_PASSWORD || "changeme123";

  if (username !== validUsername || password !== validPassword) {
    return res.status(401).json({ error: "Incorrect username or password." });
  }

  const token = jwt.sign({ role: "admin", username }, JWT_SECRET, { expiresIn: "12h" });

  res.cookie("spf_admin_token", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 12 * 60 * 60 * 1000
  });

  res.json({ success: true, username });
});

// POST /api/admin/logout
router.post("/logout", (req, res) => {
  res.clearCookie("spf_admin_token");
  res.json({ success: true });
});

// GET /api/admin/me — used by the dashboard to check if still signed in
router.get("/me", requireAdmin, (req, res) => {
  res.json({ username: req.admin.username });
});

module.exports = router;
