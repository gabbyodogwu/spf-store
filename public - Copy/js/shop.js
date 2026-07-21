const catLabels = { all: "All pieces", bags: "Bags", shoes: "Shoes", sunglasses: "Sunglasses", accessories: "Accessories" };

function productCardHTML(p) {
  const img = (p.images && p.images[0]) || "/assets/placeholder.png";
  const outOfStock = p.stock <= 0;
  return `
    <a class="product-card" href="/product.html?id=${p.id}">
      <div class="product-thumb">
        ${outOfStock ? '<span class="stock-flag">Sold out</span>' : ""}
        <img src="${img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="product-cat">${p.category}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-price">${formatPrice(p.price)}</div>
    </a>
  `;
}

function getParams() {
  return new URLSearchParams(window.location.search);
}

async function loadProducts() {
  const params = getParams();
  const category = params.get("category") || "all";
  const search = params.get("search") || "";

  document.getElementById("page-eyebrow").textContent = search ? "Search results" : "Shop";
  document.getElementById("page-title").textContent = search ? `Results for "${search}"` : (catLabels[category] || "Shop");

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.cat === category && !search);
  });

  const grid = document.getElementById("product-grid");
  grid.innerHTML = `<div class="product-thumb skeleton"></div><div class="product-thumb skeleton"></div><div class="product-thumb skeleton"></div><div class="product-thumb skeleton"></div>`;

  const query = new URLSearchParams();
  if (category !== "all") query.set("category", category);
  if (search) query.set("search", search);

  try {
    const { products } = await fetchJSON(`/api/products?${query.toString()}`);
    if (!products.length) {
      grid.innerHTML = `<div class="empty-state"><h3>Nothing here yet</h3><p>Try another category or check back soon.</p></div>`;
      return;
    }
    grid.innerHTML = products.map(productCardHTML).join("");
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><h3>Could not load products</h3><p>${err.message}</p></div>`;
  }
}

renderHeader((getParams().get("category")) || "all");
renderFooter();
loadProducts();

const searchInput = document.getElementById("search-input");
searchInput.value = getParams().get("search") || "";
let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const params = getParams();
    if (searchInput.value.trim()) {
      params.set("search", searchInput.value.trim());
      params.delete("category");
    } else {
      params.delete("search");
    }
    window.history.replaceState({}, "", `/shop.html?${params.toString()}`);
    loadProducts();
  }, 350);
});

if (window.location.hash === "#search") {
  setTimeout(() => searchInput.focus(), 100);
}
