// js/create.js - Add a new product using async/await

// Fill the category list
loadCategories();

// Attach the named function to the event listener
const form = document.getElementById("createForm");
form.addEventListener("submit", createNewProduct);

/**
 * Handles the form submission to create a new product via the API.
 */
async function createNewProduct(e) {
  e.preventDefault(); // Prevent page reload

  // Collect form data
  const data = {
    category_id: parseInt(document.getElementById("category").value),
    name: document.getElementById("name").value.trim(),
    price: parseFloat(document.getElementById("price").value),
    stock: parseInt(document.getElementById("stock").value),
  };

  // Basic validation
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
