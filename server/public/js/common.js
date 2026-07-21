// Shared utilities used across every storefront page.
const CART_KEY = "spf_cart";
const STORE_KEY = "spf_selected_store";
let SITE_CONFIG = { paystackPublicKey: "", currency: "NGN", storeName: "Sophie's Place Fashion" };

const STORES = {
  "ikeja": { name: "Ikeja Store", note: "Ikeja, Lagos" },
  "lagos-island": { name: "Lagos Island Store", note: "Lagos Island, Lagos" }
};

async function loadConfig() {
  try {
    const res = await fetch("/api/config");
    SITE_CONFIG = await res.json();
  } catch (err) {
    console.warn("Could not load site config", err);
  }
  return SITE_CONFIG;
}

function formatPrice(amount) {
  return "₦" + Number(amount || 0).toLocaleString("en-NG");
}

// ---------- Cart (stored in localStorage as [{id, qty, size?}]) ----------
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (err) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

// Two line items are "the same" if they're the same product AND the same size
// (a size-40 pair and a size-42 pair of the same shoe are separate lines).
function sameLine(item, id, size) {
  return item.id === id && (item.size || null) === (size || null);
}

function addToCart(id, qty = 1, size = null) {
  const cart = getCart();
  const existing = cart.find((i) => sameLine(i, id, size));
  if (existing) {
    existing.qty += qty;
  } else {
    const entry = { id, qty };
    if (size) entry.size = size;
    cart.push(entry);
  }
  saveCart(cart);
}

function updateCartQty(id, qty, size = null) {
  let cart = getCart();
  if (qty <= 0) {
    cart = cart.filter((i) => !sameLine(i, id, size));
  } else {
    const item = cart.find((i) => sameLine(i, id, size));
    if (item) item.qty = qty;
  }
  saveCart(cart);
}

function removeFromCart(id, size = null) {
  const cart = getCart().filter((i) => !sameLine(i, id, size));
  saveCart(cart);
}

function clearCart() {
  saveCart([]);
}

function cartCount() {
  return getCart().reduce((sum, i) => sum + i.qty, 0);
}

function updateCartBadge() {
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    const count = cartCount();
    el.textContent = count;
    el.style.display = count > 0 ? "flex" : "none";
  });
}

// ---------- Store selection (Ikeja / Lagos Island) ----------
function getSelectedStore() {
  const key = localStorage.getItem(STORE_KEY);
  return STORES[key] ? key : null;
}

function setSelectedStore(key) {
  if (!STORES[key]) return;
  localStorage.setItem(STORE_KEY, key);
  renderStorePill();
  closeStoreModal();
  if (typeof renderStoreLine === "function") renderStoreLine();
}

function closeStoreModal() {
  const overlay = document.getElementById("store-modal");
  if (overlay) overlay.classList.remove("open");
}

function storeOptionHTML(key) {
  const s = STORES[key];
  return `
    <button type="button" class="store-option" data-store="${key}">
      <span class="store-option-name">${s.name}</span>
      <span class="store-option-note">${s.note}</span>
    </button>
  `;
}

function showStoreModal(forced) {
  let overlay = document.getElementById("store-modal");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "modal-overlay store-modal-overlay";
    overlay.id = "store-modal";
    overlay.innerHTML = `
      <div class="modal store-modal">
        <p class="eyebrow">Welcome</p>
        <h2>Which store are you shopping from?</h2>
        <p class="store-modal-sub">Pick a store so we can prepare your order from the right location.</p>
        <div class="store-picker">
          ${storeOptionHTML("ikeja")}
          ${storeOptionHTML("lagos-island")}
        </div>
        <button type="button" class="store-modal-skip" id="store-modal-skip">I'll choose later</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelectorAll(".store-option").forEach((btn) => {
      btn.addEventListener("click", () => setSelectedStore(btn.dataset.store));
    });
    const skipBtn = overlay.querySelector("#store-modal-skip");
    if (skipBtn) skipBtn.addEventListener("click", () => overlay.classList.remove("open"));
  }
  const skipBtnEl = overlay.querySelector("#store-modal-skip");
  if (skipBtnEl) skipBtnEl.style.display = forced ? "none" : "inline-block";
  overlay.classList.add("open");
}

function renderStorePill() {
  document.querySelectorAll("[data-store-pill]").forEach((el) => {
    const key = getSelectedStore();
    el.textContent = key ? STORES[key].name : "Choose a store";
    el.classList.toggle("unset", !key);
  });
}

function initStoreSelector() {
  renderStorePill();
  document.querySelectorAll("[data-store-pill]").forEach((el) => {
    el.addEventListener("click", () => showStoreModal(false));
  });
  if (!getSelectedStore()) {
    // First visit — ask before they browse further.
    setTimeout(() => showStoreModal(true), 300);
  }
}


function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

// ---------- Header / Footer injection ----------
function renderHeader(activeCategory) {
  const mount = document.getElementById("site-header");
  if (!mount) return;

  const categories = [
    { key: "bags", label: "Bags" },
    { key: "shoes", label: "Shoes" },
    { key: "sunglasses", label: "Sunglasses" },
    { key: "accessories", label: "Accessories" }
  ];

  const navLinks = categories
    .map(
      (c) =>
        `<a href="/shop.html?category=${c.key}" class="${activeCategory === c.key ? "active" : ""}">${c.label}</a>`
    )
    .join("");

  mount.innerHTML = `
    <div class="header-inner">
      <a href="/index.html" class="brand">
        <img src="/assets/logo.png" alt="Sophie's Place Fashion logo">
        <span class="brand-word">Sophie's Place<span>Fashion</span></span>
      </a>
      <nav class="main-nav">
        <a href="/shop.html" class="${activeCategory === "all" ? "active" : ""}">All</a>
        ${navLinks}
      </nav>
      <div class="header-actions">
        <button class="store-pill" data-store-pill aria-label="Choose your store"></button>
        <button class="icon-btn" id="search-toggle" aria-label="Search">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        </button>
        <a class="icon-btn" href="/cart.html" aria-label="Cart">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 2H2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>
          <span class="cart-badge" data-cart-count>0</span>
        </a>
        <button class="nav-toggle" id="mobile-nav-open" aria-label="Open menu">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
      </div>
    </div>
    <div class="mobile-nav" id="mobile-nav">
      <div class="mobile-nav-panel">
        <button class="mobile-nav-close" id="mobile-nav-close" aria-label="Close menu">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
        <a href="/shop.html">All</a>
        ${navLinks}
        <a href="/cart.html">Cart</a>
      </div>
    </div>
  `;

  const openBtn = document.getElementById("mobile-nav-open");
  const closeBtn = document.getElementById("mobile-nav-close");
  const panel = document.getElementById("mobile-nav");
  if (openBtn) openBtn.addEventListener("click", () => panel.classList.add("open"));
  if (closeBtn) closeBtn.addEventListener("click", () => panel.classList.remove("open"));
  if (panel) panel.addEventListener("click", (e) => { if (e.target === panel) panel.classList.remove("open"); });

  const searchToggle = document.getElementById("search-toggle");
  if (searchToggle) searchToggle.addEventListener("click", () => { window.location.href = "/shop.html#search"; });

  updateCartBadge();
  initStoreSelector();
}

function renderFooter() {
  const mount = document.getElementById("site-footer");
  if (!mount) return;
  mount.innerHTML = `
    <div class="footer-inner">
      <div>
        <div class="footer-brand">
          <img src="/assets/logo.png" alt="Sophie's Place Fashion logo">
        </div>
        <p style="max-width:32ch;color:var(--muted);font-size:14px;">Considered pieces for everyday elegance — bags, shoes, sunglasses and accessories.</p>
      </div>
      <div class="footer-col">
        <h4>Shop</h4>
        <a href="/shop.html?category=bags">Bags</a>
        <a href="/shop.html?category=shoes">Shoes</a>
        <a href="/shop.html?category=sunglasses">Sunglasses</a>
        <a href="/shop.html?category=accessories">Accessories</a>
      </div>
      <div class="footer-col">
        <h4>Help</h4>
        <a href="/cart.html">Your cart</a>
        <a href="/admin/login.html">Store admin</a>
      </div>
    </div>
    <div class="footer-bottom">&copy; ${new Date().getFullYear()} Sophie's Place Fashion. All rights reserved.</div>
  `;
}

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartBadge();
});
