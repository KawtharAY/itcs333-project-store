<?php
declare(strict_types=1);

/**
 * ITCS333 Project — M4 Orders / Checkout
 */

$rest = $GLOBALS['__route']['rest'] ?? '';
$method = http_method();
$pdo = db();

/**
 * Check whether the user is authenticated.
 */
function m4_require_user(): int
{
    if (empty($_SESSION['user_id'])) {
        send_error(401, 'AUTH_REQUIRED');
    }

    return (int) $_SESSION['user_id'];
}

/**
 * Get the current date and time.
 */
function m4_now(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

/**
 * Retrieve an order together with its items.
 */
function m4_order_with_items(PDO $pdo, array $order): array
{
    $stmt = $pdo->prepare(
        'SELECT product_id, qty, unit_price
         FROM order_items
         WHERE order_id = ?
         ORDER BY id'
    );

    $stmt->execute([(int) $order['id']]);

    $items = array_map(fn($i) => [
        'product_id' => (int) $i['product_id'],
        'qty' => (int) $i['qty'],
        'unit_price' => (float) $i['unit_price'],
    ], $stmt->fetchAll());

    return [
        'id' => (int) $order['id'],
        'user_id' => (int) $order['user_id'],
        'total' => (float) $order['total'],
        'created_at' => $order['created_at'],
        'items' => $items,
    ];
}

/**
 * Handle orders API endpoints.
 */
switch (true) {

    // POST /api/orders — Checkout
    case $method === 'POST' && $rest === '': {

        $uid = m4_require_user();

        // Get the current user's cart.
        $cart = $pdo->prepare(
            'SELECT c.product_id, c.qty, p.price, p.stock
             FROM cart_items c
             JOIN products p ON p.id = c.product_id
             WHERE c.user_id = ?
             ORDER BY c.id'
        );

        $cart->execute([$uid]);
        $lines = $cart->fetchAll();

        // Check whether the cart is empty.
        if (!$lines) {
            send_error(400, 'CART_EMPTY');
        }

        // Check product stock availability.
        foreach ($lines as $l) {
            if ((int) $l['qty'] > (int) $l['stock']) {
                send_error(
                    409,
                    'INSUFFICIENT_STOCK',
                    ['product_id' => (int) $l['product_id']]
                );
            }
        }

        // Calculate the total order price.
        $total = 0.0;

        foreach ($lines as $l) {
            $total += (float) $l['price'] * (int) $l['qty'];
        }

        $total = round($total, 2);

        // Create a new order.
        $createdAt = m4_now();

        $orderId = db_insert_and_get_id(
            $pdo,
            'orders',
            [
                'user_id' => $uid,
                'total' => $total,
                'created_at' => $createdAt
            ]
        );

        // Prepare SQL statements for order items and stock.
        $insItem = $pdo->prepare(
            'INSERT INTO order_items
             (order_id, product_id, qty, unit_price)
             VALUES (?, ?, ?, ?)'
        );

        $decStock = $pdo->prepare(
            'UPDATE products
             SET stock = stock - ?
             WHERE id = ?'
        );

        // Insert order items and decrease product stock.
        foreach ($lines as $l) {

            $insItem->execute([
                $orderId,
                (int) $l['product_id'],
                (int) $l['qty'],
                (float) $l['price']
            ]);

            $decStock->execute([
                (int) $l['qty'],
                (int) $l['product_id']
            ]);
        }

        // Clear the user's cart.
        $pdo->prepare(
            'DELETE FROM cart_items WHERE user_id = ?'
        )->execute([$uid]);

        // Return the created order.
        $order = [
            'id' => $orderId,
            'user_id' => $uid,
            'total' => $total,
            'created_at' => $createdAt
        ];

        send_json(201, m4_order_with_items($pdo, $order));
    }

    // GET /api/orders — Order history
    case $method === 'GET' && $rest === '': {

        $uid = m4_require_user();

        $stmt = $pdo->prepare(
            'SELECT id, total, created_at
             FROM orders
             WHERE user_id = ?
             ORDER BY id'
        );

        $stmt->execute([$uid]);

        $rows = array_map(fn($o) => [
            'id' => (int) $o['id'],
            'total' => (float) $o['total'],
            'created_at' => $o['created_at'],
        ], $stmt->fetchAll());

        send_json(200, ['data' => $rows]);
    }

    // GET /api/orders/{id} — Order details
    case $method === 'GET' && preg_match('#^/(\d+)$#', $rest, $mm): {

        $uid = m4_require_user();

        $stmt = $pdo->prepare(
            'SELECT * FROM orders WHERE id = ?'
        );

        $stmt->execute([(int) $mm[1]]);

        $order = $stmt->fetch();

        // Check whether the order exists.
        if (!$order) {
            send_error(404, 'NOT_FOUND');
        }

        // Check whether the current user is an admin.
        $isAdmin = false;

        $a = $pdo->prepare(
            'SELECT is_admin FROM users WHERE id = ?'
        );

        $a->execute([$uid]);

        $isAdmin = (int) ($a->fetch()['is_admin'] ?? 0) === 1;

        // Only the owner or an admin can view the order.
        if ((int) $order['user_id'] !== $uid && !$isAdmin) {
            send_error(403, 'FORBIDDEN');
        }

        send_json(200, m4_order_with_items($pdo, $order));
    }

    default:
        send_error(404, 'NOT_FOUND');
}
