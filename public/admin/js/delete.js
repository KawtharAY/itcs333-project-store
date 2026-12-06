// js/delete.js - Confirm and delete a product using async/await

// Get product ID from URL (?id=5)
const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get("id");

// If no ID, redirect
if (!id) {
  alert("No product specified to delete");
  window.location.href = "list.html";
}

// Attach click event to delete button
const deleteBtn = document.getElementById("confirmDelete");
deleteBtn.addEventListener("click", removeProduct);

/**
 * Handles the confirmation and the delete request to the API.
 */
async function removeProduct() {
  if (!confirm("Really delete this product?")) return;

  try {
    let response = await fetch(ADMIN_API + "/products/" + id, {
      method: "DELETE",
    });

    if (response.status === 200) {
      alert("Product deleted successfully");
      window.location.href = "list.html";
    } else if (response.status === 404) {
      alert("Product not found");
      window.location.href = "list.html";
    } else if (response.status === 409) {
      alert("Cannot delete: this product is in a cart or an order.");
    } else {
      console.log("Error: Server returned status", response.status);
      alert("Server error. Could not delete product.");
    }
  } catch (error) {
    // Error: No connection, json parsing error or syntax error
    console.log("Error deleting product:", error);
    alert("Network error. Please check your connection.");
  }
}
