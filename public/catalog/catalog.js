"use strict";

const API_BASE = "/api/catalog";

let listView;
let detailsView;
let productList;
let itemDetails;
let searchInput;
let categorySelect;
let backBtn;

document.addEventListener("DOMContentLoaded", function () {
  listView = document.getElementById("list-view");
  detailsView = document.getElementById("details-view");
  productList = document.getElementById("list");
  itemDetails = document.getElementById("item-details");
  searchInput = document.getElementById("search");
  categorySelect = document.getElementById("category");
  backBtn = document.getElementById("back-btn");

  searchInput.addEventListener("change", fetchAndDisplayProducts);
  categorySelect.addEventListener("change", fetchAndDisplayProducts);
  backBtn.addEventListener("click", showList);

  fetchCategories();
  fetchAndDisplayProducts();
});

async function fetchCategories() {
  try {
    let response = await apiFetch(API_BASE + "/categories");
    if (!response) return;
    if (response.status !== 200) return;

    let result = await response.json();
    let categories = result.data;

    categorySelect.innerHTML = '<option value="">All categories</option>';
    categories.forEach((cat) => {
      const option = document.createElement("option");
      option.value = cat.id;
      option.textContent = cat.name;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    console.log("Error fetching categories:", error);
  }
}

async function fetchAndDisplayProducts() {
  try {
    let searchText = searchInput.value.trim();
    let selectedCategory = categorySelect.value.trim();
    let url = API_BASE + "/products?q=" + searchText;

    if (selectedCategory !== "") {
      url += "&category_id=" + selectedCategory;
    }

    let response = await apiFetch(url);
    if (!response) {
      productList.innerHTML = "<p>Catalog is not available right now.</p>";
      return;
    }
    if (response.status !== 200) {
      productList.innerHTML = "<p>Error loading products.</p>";
      return;
    }

    let result = await response.json();
    let items = result.data;
    productList.innerHTML = "";

    if (items.length === 0) {
      productList.innerHTML = "<p>No products found.</p>";
      return;
    }

    items.forEach((item) => {
      const block = document.createElement("div");
      block.className = "card";
      let price = parseFloat(item.price);
      block.innerHTML = `
            <h3>${escapeHtml(item.name)}</h3>
            <p>Price: <strong>$${price}</strong></p>
            <p>Stock: ${item.stock}</p>
            <button class="btn" type="button" onclick="showDetails(${item.id})">View Details</button>
        `;
      productList.appendChild(block);
    });
  } catch (error) {
    console.log("Error fetching products:", error);
    productList.innerHTML = "<p>Catalog is not available right now.</p>";
  }
}

/** Go back to the list view */
function showList() {
  detailsView.style.display = "none";
  listView.style.display = "block";
}

async function showDetails(id) {
  listView.style.display = "none";
  detailsView.style.display = "block";
  itemDetails.innerHTML = "Loading...";

  try {
    let response = await apiFetch(API_BASE + "/products/" + id);
    if (!response) {
      itemDetails.innerHTML = "<p>Catalog is not available right now.</p>";
      return;
    }

    if (response.status === 200) {
      const raw = await response.json();
      const item = raw.data ?? raw.product ?? raw;
      let price = parseFloat(item.price);
      itemDetails.innerHTML = `
            <h3>${escapeHtml(item.name)}</h3>
            <p><strong>Price:</strong> $${price}</p>
            <p><strong>Stock:</strong> ${item.stock}</p>
            <p><em>ID: ${item.id} | Category ID: ${item.category_id}</em></p>
        `;
    } else if (response.status === 404) {
      itemDetails.innerHTML = "<p>Product not found.</p>";
    } else {
      itemDetails.innerHTML = "<p>Error loading product details.</p>";
    }
  } catch (error) {
    console.log("Error loading product details:", error);
    itemDetails.innerHTML = "<p>Error loading product details.</p>";
  }
}
