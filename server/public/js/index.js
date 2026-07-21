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

async function loadFeatured() {
  const grid = document.getElementById("featured-grid");
  try {
    const { products } = await fetchJSON("/api/products?featured=true");
    const items = products.slice(0, 8);
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state"><h3>New pieces coming soon</h3><p>Check back shortly.</p></div>`;
      return;
    }
    grid.innerHTML = items.map(productCardHTML).join("");
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><h3>Could not load products</h3><p>${err.message}</p></div>`;
  }
}

renderHeader("all");
renderFooter();
loadFeatured();
