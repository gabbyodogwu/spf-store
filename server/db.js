// Simple file-based database. Good for a small store — no separate database
// server to install or maintain. Data lives in server/data/*.json.
const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");

const productsAdapter = new FileSync(path.join(__dirname, "data", "products.json"));
const ordersAdapter = new FileSync(path.join(__dirname, "data", "orders.json"));

const productsDb = low(productsAdapter);
const ordersDb = low(ordersAdapter);

productsDb.defaults({ products: [] }).write();
ordersDb.defaults({ orders: [] }).write();

module.exports = { productsDb, ordersDb };
