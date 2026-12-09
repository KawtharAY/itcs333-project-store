// js/create.js - Add a new product using async/await

document.addEventListener("DOMContentLoaded", function () {
  // Fill the category list
  loadCategories();

  // Attach the named function to the event listener
  const form = document.getElementById("createForm");
  form.addEventListener("submit", createNewProduct);
});

/**
 * Handles the form submission to create a new product via the API.
 */
async function createNewProduct(e) {
  e.preventDefault(); // Prevent page reload

  // Collect form data
  let categoryVal = document.getElementById("category").value;
  let nameVal = document.getElementById("name").value.trim();
  let priceVal = document.getElementById("price").value.trim();
  let stockVal = document.getElementById("stock").value.trim();

  let categoryId = parseInt(categoryVal);
  let price = parseFloat(priceVal);
  let stock = parseInt(stockVal);

  // Form validation based on notes (empty string, isNaN, isFinite)
  if (
    nameVal === "" ||
    isNaN(categoryId) ||
    !isFinite(categoryId) ||
    isNaN(price) ||
    !isFinite(price) ||
    isNaN(stock) ||
    !isFinite(stock) ||
    price < 0 ||
    stock < 0
  ) {
    alert("Please fill all fields correctly.");
    return;
  }

  let data = {
    category_id: categoryId,
    name: nameVal,
    price: price,
    stock: stock,
  };

  try {
    // Send POST request to create the product
    let response = await fetch(ADMIN_API + "/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    let result = await response.json();

    if (response.status === 201) {
      alert("Product created successfully!");
      window.location.href = "list.html"; // Redirect to list
    } else if (response.status === 422) {
      alert("Please check the product data (name, price and stock).");
    } else {
      alert("Error: " + result.error);
    }
  } catch (error) {
    // Error: No connection, JSON parsing error, or syntax error
    console.log("Error creating product:", error);
    alert("Network error. Check your connection.");
  }
}
