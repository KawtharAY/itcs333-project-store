// js/utils.js - Shared functions for all admin pages

const ADMIN_API = "/api/admin";
const CATALOG_API = "/api/catalog";

document.addEventListener("DOMContentLoaded", function () {
  // Run the admin check on every admin page
  checkAdmin();
});

/**
 * Checks that the logged-in user is an admin.
 * If not, go back to the login page.
 */
async function checkAdmin() {
  try {
    let response = await fetch("/api/auth/me");

    if (response.status === 200) {
      let user = await response.json();
      if (user.is_admin != 1) {
        alert("This page is for admins only.");
        window.location.href = "../index.html";
      }
    } else {
      // 401: not logged in
      alert("Please login first.");
      window.location.href = "../auth/login.html";
    }
  } catch (error) {
    console.log("Admin check failed:", error);
  }
}

/**
 * Fills a <select> with the categories from the catalog module.
 */
async function loadCategories(selectedId) {
  try {
    let response = await fetch(CATALOG_API + "/categories");

    if (response.status === 200) {
      let result = await response.json();
      const select = document.getElementById("category");
      select.innerHTML = "";

      result.data.forEach((category) => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;
        if (category.id == selectedId) {
          option.selected = true;
        }
        select.appendChild(option);
      });
    } else {
      console.log("Error: could not load categories, status", response.status);
    }
  } catch (error) {
    console.log("Error loading categories:", error);
  }
}

/**
 * Escape special characters so user text can't break the HTML.
 */
function escapeHtml(text) {
  let div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
