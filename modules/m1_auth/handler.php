<?php

declare(strict_types=1);


if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$action = trim($GLOBALS['__route']['rest'] ?? '', '/');
$input  = json_body();
$pdo    = db();

switch ($action) {

    case 'register':
        $username = trim($input['username'] ?? '');
        $password = $input['password'] ?? '';
        $is_admin = !empty($input['is_admin']) ? 1 : 0;

        
        $fields = [];
        if ($username == '') {
            $fields['username'] = 'required';
        }
        if ($password == '') {
            $fields['password'] = 'required';
        }
        if (count($fields) > 0) {
            send_error(422, 'VALIDATION', ['fields' => $fields]);
        }

        
        $check = $pdo->prepare("SELECT id FROM users WHERE username = ?");
        $check->execute([$username]);
        if ($check->fetch()) {
            send_error(409, 'USERNAME_TAKEN');
        }

       
        $id = db_insert_and_get_id($pdo, 'users', [
            'username'      => $username,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'is_admin'      => $is_admin
        ]);

        send_json(201, ['id' => $id, 'username' => $username, 'is_admin' => $is_admin]);
        break;

    case 'login':
        $username = trim($input['username'] ?? '');
        $password = $input['password'] ?? '';

        $stmt = $pdo->prepare("SELECT id, username, password_hash, is_admin FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user_id']  = (int) $user['id'];
            $_SESSION['username'] = $user['username'];

            send_json(200, [
                'id'       => (int) $user['id'],
                'username' => $user['username'],
                'is_admin' => (int) $user['is_admin'],
                'token'    => session_id()
            ]);
        } else {
            send_error(401, 'INVALID_CREDENTIALS');
        }
        break;

    case 'logout':
        session_destroy();
        send_json(200, ['ok' => true]);
        break;

    case 'me':
        if (empty($_SESSION['user_id'])) {
            send_error(401, 'AUTH_REQUIRED');
        }

        $stmt = $pdo->prepare("SELECT id, username, is_admin FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        send_json(200, [
            'id'       => (int) $user['id'],
            'username' => $user['username'],
            'is_admin' => (int) $user['is_admin']
        ]);
        break;

    default:
        send_error(404, 'NOT_FOUND');
}
