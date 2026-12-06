<?php
// m5_admin/handler.php – Admin module: products CRUD + sales report
// (contracts/admin.md). Only an admin user (is_admin = 1) can use it.

// db(), json_body(), send_json() and send_error() come from src/ (given by the project).
$pdo = db();

// The route after /api/admin, for example "/products" or "/products/6"
$rest   = $GLOBALS['__route']['rest'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// If the URL has an id (/products/6) we take the id and use "/products/id" as the route
$id = null;
if (preg_match('/^\/products\/([0-9]+)$/', $rest, $matches)) {
    $id   = $matches[1];
    $rest = '/products/id';
}

// The action is the method + the route, for example "PUT /products/id"
$action = $method . ' ' . $rest;

//decode data from string to become an array
$input = json_body();


// =============================================
// 1) Check the user is logged in and is an admin
// =============================================
if (!isset($_SESSION['user_id'])) {
    send_error(401, 'AUTH_REQUIRED');
}

$stmt = $pdo->prepare("SELECT is_admin FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user || $user['is_admin'] != 1) {
    send_error(403, 'FORBIDDEN');
}
$adminId = $_SESSION['user_id'];


// =============================================
// 2) Functions
// =============================================

// Server-side validation for the product data. Returns the wrong fields.
function validateProduct($input)
{
    $fields = [];
    if (empty(trim($input['name'] ?? ''))) {
        $fields['name'] = 'required';
    }
    if (!isset($input['category_id']) || !is_numeric($input['category_id'])) {
        $fields['category_id'] = 'required';
    }
    if (!isset($input['price']) || !is_numeric($input['price']) || $input['price'] < 0) {
        $fields['price'] = 'must be a number >= 0';
    }
    if (isset($input['stock']) && (!is_numeric($input['stock']) || $input['stock'] < 0)) {
        $fields['stock'] = 'must be a number >= 0';
    }
    return $fields;
}

// Get one product by id (returns false if not found)
function getProduct($pdo, $id)
{
    $stmt = $pdo->prepare("SELECT id, category_id, name, price, stock FROM products WHERE id = ?");
    $stmt->execute([$id]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
}

// Save what the admin did in the admin_log table
function saveLog($pdo, $adminId, $text)
{
    $stmt = $pdo->prepare("INSERT INTO admin_log (admin_id, action, created_at) VALUES (?, ?, ?)");
    $stmt->execute([$adminId, $text, date("Y-m-d H:i:s")]);
}


// =============================================
// 3) Actions
// =============================================
switch ($action) {

    // ---------- Create product ----------
    case 'POST /products':
        $fields = validateProduct($input);
        if (count($fields) > 0) {
            send_error(422, 'VALIDATION', ['fields' => $fields]);
        }

        $stock = $input['stock'] ?? 0;

        //db_insert_and_get_id() inserts the row and gives the new id (project helper)
        $newId = db_insert_and_get_id($pdo, 'products', [
            'category_id' => $input['category_id'],
            'name'        => trim($input['name']),
            'price'       => $input['price'],
            'stock'       => $stock
        ]);
        saveLog($pdo, $adminId, "create product $newId");

        //return the new product from the database
        send_json(201, getProduct($pdo, $newId));
        break;

    // ---------- Update product ----------
    case 'PUT /products/id':
        if (!getProduct($pdo, $id)) {
            send_error(404, 'NOT_FOUND');
        }

        $fields = validateProduct($input);
        if (count($fields) > 0) {
            send_error(422, 'VALIDATION', ['fields' => $fields]);
        }

        $stock = $input['stock'] ?? 0;

        $stmt = $pdo->prepare("UPDATE products SET category_id = ?, name = ?, price = ?, stock = ? WHERE id = ?");
        $stmt->execute([$input['category_id'], trim($input['name']), $input['price'], $stock, $id]);
        saveLog($pdo, $adminId, "update product $id");

        send_json(200, getProduct($pdo, $id));
        break;

    // ---------- Delete product ----------
    case 'DELETE /products/id':
        if (!getProduct($pdo, $id)) {
            send_error(404, 'NOT_FOUND');
        }

        try {
            $stmt = $pdo->prepare("DELETE FROM products WHERE id = ?");
            $stmt->execute([$id]);
        } catch (PDOException $e) {
            // the product is used in a cart or an order, so the database refuses to delete it
            send_error(409, 'PRODUCT_IN_USE');
        }
        saveLog($pdo, $adminId, "delete product $id");

        send_json(200, ['deleted' => true]);
        break;

    // ---------- Sales report ----------
    case 'GET /reports/sales':
        $stmt = $pdo->query("SELECT order_id, user_id, total, created_at FROM v_sales ORDER BY order_id");
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // add all the order totals together
        $revenue = 0;
        foreach ($orders as $order) {
            $revenue = $revenue + $order['total'];
        }

        send_json(200, ['data' => $orders, 'revenue' => round($revenue, 2)]);
        break;

    default:
        send_error(404, 'NOT_FOUND');
}
