function formatPrice(amount) {
  return "₦" + Number(amount || 0).toLocaleString("en-NG");
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    credentials: "include",
    headers: options.body instanceof FormData ? {} : { "Content-Type": "application/json" },
    ...options
  });
  if (res.status === 401) {
    window.location.href = "/admin/login.html";
    throw new Error("Not signed in");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

let allProducts = [];
let allOrders = [];
let pendingUploadedImageUrl = null;
let deletingProductId = null;

// ---------- Auth guard ----------
async function checkAuth() {
  try {
    await api("/api/admin/me");
  } catch (err) {
    window.location.href = "/admin/login.html";
  }
}

document.getElementById("logout-link").addEventListener("click", async (e) => {
  e.preventDefault();
  await api("/api/admin/logout", { method: "POST" });
  window.location.href = "/admin/login.html";
});

// ---------- Tab switching ----------
document.querySelectorAll(".side-link[data-view]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    document.querySelectorAll(".side-link[data-view]").forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    const view = link.dataset.view;
    document.getElementById("view-products").style.display = view === "products" ? "block" : "none";
    document.getElementById("view-orders").style.display = view === "orders" ? "block" : "none";
    if (view === "orders") loadOrders();
  });
});

// ---------- Stats ----------
function renderStats() {
  const total = allProducts.length;
  const lowStock = allProducts.filter((p) => p.stock > 0 && p.stock <= 3).length;
  const outOfStock = allProducts.filter((p) => p.stock <= 0).length;
  const revenue = allOrders.reduce((sum, o) => sum + (o.status !== "cancelled" ? o.total : 0), 0);

  document.getElementById("stats-row").innerHTML = `
    <div class="stat-card"><div class="num">${total}</div><div class="label">Total products</div></div>
    <div class="stat-card"><div class="num">${lowStock}</div><div class="label">Low stock</div></div>
    <div class="stat-card"><div class="num">${outOfStock}</div><div class="label">Out of stock</div></div>
    <div class="stat-card"><div class="num">${formatPrice(revenue)}</div><div class="label">Total revenue</div></div>
  `;
}

// ---------- Products table ----------
function productRowHTML(p) {
  const img = (p.images && p.images[0]) || "/assets/placeholder.png";
  let statusBadge = '<span class="badge badge-green">In stock</span>';
  if (p.stock <= 0) statusBadge = '<span class="badge badge-red">Out of stock</span>';
  else if (p.stock <= 3) statusBadge = '<span class="badge badge-gray">Low stock</span>';

  return `
    <tr data-id="${p.id}">
      <td>
        <div class="prod-thumb-cell">
          <img src="${img}" alt="${p.name}">
          <div>
            <div>${p.name}</div>
            ${p.featured ? '<span class="badge badge-gray" style="margin-top:4px;">Featured</span>' : ""}
          </div>
        </div>
      </td>
      <td style="text-transform:capitalize;">${p.category}</td>
      <td>${formatPrice(p.price)}</td>
      <td>${p.stock}</td>
      <td>${statusBadge}</td>
      <td>
        <div class="row-actions">
          <button class="icon-action edit-btn">Edit</button>
          <button class="icon-action delete-btn">Delete</button>
        </div>
      </td>
    </tr>
  `;
}

async function loadProducts() {
  const tbody = document.getElementById("products-tbody");
  try {
    const { products } = await api("/api/products");
    allProducts = products;
    renderProductsTable(allProducts);
    renderStats();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">Could not load products: ${err.message}</td></tr>`;
  }
}

function renderProductsTable(products) {
  const tbody = document.getElementById("products-tbody");
  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">No products yet. Click "Add product" to get started.</td></tr>`;
    return;
  }
  tbody.innerHTML = products.map(productRowHTML).join("");

  tbody.querySelectorAll("tr").forEach((row) => {
    const id = row.dataset.id;
    row.querySelector(".edit-btn").addEventListener("click", () => openProductModal(id));
    row.querySelector(".delete-btn").addEventListener("click", () => openDeleteModal(id));
  });
}

document.getElementById("product-search").addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase();
  const filtered = allProducts.filter(
    (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
  renderProductsTable(filtered);
});

// ---------- Product modal ----------
const productModal = document.getElementById("product-modal");
const productForm = document.getElementById("product-form");

function resetProductForm() {
  productForm.reset();
  document.getElementById("pf-id").value = "";
  document.getElementById("modal-title").textContent = "Add product";
  document.getElementById("image-preview-row").innerHTML = "";
  document.getElementById("product-form-error").style.display = "none";
  pendingUploadedImageUrl = null;
}

function openProductModal(id) {
  resetProductForm();
  if (id) {
    const p = allProducts.find((x) => x.id === id);
    if (!p) return;
    document.getElementById("modal-title").textContent = "Edit product";
    document.getElementById("pf-id").value = p.id;
    document.getElementById("pf-name").value = p.name;
    document.getElementById("pf-category").value = p.category;
    document.getElementById("pf-price").value = p.price;
    document.getElementById("pf-stock").value = p.stock;
    document.getElementById("pf-description").value = p.description;
    document.getElementById("pf-featured").checked = !!p.featured;
    pendingUploadedImageUrl = (p.images && p.images[0]) || null;
    renderImagePreview(pendingUploadedImageUrl);
  }
  productModal.classList.add("open");
}

function renderImagePreview(url) {
  const row = document.getElementById("image-preview-row");
  row.innerHTML = url ? `<img src="${url}" alt="Preview">` : "";
}

document.getElementById("new-product-btn").addEventListener("click", () => openProductModal(null));
document.getElementById("modal-cancel").addEventListener("click", () => productModal.classList.remove("open"));
productModal.addEventListener("click", (e) => { if (e.target === productModal) productModal.classList.remove("open"); });

document.getElementById("pf-image-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append("image", file);
  try {
    const { url } = await api("/api/products/upload-image", { method: "POST", body: formData });
    pendingUploadedImageUrl = url;
    document.getElementById("pf-image-url").value = "";
    renderImagePreview(url);
  } catch (err) {
    alert("Could not upload image: " + err.message);
  }
});

document.getElementById("pf-image-url").addEventListener("input", (e) => {
  const val = e.target.value.trim();
  if (val) {
    pendingUploadedImageUrl = val;
    renderImagePreview(val);
  }
});

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("product-form-error");
  errorEl.style.display = "none";

  const id = document.getElementById("pf-id").value;
  const payload = {
    name: document.getElementById("pf-name").value.trim(),
    category: document.getElementById("pf-category").value,
    price: Number(document.getElementById("pf-price").value),
    stock: Number(document.getElementById("pf-stock").value),
    description: document.getElementById("pf-description").value.trim(),
    featured: document.getElementById("pf-featured").checked,
    images: pendingUploadedImageUrl ? [pendingUploadedImageUrl] : []
  };

  const saveBtn = document.getElementById("modal-save");
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    if (id) {
      await api(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await api("/api/products", { method: "POST", body: JSON.stringify(payload) });
    }
    productModal.classList.remove("open");
    await loadProducts();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = "block";
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save product";
  }
});

// ---------- Delete modal ----------
const deleteModal = document.getElementById("delete-modal");
function openDeleteModal(id) {
  deletingProductId = id;
  deleteModal.classList.add("open");
}
document.getElementById("delete-cancel").addEventListener("click", () => deleteModal.classList.remove("open"));
deleteModal.addEventListener("click", (e) => { if (e.target === deleteModal) deleteModal.classList.remove("open"); });
document.getElementById("delete-confirm").addEventListener("click", async () => {
  if (!deletingProductId) return;
  try {
    await api(`/api/products/${deletingProductId}`, { method: "DELETE" });
    deleteModal.classList.remove("open");
    await loadProducts();
  } catch (err) {
    alert("Could not delete product: " + err.message);
  }
});

// ---------- Orders ----------
function orderRowHTML(o) {
  const itemsSummary = o.items.map((i) => `${i.name}${i.size ? ` (size ${i.size})` : ""} ×${i.qty}`).join(", ");
  const statusOptions = ["paid", "pending-verification", "shipped", "completed", "cancelled"];
  return `
    <tr data-id="${o.id}">
      <td>${o.reference}</td>
      <td>${o.customer.name}<br><span style="color:var(--muted);font-size:12px;">${o.customer.email}</span></td>
      <td>${o.storeName || "—"}</td>
      <td style="max-width:220px;">${itemsSummary}</td>
      <td>${formatPrice(o.total)}</td>
      <td>
        <select class="order-status-select" style="border:1px solid var(--line);padding:6px 8px;border-radius:2px;font-family:inherit;font-size:12px;">
          ${statusOptions.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </td>
      <td style="font-size:12px;color:var(--muted);">${new Date(o.createdAt).toLocaleDateString()}</td>
    </tr>
  `;
}

async function loadOrders() {
  const tbody = document.getElementById("orders-tbody");
  try {
    const { orders } = await api("/api/orders");
    allOrders = orders;
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No orders yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = orders.map(orderRowHTML).join("");
    tbody.querySelectorAll("tr").forEach((row) => {
      const id = row.dataset.id;
      row.querySelector(".order-status-select").addEventListener("change", async (e) => {
        try {
          await api(`/api/orders/${id}`, { method: "PUT", body: JSON.stringify({ status: e.target.value }) });
        } catch (err) {
          alert("Could not update order: " + err.message);
        }
      });
    });
    renderStats();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">Could not load orders: ${err.message}</td></tr>`;
  }
}

// ---------- Init ----------
(async function init() {
  await checkAuth();
  await loadProducts();
})();
