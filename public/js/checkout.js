let checkoutCart = [];
let checkoutProducts = [];
let checkoutTotal = 0;

function miniCartRowHTML(product, qty, size) {
  const label = product.name + (size ? ` (size ${size})` : "");
  return `<div class="mini-cart-item"><span>${label} × ${qty}</span><span>${formatPrice(product.price * qty)}</span></div>`;
}

async function loadSummary() {
  checkoutCart = getCart();
  const miniCart = document.getElementById("mini-cart");
  const payBtn = document.getElementById("pay-btn");

  if (!checkoutCart.length) {
    document.getElementById("checkout-layout").innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <h3>Your cart is empty</h3>
        <a class="btn" href="/shop.html" style="margin-top:16px;">Continue shopping</a>
      </div>
    `;
    return;
  }

  try {
    const { products: all } = await fetchJSON("/api/products");
    const ids = checkoutCart.map((i) => i.id);
    checkoutProducts = all.filter((p) => ids.includes(p.id));
  } catch (err) {
    miniCart.innerHTML = `<p>Could not load your cart. ${err.message}</p>`;
    return;
  }

  checkoutTotal = 0;
  const rows = checkoutCart
    .map((item) => {
      const product = checkoutProducts.find((p) => p.id === item.id);
      if (!product) return "";
      checkoutTotal += product.price * item.qty;
      return miniCartRowHTML(product, item.qty, item.size);
    })
    .join("");

  miniCart.innerHTML = rows;
  document.getElementById("checkout-total").textContent = formatPrice(checkoutTotal);
  renderStoreLine();
}

function renderStoreLine() {
  const el = document.getElementById("checkout-store-line");
  if (!el) return;
  const key = getSelectedStore();
  el.innerHTML = key
    ? `Preparing from: <strong>${STORES[key].name}</strong> <button type="button" id="change-store-link" class="store-modal-skip" style="margin:0 0 0 4px;display:inline;">Change</button>`
    : `<button type="button" id="change-store-link" class="store-modal-skip" style="margin:0;">Choose your store</button>`;
  const changeLink = document.getElementById("change-store-link");
  if (changeLink) changeLink.addEventListener("click", () => showStoreModal(false));
}

function showCheckoutError(message) {
  const el = document.getElementById("checkout-error");
  el.textContent = message;
  el.style.display = "block";
}

function hideCheckoutError() {
  document.getElementById("checkout-error").style.display = "none";
}

async function finalizeOrder(reference, customer) {
  try {
    const { order } = await fetchJSON("/api/orders/verify-and-create", {
      method: "POST",
      body: JSON.stringify({ reference, cart: checkoutCart, customer })
    });
    clearCart();
    window.location.href = `/order-confirmation.html?ref=${encodeURIComponent(order.reference)}`;
  } catch (err) {
    showCheckoutError(`Payment went through, but we could not record your order (${err.message}). Please contact the store with reference: ${reference}`);
  }
}

async function handleSubmit(e) {
  e.preventDefault();
  hideCheckoutError();

  if (!checkoutCart.length) return;

  const storeKey = getSelectedStore();
  if (!storeKey) {
    showCheckoutError("Please choose which store should prepare your order first.");
    showStoreModal(false);
    return;
  }

  const customer = {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    notes: document.getElementById("notes").value.trim(),
    store: storeKey,
    storeName: STORES[storeKey].name
  };

  if (!customer.name || !customer.email || !customer.phone || !customer.address) {
    showCheckoutError("Please fill in all required fields.");
    return;
  }

  const config = await loadConfig();
  if (!config.paystackPublicKey || config.paystackPublicKey.includes("xxxx") || !config.paystackPublicKey) {
    showCheckoutError("Online payment isn't set up yet — the store owner needs to add her Paystack public key. Please contact her directly to complete this order.");
    return;
  }

  const payBtn = document.getElementById("pay-btn");
  payBtn.disabled = true;
  payBtn.textContent = "Opening payment...";

  const reference = "spf_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);

  const handler = PaystackPop.setup({
    key: config.paystackPublicKey,
    email: customer.email,
    amount: Math.round(checkoutTotal * 100), // Paystack expects kobo
    currency: config.currency || "NGN",
    ref: reference,
    metadata: {
      custom_fields: [
        { display_name: "Customer Name", variable_name: "customer_name", value: customer.name },
        { display_name: "Phone", variable_name: "phone", value: customer.phone }
      ]
    },
    callback: function (response) {
      payBtn.textContent = "Confirming payment...";
      finalizeOrder(response.reference, customer);
    },
    onClose: function () {
      payBtn.disabled = false;
      payBtn.textContent = "Pay now";
    }
  });

  handler.openIframe();
}

renderHeader("all");
renderFooter();
loadConfig();
loadSummary();
document.getElementById("checkout-form").addEventListener("submit", handleSubmit);
