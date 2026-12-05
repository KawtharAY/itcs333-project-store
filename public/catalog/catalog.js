'use strict';
const API_BASE = '/api/catalog';

const listView = document.getElementById('list-view');
const detailsView = document.getElementById('details-view');
const productList = document.getElementById('list');
const itemDetails = document.getElementById('item-details');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const backBtn = document.getElementById('back-btn');

searchInput.addEventListener('keyup', fetchAndDisplayProducts);
categorySelect.addEventListener('change', fetchAndDisplayProducts);
backBtn.addEventListener('click', showList);


fetchCategories();
fetchAndDisplayProducts();


async function fetchCategories() {
    let response = await apiFetch(API_BASE + '/categories');
    if (!response) return;                    
    if (response.status !== 200) return;      

    let result = await response.json();
    result.data.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        categorySelect.appendChild(option);
    });
}


async function fetchAndDisplayProducts() {
    let url = API_BASE + '/products?q=' + encodeURIComponent(searchInput.value.trim());
    if (categorySelect.value !== '') {
        url += '&category_id=' + categorySelect.value;
    }

    let response = await apiFetch(url);
    if (!response) {                          
        productList.innerHTML = '<p>Catalog is not available right now.</p>';
        return;
    }
    if (response.status !== 200) {            
        productList.innerHTML = '<p>Error loading products.</p>';
        return;
    }

    let result = await response.json();
    productList.innerHTML = '';

    if (!result.data || result.data.length === 0) {
        productList.innerHTML = '<p>No products found.</p>';
        return;
    }

    result.data.forEach(item => {
        const block = document.createElement('div');
        block.className = 'card';
        block.innerHTML = `
            <h3>${escapeHtml(item.name)}</h3>
            <p>Price: <strong>$${Number(item.price).toFixed(2)}</strong></p>
            <p>Stock: ${item.stock}</p>
            <button class="btn" onclick="showDetails(${item.id})">View Details</button>
        `;
        productList.appendChild(block);
    });
}

/** Go back to the list view */
function showList() {
    detailsView.style.display = 'none';
    listView.style.display = 'block';
}


async function showDetails(id) {
    listView.style.display = 'none';
    detailsView.style.display = 'block';
    itemDetails.innerHTML = 'Loading...';

    let response = await apiFetch(API_BASE + '/products/' + encodeURIComponent(id));
    if (!response) {                          
        itemDetails.innerHTML = '<p>Catalog is not available right now.</p>';
        return;
    }

    if (response.status === 200) {
       
        const item = await response.json();
        itemDetails.innerHTML = `
            <h3>${escapeHtml(item.name)}</h3>
            <p><strong>Price:</strong> $${Number(item.price).toFixed(2)}</p>
            <p><strong>Stock:</strong> ${item.stock}</p>
            <p><em>ID: ${item.id} | Category ID: ${item.category_id}</em></p>
        `;
    } else if (response.status === 404) {
        itemDetails.innerHTML = '<p>Product not found.</p>';
    } else {
        itemDetails.innerHTML = '<p>Error loading product details.</p>';
    }
}