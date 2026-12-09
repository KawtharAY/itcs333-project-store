"use strict";

document.addEventListener("DOMContentLoaded", function () {
  loadCart();

  const cartForm = document.getElementById("cartForm");
  if (cartForm) {
    cartForm.addEventListener("submit", addToCart);
  }
});

async function loadCart() {
  hideBanner();

  try {
    const res = await apiFetch("/api/cart");
    if (!res) return;

    if (res.status !== 200) {
      showBanner("Unable to load cart.");
      return;
    }

    const body = await res.json();
    const cartItems = document.getElementById("cartItems");
    cartItems.innerHTML = "";

    body.data.forEach(function (item) {
      const row = document.createElement("tr");
      let unitPrice = parseFloat(item.unit_price);
      let subtotal = parseFloat(item.subtotal);

      row.innerHTML = `
                <td>${item.product_id}</td>
                <td>${item.qty}</td>
                <td>${unitPrice}</td>
                <td>${subtotal}</td>
                <td>
                    <button onclick="updateCart(${item.id}, ${item.qty})">
                        Update
                    </button>
                    <button onclick="removeCart(${item.id})">
                        Remove
                    </button>
                </td>
            `;

      cartItems.appendChild(row);
    });

    let total = parseFloat(body.total);
    document.getElementById("total").textContent = total;
  } catch (error) {
    console.log("Error loading cart:", error);
    showBanner("Unable to load cart.");
  }
}

async function addToCart(event) {
  event.preventDefault();
  hideBanner();

  let productIdVal = document.getElementById("productId").value.trim();
  let quantityVal = document.getElementById("quantity").value.trim();

  let productId = parseInt(productIdVal);
  let quantity = parseInt(quantityVal);

  if (
    isNaN(productId) ||
    !isFinite(productId) ||
    isNaN(quantity) ||
    !isFinite(quantity) ||
    quantity < 1
  ) {
    showBanner("Unable to add product.");
    return;
  }

  try {
    const res = await apiFetch("/api/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: productId,
        qty: quantity,
      }),
    });

    if (!res) return;

    if (res.status !== 200 && res.status !== 201) {
      showBanner("Unable to add product.");
      return;
    }

    document.getElementById("cartForm").reset();
    loadCart();
  } catch (error) {
    console.log("Error adding to cart:", error);
    showBanner("Unable to add product.");
  }
}

async function updateCart(id, oldQty) {
  let value = prompt("Enter new quantity:", oldQty);

  if (value === null) return;

  let quantity = parseInt(value.trim());

  if (isNaN(quantity) || !isFinite(quantity) || quantity < 1) {
    showBanner("Quantity must be at least 1.");
    return;
  }

  hideBanner();

  try {
    const res = await apiFetch("/api/cart/" + id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        qty: quantity,
      }),
    });

    if (!res) return;

    if (res.status !== 200) {
      showBanner("Unable to update quantity.");
      return;
    }

    loadCart();
  } catch (error) {
    console.log("Error updating cart:", error);
    showBanner("Unable to update quantity.");
  }
}

async function removeCart(id) {
  let ok = confirm("Remove this product?");
  if (!ok) {
    return;
  }

  hideBanner();

  try {
    const res = await apiFetch("/api/cart/" + id, {
      method: "DELETE",
    });

    if (!res) return;

    if (res.status !== 200) {
      showBanner("Unable to remove product.");
      return;
    }

    loadCart();
  } catch (error) {
    console.log("Error removing from cart:", error);
    showBanner("Unable to remove product.");
  }
}
