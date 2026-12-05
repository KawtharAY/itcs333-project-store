// js/update.js - Load a product and update it using async/await

// --- Initialization Logic ---
const params = new URLSearchParams(window.location.search);
const id = params.get("id");

if (!id) {
  alert("No product ID provided");
  window.location.href = "list.html";
} else {
  // 1. Fill the form with the current data
  fetchProductForUpdate(id);

  // 2. Attach the update event listener
  const updateForm = document.getElementById("updateForm");
  updateForm.addEventListener("submit", saveProductChanges);
}

/**
 * Loads the current product data and fills the form inputs.
 */
async function fetchProductForUpdate(productId) {
  try {
    let response = await fetch(CATALOG_API + "/products/" + productId);

    if (response.status === 200) {
      let product = await response.json();

      document.getElementById("name").value = product.name;
      document.getElementById("price").value = product.price;
      document.getElementById("stock").value = product.stock;
      loadCategories(product.category_id);
    } else {
      // 404: product not found
      alert("Product not found");
      window.location.href = "list.html";
    }
  } catch (error) {
    console.log("Error fetching product:", error);
    alert("Network error. Failed to load product.");
  }
}

/**
 * Sends the updated data to the API when the form is submitted.
 */
async function saveProductChanges(e) {
  e.preventDefault();

  const data = {
    category_id: parseInt(document.getElementById("category").value),
    name: document.getElementById("name").value.trim(),
    price: parseFloat(document.getElementById("price").value),
    stock: parseInt(document.getElementById("stock").value),
  };

  if (
    !data.name ||
    isNaN(data.price) ||
    isNaN(data.stock) ||
    data.price < 0 ||
    data.stock < 0
  ) {
    alert("Please fill all fields correctly.");
    return;
  }

  try {
    let response = await fetch(ADMIN_API + "/products/" + id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    let result = await response.json();

    if (response.status === 200) {
      alert("Product updated successfully!");
      window.location.href = "list.html";
    } else if (response.status === 422) {
      alert("Please check the product data (name, price and stock).");
    } else {
      alert("Error: " + result.error);
    }
  } catch (error) {
    // Error: Network failure or syntax error
    console.log("Update error:", error);
    alert("Network error during update.");
  }
}
