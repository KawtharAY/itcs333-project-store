"use strict";

function money(value) {
  let num = parseFloat(value);
  if (isNaN(num) || !isFinite(num)) {
    return 0;
  }
  return num;
}

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

// Build one table row for a cart item or an order item.
function itemRow(item) {
  let productId = parseInt(item.product_id);
  let qty = parseInt(item.qty);
  let unitPrice = money(item.unit_price);
  let subtotal = money(qty * unitPrice);

  return `<tr>
        <td>${productId}</td>
        <td>${qty}</td>
        <td>$${unitPrice}</td>
        <td>$${subtotal}</td>
    </tr>`;
}

// Show a message that matches the error status from the API.
function showError(res, fallback) {
  if (res.status === 401) {
    showBanner("Please log in first.");
  } else if (res.status === 403) {
    showBanner("You are not allowed to view this order.");
  } else if (res.status === 404) {
    showBanner("Order not found.");
  } else {
    showBanner(fallback);
  }
}

// Show what is in the cart before checkout (GET /api/cart).
async function loadSummary() {
  try {
    const res = await apiFetch("/api/cart");
    if (!res) return;
    if (res.status !== 200) {
      showError(res, "Unable to load your cart.");
      return;
    }

    const body = await res.json();
    let rowsHtml = "";

    if (body.data.length === 0) {
      rowsHtml = '<tr><td colspan="4">Your cart is empty.</td></tr>';
    } else {
      body.data.forEach(function (item) {
        rowsHtml += itemRow(item);
      });
    }

    document.getElementById("checkoutItems").innerHTML = rowsHtml;
    document.getElementById("checkoutTotal").textContent = money(body.total);
  } catch (error) {
    console.log("Error loading cart summary:", error);
    showBanner("Unable to load your cart.");
  }
}

// Order history (GET /api/orders).
async function loadOrders() {
  try {
    const res = await apiFetch("/api/orders");
    if (!res) return;
    if (res.status !== 200) {
      showError(res, "Unable to load orders.");
      return;
    }

    const body = await res.json();
    const list = document.getElementById("orderList");

    if (body.data.length === 0) {
      list.innerHTML = '<tr><td colspan="4">No orders yet.</td></tr>';
      return;
    }

    let rowsHtml = "";
    body.data.forEach(function (order) {
      let orderId = parseInt(order.id);
      let orderTotal = money(order.total);

      rowsHtml += `<tr>
                <td>${orderId}</td>
                <td>${escapeHtml(order.created_at)}</td>
                <td>$${orderTotal}</td>
                <td><button type="button" onclick="viewOrder(${orderId})">View</button></td>
            </tr>`;
    });

    list.innerHTML = rowsHtml;
  } catch (error) {
    console.log("Error loading orders:", error);
    showBanner("Unable to load orders.");
  }
}

function renderOrder(order) {
  document.getElementById("detailId").textContent = order.id;
  document.getElementById("detailDate").textContent = order.created_at;

  let itemsHtml = "";
  order.items.forEach(function (item) {
    itemsHtml += itemRow(item);
  });

  document.getElementById("detailItems").innerHTML = itemsHtml;
  document.getElementById("detailTotal").textContent = money(order.total);
  document.getElementById("orderDetails").hidden = false;
}

// Order details (GET /api/orders/{id}).
async function viewOrder(id) {
  hideBanner();

  try {
    const res = await apiFetch("/api/orders/" + id);
    if (!res) return;
    if (res.status !== 200) {
      showError(res, "Unable to load this order.");
      return;
    }

    const order = await res.json();
    renderOrder(order);
  } catch (error) {
    console.log("Error loading order details:", error);
    showBanner("Unable to load this order.");
  }
}

// Checkout (POST /api/orders).
async function checkout() {
  hideBanner();
  showMessage("");

  const button = document.getElementById("checkoutButton");
  button.disabled = true;

  try {
    const res = await apiFetch("/api/orders", { method: "POST" });
    button.disabled = false;

    if (!res) return;

    if (res.status === 400) {
      showBanner("Your cart is empty.");
      return;
    }
    if (res.status === 409) {
      showBanner(
        "Not enough stock for one of your products. Please update your cart.",
      );
      return;
    }
    if (res.status !== 200 && res.status !== 201) {
      showError(res, "Checkout failed.");
      return;
    }

    const order = await res.json();
    showMessage("Order #" + order.id + " placed successfully.");
    renderOrder(order);

    await loadSummary();
    await loadOrders();
  } catch (error) {
    button.disabled = false;
    console.log("Checkout error:", error);
    showBanner("Checkout failed.");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  const checkoutButton = document.getElementById("checkoutButton");
  if (checkoutButton) {
    checkoutButton.addEventListener("click", checkout);
  }

  loadSummary();
  loadOrders();
});
