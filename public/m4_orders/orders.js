'use strict';

const money = (value) => Number(value).toFixed(2);

function showMessage(text) {
    document.getElementById('message').textContent = text;
}

// Build one table row for a cart item or an order item.
function itemRow(item) {
    return `<tr>
        <td>${Number(item.product_id)}</td>
        <td>${Number(item.qty)}</td>
        <td>$${money(item.unit_price)}</td>
        <td>$${money(item.qty * item.unit_price)}</td>
    </tr>`;
}

// Show a message that matches the error status from the API.
function showError(res, fallback) {
    if (res.status === 401) {
        showBanner('Please log in first.');
    } else if (res.status === 403) {
        showBanner('You are not allowed to view this order.');
    } else if (res.status === 404) {
        showBanner('Order not found.');
    } else {
        showBanner(fallback);
    }
}

// Show what is in the cart before checkout (GET /api/cart).
async function loadSummary() {
    const res = await apiFetch('/api/cart');
    if (!res) return;
    if (!res.ok) {
        showError(res, 'Unable to load your cart.');
        return;
    }

    const body = await res.json();

    document.getElementById('checkoutItems').innerHTML =
        body.data.length
            ? body.data.map(itemRow).join('')
            : '<tr><td colspan="4">Your cart is empty.</td></tr>';

    document.getElementById('checkoutTotal').textContent = money(body.total);
}

// Order history (GET /api/orders).
async function loadOrders() {
    const res = await apiFetch('/api/orders');
    if (!res) return;
    if (!res.ok) {
        showError(res, 'Unable to load orders.');
        return;
    }

    const body = await res.json();
    const list = document.getElementById('orderList');

    if (!body.data.length) {
        list.innerHTML = '<tr><td colspan="4">No orders yet.</td></tr>';
        return;
    }

    list.innerHTML = body.data.map((order) => `<tr>
        <td>${Number(order.id)}</td>
        <td>${escapeHtml(new Date(order.created_at).toLocaleString())}</td>
        <td>$${money(order.total)}</td>
        <td><button type="button" onclick="viewOrder(${Number(order.id)})">View</button></td>
    </tr>`).join('');
}

function renderOrder(order) {
    document.getElementById('detailId').textContent = order.id;
    document.getElementById('detailDate').textContent =
        new Date(order.created_at).toLocaleString();
    document.getElementById('detailItems').innerHTML = order.items.map(itemRow).join('');
    document.getElementById('detailTotal').textContent = money(order.total);
    document.getElementById('orderDetails').hidden = false;
}

// Order details (GET /api/orders/{id}).
async function viewOrder(id) {
    hideBanner();

    const res = await apiFetch('/api/orders/' + id);
    if (!res) return;
    if (!res.ok) {
        showError(res, 'Unable to load this order.');
        return;
    }

    renderOrder(await res.json());
}

// Checkout (POST /api/orders).
async function checkout() {
    hideBanner();
    showMessage('');

    const button = document.getElementById('checkoutButton');
    button.disabled = true; // prevents a double order

    const res = await apiFetch('/api/orders', { method: 'POST' });
    button.disabled = false;

    if (!res) return;

    if (res.status === 400) {
        showBanner('Your cart is empty.');
        return;
    }
    if (res.status === 409) {
        showBanner('Not enough stock for one of your products. Please update your cart.');
        return;
    }
    if (!res.ok) {
        showError(res, 'Checkout failed.');
        return;
    }

    const order = await res.json();
    showMessage('Order #' + order.id + ' placed successfully.');
    renderOrder(order);

    await loadSummary();
    await loadOrders();
}

document.getElementById('checkoutButton').addEventListener('click', checkout);

document.addEventListener('DOMContentLoaded', () => {
    loadSummary();
    loadOrders();
});