require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const path = require("path");

const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Uploaded product photos
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Public config the frontend needs (safe to expose — public key only)
app.get("/api/config", (req, res) => {
  res.json({
    paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || "",
    currency: "NGN",
    storeName: "Sophie's Place Fashion"
  });
});

app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

// Serve the frontend
app.use(express.static(path.join(__dirname, "..", "public")));

// Fallback 404 for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

app.listen(PORT, () => {
  console.log(`Sophie's Place Fashion server running at http://localhost:${PORT}`);
});
