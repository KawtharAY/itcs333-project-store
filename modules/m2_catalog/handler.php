<?php
declare(strict_types=1);

$rest = $GLOBALS['__route']['rest'] ?? '';
$method = http_method();

if ($method !== 'GET') {
    send_error(404, 'NOT_FOUND');
}

function m2_format_product(array $row): array
{
    return [
        'id'          => (int) $row['id'],
        'category_id' => (int) $row['category_id'],
        'name'        => $row['name'],
        'price'       => (float) $row['price'],
        'stock'       => (int) $row['stock'],
    ];
}

try {
    $pdo = db();

     if ($rest === '/products') {
       
        $sql  = "SELECT id, category_id, name, price, stock FROM products WHERE 1 = 1";
        $args = [];

        if (isset($_GET['category_id']) && is_numeric($_GET['category_id'])) {
            $sql .= " AND category_id = ?";
            $args[] = (int) $_GET['category_id'];
        }

         $q = $_GET['q'] ?? '';
        if (is_string($q) && trim($q) !== '') {
            $sql .= " AND name LIKE ?";
            $args[] = '%' . trim($q) . '%';
        }

        $sql .= " ORDER BY id";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($args);

        $products = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $products[] = m2_format_product($row);
        }
        send_json(200, ['data' => $products]);   // empty list is fine: "data": []

    } elseif (preg_match('#^/products/(\d+)$#', $rest, $matches)) {
        $stmt = $pdo->prepare("SELECT id, category_id, name, price, stock FROM products WHERE id = ?");
        $stmt->execute([(int) $matches[1]]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$row) {
            send_error(404, 'NOT_FOUND');
        }
        send_json(200, m2_format_product($row));

    
    } elseif ($rest === '/categories') {
               $stmt = $pdo->prepare("SELECT id, name FROM categories ORDER BY id");
        $stmt->execute();

        $categories = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $categories[] = ['id' => (int) $row['id'], 'name' => $row['name']];
        }
        send_json(200, ['data' => $categories]);

    } else {
                send_error(404, 'NOT_FOUND');
    }
} catch (PDOException $e) {
    send_error(500, 'SERVER_ERROR');
}

send_error(501, 'NOT_IMPLEMENTED', ['module' => 'm2_catalog', 'rest' => $rest]);
