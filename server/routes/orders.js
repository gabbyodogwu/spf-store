const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { ordersDb, productsDb } = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// POST /api/orders/verify-and-create
// Called by the checkout page after Paystack's popup reports success.
// We re-check the payment with Paystack's servers before trusting it —
// never trust a "payment successful" message from the browser alone.
router.post("/verify-and-create", async (req, res) => {
  const { reference, cart, customer } = req.body;

  if (!reference || !Array.isArray(cart) || cart.length === 0 || !customer) {
    return res.status(400).json({ error: "Missing order details." });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  let verified = false;
  let verificationNote = "";

  if (!secretKey || secretKey.includes("xxxx")) {
    // Paystack keys haven't been added yet. We still record the order so
    // testing/development can continue, but flag it clearly for the admin.
    verificationNote = "Paystack secret key not configured — payment was NOT verified server-side.";
  } else {
    try {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${secretKey}` } }
      );
      const verifyData = await verifyRes.json();

      if (verifyData?.data?.status === "success") {
        verified = true;
      } else {
        return res.status(402).json({ error: "Payment could not be verified. Please contact support." });
      }
    } catch (err) {
      return res.status(502).json({ error: "Could not reach Paystack to verify payment. Please try again." });
    }
  }

  // Recalculate total from stored product prices, never trust client-sent totals.
  const products = productsDb.get("products").value();
  let total = 0;
  const lineItems = [];

  for (const item of cart) {
    const product = products.find((p) => p.id === item.id);
    if (!product) continue;
    const qty = Math.max(1, Number(item.qty) || 1);
    total += product.price * qty;
    lineItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty,
      size: item.size || null
    });

    // Reduce stock, never below zero.
    const newStock = Math.max(0, product.stock - qty);
    productsDb.get("products").find({ id: product.id }).assign({ stock: newStock }).write();
  }

  const order = {
    id: uuidv4(),
    reference,
    verified,
    verificationNote,
    status: verified ? "paid" : "pending-verification",
    customer: {
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      notes: customer.notes || ""
    },
    store: customer.store || "",
    storeName: customer.storeName || "",
    items: lineItems,
    total,
    createdAt: new Date().toISOString()
  };

  ordersDb.get("orders").push(order).write();
  res.status(201).json({ order });
});

// GET /api/orders — admin only
router.get("/", requireAdmin, (req, res) => {
  const orders = [...ordersDb.get("orders").value()].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json({ orders });
});

// PUT /api/orders/:id — admin only, update status (e.g. mark as shipped)
router.put("/:id", requireAdmin, (req, res) => {
  const existing = ordersDb.get("orders").find({ id: req.params.id }).value();
  if (!existing) return res.status(404).json({ error: "Order not found." });

  const { status } = req.body;
  ordersDb.get("orders").find({ id: req.params.id }).assign({ status }).write();
  res.json({ success: true });
});

module.exports = router;
