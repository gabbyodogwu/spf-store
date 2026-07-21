const express = require("express");
const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { productsDb } = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// --- Image upload setup ---
// Lets the admin upload a photo from her computer instead of pasting a link.
// Files are saved to server/uploads and served at /uploads/<filename>.
const storage = multer.diskStorage({
  destination: path.join(__dirname, "..", "uploads"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${uuidv4()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed."));
    }
    cb(null, true);
  }
});

// GET /api/products — public. Supports ?category=bags&search=tote&featured=true
router.get("/", (req, res) => {
  const { category, search, featured } = req.query;
  let products = productsDb.get("products").value();

  if (category && category !== "all") {
    products = products.filter((p) => p.category === category);
  }
  if (featured === "true") {
    products = products.filter((p) => p.featured);
  }
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  products = [...products].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  res.json({ products });
});

// GET /api/products/:id — public
router.get("/:id", (req, res) => {
  const product = productsDb.get("products").find({ id: req.params.id }).value();
  if (!product) return res.status(404).json({ error: "Product not found." });
  res.json({ product });
});

// POST /api/products/upload-image — admin only
router.post("/upload-image", requireAdmin, upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image was uploaded." });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// POST /api/products — admin only, create
router.post("/", requireAdmin, (req, res) => {
  const { name, category, price, stock, description, images, featured } = req.body;

  if (!name || !category || price === undefined) {
    return res.status(400).json({ error: "Name, category and price are required." });
  }

  const allowedCategories = ["bags", "shoes", "sunglasses", "accessories"];
  if (!allowedCategories.includes(category)) {
    return res.status(400).json({ error: "Category must be bags, shoes, sunglasses or accessories." });
  }

  const product = {
    id: uuidv4(),
    name,
    category,
    price: Number(price),
    stock: Number(stock) || 0,
    description: description || "",
    images: Array.isArray(images) && images.length ? images : ["/assets/placeholder.png"],
    featured: !!featured,
    createdAt: new Date().toISOString()
  };

  productsDb.get("products").push(product).write();
  res.status(201).json({ product });
});

// PUT /api/products/:id — admin only, update
router.put("/:id", requireAdmin, (req, res) => {
  const existing = productsDb.get("products").find({ id: req.params.id }).value();
  if (!existing) return res.status(404).json({ error: "Product not found." });

  const { name, category, price, stock, description, images, featured } = req.body;

  const updated = {
    ...existing,
    ...(name !== undefined && { name }),
    ...(category !== undefined && { category }),
    ...(price !== undefined && { price: Number(price) }),
    ...(stock !== undefined && { stock: Number(stock) }),
    ...(description !== undefined && { description }),
    ...(images !== undefined && { images }),
    ...(featured !== undefined && { featured: !!featured })
  };

  productsDb.get("products").find({ id: req.params.id }).assign(updated).write();
  res.json({ product: updated });
});

// DELETE /api/products/:id — admin only
router.delete("/:id", requireAdmin, (req, res) => {
  const existing = productsDb.get("products").find({ id: req.params.id }).value();
  if (!existing) return res.status(404).json({ error: "Product not found." });

  productsDb.get("products").remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
