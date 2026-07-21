function getProductId() {
  return new URLSearchParams(window.location.search).get("id");
}

const SHOE_SIZES = [38, 39, 40, 41, 42, 43, 44, 45];

let currentProduct = null;
let qty = 1;
let selectedSize = null;

function renderQty() {
  const el = document.getElementById("qty-value");
  if (el) el.textContent = qty;
}

function sizeSelectorHTML() {
  return `
    <div class="size-row">
      <label class="size-row-label">Select size (UK/EU)</label>
      <div class="size-grid" id="size-grid">
        ${SHOE_SIZES.map((s) => `<button type="button" class="size-chip" data-size="${s}">${s}</button>`).join("")}
      </div>
      <p class="size-hint" id="size-hint">Choose a size to add this to your cart.</p>
    </div>
  `;
}

function relatedCardHTML(p) {
  const img = (p.images && p.images[0]) || "/assets/placeholder.png";
  return `
    <a class="product-card" href="/product.html?id=${p.id}">
      <div class="product-thumb"><img src="${img}" alt="${p.name}" loading="lazy"></div>
      <div class="product-cat">${p.category}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-price">${formatPrice(p.price)}</div>
    </a>
  `;
}

async function loadProduct() {
  const id = getProductId();
  const root = document.getElementById("product-root");
  if (!id) {
    root.innerHTML = `<div class="empty-state"><h3>Product not found</h3><a class="btn" href="/shop.html">Back to shop</a></div>`;
    return;
  }

  try {
    const { product } = await fetchJSON(`/api/products/${id}`);
    currentProduct = product;
    const img = (product.images && product.images[0]) || "/assets/placeholder.png";
    const outOfStock = product.stock <= 0;
    const lowStock = !outOfStock && product.stock <= 3;

    document.title = `${product.name} — Sophie's Place Fashion`;

    root.innerHTML = `
      <div class="product-detail">
        <div class="pd-gallery"><img src="${img}" alt="${product.name}"></div>
        <div class="pd-info">
          <span class="eyebrow">${product.category}</span>
          <h1>${product.name}</h1>
          <div class="pd-price">${formatPrice(product.price)}</div>
          <p class="pd-desc">${product.description}</p>
          <p class="pd-stock ${lowStock ? "low" : ""}">
            ${outOfStock ? "Currently out of stock" : lowStock ? `Only ${product.stock} left` : "In stock"}
          </p>
          ${product.category === "shoes" && !outOfStock ? sizeSelectorHTML() : ""}
          <div class="qty-row">
            <div class="qty-control">
              <button id="qty-minus" aria-label="Decrease quantity">&minus;</button>
              <span id="qty-value">1</span>
              <button id="qty-plus" aria-label="Increase quantity">&plus;</button>
            </div>
          </div>
          <div class="pd-actions">
            <button class="btn btn-block" id="add-to-cart" ${outOfStock ? "disabled" : ""}>
              ${outOfStock ? "Out of stock" : "Add to cart"}
            </button>
          </div>
          <div class="pd-meta">Free pickup available &middot; Nationwide delivery &middot; Secure checkout via Paystack</div>
        </div>
      </div>
    `;

    document.getElementById("qty-minus").addEventListener("click", () => { if (qty > 1) { qty--; renderQty(); } });
    document.getElementById("qty-plus").addEventListener("click", () => { if (qty < product.stock) { qty++; renderQty(); } });

    if (product.category === "shoes" && !outOfStock) {
      document.querySelectorAll("#size-grid .size-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          selectedSize = chip.dataset.size;
          document.querySelectorAll("#size-grid .size-chip").forEach((c) => c.classList.toggle("selected", c === chip));
          document.getElementById("size-hint").textContent = `Size ${selectedSize} selected`;
        });
      });
    }

    document.getElementById("add-to-cart").addEventListener("click", () => {
      if (product.category === "shoes" && !selectedSize) {
        document.getElementById("size-hint").textContent = "Please select a size before adding to cart.";
        document.getElementById("size-hint").style.color = "#B3261E";
        return;
      }
      addToCart(product.id, qty, selectedSize);
      showToast(selectedSize ? `Added ${qty} × ${product.name} (size ${selectedSize}) to your cart` : `Added ${qty} × ${product.name} to your cart`);
    });

    loadRelated(product);
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><h3>Product not found</h3><p>${err.message}</p><a class="btn" href="/shop.html">Back to shop</a></div>`;
  }
}

async function loadRelated(product) {
  const grid = document.getElementById("related-grid");
  try {
    const { products } = await fetchJSON(`/api/products?category=${product.category}`);
    const items = products.filter((p) => p.id !== product.id).slice(0, 4);
    grid.innerHTML = items.length
      ? items.map(relatedCardHTML).join("")
      : `<div class="empty-state"><p>More pieces coming soon.</p></div>`;
  } catch (err) {
    grid.innerHTML = "";
  }
}

renderHeader("all");
renderFooter();
loadProduct();
