async function loadCart() {
  const cart = getCart();
  const itemsMount = document.getElementById("cart-items");
  const checkoutBtn = document.getElementById("checkout-btn");

  if (!cart.length) {
    document.getElementById("cart-layout").innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <h3>Your cart is empty</h3>
        <p>Browse the shop and add something you love.</p>
        <a class="btn" href="/shop.html" style="margin-top:16px;">Continue shopping</a>
      </div>
    `;
    return;
  }

  let products = [];
  try {
    const ids = cart.map((i) => i.id);
    const { products: all } = await fetchJSON("/api/products");
    products = all.filter((p) => ids.includes(p.id));
  } catch (err) {
    itemsMount.innerHTML = `<div class="empty-state"><h3>Could not load your cart</h3><p>${err.message}</p></div>`;
    return;
  }

  let subtotal = 0;
  const rows = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.id);
      if (!product) return "";
      const qty = Math.min(item.qty, product.stock || item.qty);
      const lineTotal = product.price * qty;
      subtotal += lineTotal;
      const img = (product.images && product.images[0]) || "/assets/placeholder.png";
      return `
        <div class="cart-item" data-id="${product.id}" data-size="${item.size || ""}">
          <img src="${img}" alt="${product.name}">
          <div>
            <div class="cart-item-name">${product.name}</div>
            <div class="cart-item-cat">${product.category}${item.size ? ` &middot; Size ${item.size}` : ""}</div>
            <div class="qty-control">
              <button class="cart-qty-minus" aria-label="Decrease quantity">&minus;</button>
              <span>${qty}</span>
              <button class="cart-qty-plus" aria-label="Increase quantity">&plus;</button>
            </div>
          </div>
          <div class="cart-item-right">
            <div class="cart-item-price">${formatPrice(lineTotal)}</div>
            <button class="cart-item-remove">Remove</button>
          </div>
        </div>
      `;
    })
    .join("");

  itemsMount.innerHTML = rows || `<div class="empty-state"><h3>Your cart is empty</h3></div>`;
  document.getElementById("sum-subtotal").textContent = formatPrice(subtotal);
  document.getElementById("sum-total").textContent = formatPrice(subtotal);

  itemsMount.querySelectorAll(".cart-item").forEach((row) => {
    const id = row.dataset.id;
    const size = row.dataset.size || null;
    const item = cart.find((i) => i.id === id && (i.size || null) === size);
    row.querySelector(".cart-qty-minus").addEventListener("click", () => {
      updateCartQty(id, Math.max(0, item.qty - 1), size);
      loadCart();
    });
    row.querySelector(".cart-qty-plus").addEventListener("click", () => {
      const product = products.find((p) => p.id === id);
      if (product && item.qty >= product.stock) {
        showToast("No more stock available for this item.");
        return;
      }
      updateCartQty(id, item.qty + 1, size);
      loadCart();
    });
    row.querySelector(".cart-item-remove").addEventListener("click", () => {
      removeFromCart(id, size);
      loadCart();
    });
  });
}

renderHeader("all");
renderFooter();
loadCart();
