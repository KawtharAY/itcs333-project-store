// js/list.js - Show all products in a table with Edit / Delete links

document.addEventListener("DOMContentLoaded", function () {
  // Initial load
  fetchAndDisplayProducts();
});

/**
 * Fetches products from the catalog API and shows them in a table.
 */
async function fetchAndDisplayProducts() {
  const container = document.getElementById("list");

  try {
    let response = await fetch(CATALOG_API + "/products");

    if (response.status === 200) {
      let result = await response.json();

      if (!result.data || result.data.length === 0) {
        container.innerHTML = "<p>No products found.</p>";
        return;
      }

      let html = `
                <table>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Category ID</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                    </tr>`;

      result.data.forEach((product) => {
        let price = parseFloat(product.price);
        html += `
                    <tr>
                        <td>${product.id}</td>
                        <td>${escapeHtml(product.name)}</td>
                        <td>${product.category_id}</td>
                        <td>${price} BD</td>
                        <td>${product.stock}</td>
                        <td>
                            <div class="action-group">
                                <a class="link-action" href="update.html?id=${product.id}">Edit</a>
                                <a class="link-action link-danger" href="delete.html?id=${product.id}">Delete</a>
                            </div>
                        </td>
                    </tr>`;
      });

      html += "</table>";
      container.innerHTML = html;
    } else {
      // Error: status not 200
      console.log("Error: Status", response.status);
      container.innerHTML = "<p>Error loading products.</p>";
    }
  } catch (error) {
    // Error: No connection, JSON parsing error or syntax error
    console.log("Error fetching products:", error);
    container.innerHTML = "<p>Network error or server unavailable.</p>";
  }
}
