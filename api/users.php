<?php
/**
 * Users API Endpoints
 * Manages user CRUD operations, roles, and permissions via users and user_roles tables.
 * Supports listing users with pagination and filtering by role.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// GET /api/users - List users
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/users')) {
    try {
        requireLogin();
        requirePermission('manage_users');

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        $filters = [];
        if (!empty($_GET['role_id'])) {
            $filters['u.role_id'] = (int) $_GET['role_id'];
        }
        if (!empty($_GET['is_active'])) {
            $filters['u.is_active'] = (int) $_GET['is_active'];
        }

        $baseSql = "SELECT u.*, r.role_name FROM users u JOIN roles r ON r.role_id = u.role_id";

        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        // Count
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) fetchColumn($countSql, $params) ?: 0;

        // Add ORDER BY and pagination
        $sql .= " ORDER BY u.user_id DESC LIMIT $perPage OFFSET $offset";

        $users = fetchAll($sql, $params);

        // Remove password hash
        foreach ($users as &$user) {
            unset($user['password_hash'], $user['password']);
        }
        unset($user);

        echo json_encode([
            'ok' => true,
            'data' => [
                'users' => $users,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Users list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve users'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/users/{id} - Single user
if ($method === 'GET' && preg_match('|/users/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_users');

        $userId = (int) $matches[1];
        $user = fetchOne(
            "SELECT u.*, r.role_name FROM users u JOIN roles r ON r.role_id = u.role_id WHERE u.user_id = ?",
            [$userId]
        );

        if (!$user) {
            echo json_encode([
                'ok' => false,
                'error' => 'User not found'
            ]);
            http_response_code(404);
            exit;
        }

        unset($user['password_hash'], $user['password']);

        // Get permissions
        $permissions = fetchAll(
            "SELECT p.permission_name, p.description
             FROM role_permissions rp
             JOIN permissions p ON p.permission_name = rp.permission_name
             WHERE rp.role_id = ?
             ORDER BY p.permission_name",
            [$user['role_id']]
        );
        $user['permissions'] = $permissions;

        echo json_encode([
            'ok' => true,
            'data' => $user
        ]);
    } catch (Exception $e) {
        error_log("Single user error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve user'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/users - Create user
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/users')) {
    try {
        requireLogin();
        requirePermission('manage_users');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email'],
            'username' => ['nullable', 'string', 'max:100'],
            'password' => ['required', 'password'],
            'role_id' => ['required', 'positiveInteger'],
            'is_active' => ['nullable', 'boolean'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid user data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $firstName = $validation['data']['first_name'];
        $lastName = $validation['data']['last_name'];
        $email = $validation['data']['email'];
        $username = $validation['data']['username'] ?? null;
        $password = $validation['data']['password'];
        $roleId = $validation['data']['role_id'];
        $isActive = !empty($validation['data']['is_active']) ? 1 : 1;

        // Check email uniqueness
        $existing = fetchColumn("SELECT COUNT(*) FROM users WHERE email = ?", [$email]);
        if ($existing > 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'Email already registered'
            ]);
            http_response_code(409);
            exit;
        }

        // Check username uniqueness
        if ($username) {
            $existing = fetchColumn("SELECT COUNT(*) FROM users WHERE username = ?", [$username]);
            if ($existing > 0) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Username already taken'
                ]);
                http_response_code(409);
                exit;
            }
        }

        // Hash password (users table column is `password`)
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        $result = query(
            "INSERT INTO users (role_id, first_name, last_name, email, username, password, is_active)
             VALUES (?,?,?,?,?,?,?)",
            [$roleId, $firstName, $lastName, $email, $username, $passwordHash, $isActive]
        );

        $userId = (int) db()->lastInsertId();

        audit_log('user.create', 'user', $userId, [
            'email' => $email,
            'role_id' => $roleId,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'user_id' => $userId,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'email' => $email,
                'username' => $username,
                'role_id' => $roleId,
                'is_active' => $isActive
            ]
        ]);
        http_response_code(201);

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Create user error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create user'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/users/{id} - Update user
if ($method === 'PUT' && preg_match('|/users/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_users');

        $userId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'first_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'email' => ['nullable', 'email'],
            'username' => ['nullable', 'string', 'max:100'],
            'role_id' => ['nullable', 'positiveInteger'],
            'is_active' => ['nullable', 'boolean'],
            'password' => ['nullable', 'password'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid user data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $setClauses = [];
        $params = [];

        if (!empty($validation['data']['first_name'])) {
            $setClauses[] = "first_name = ?";
            $params[] = $validation['data']['first_name'];
        }

        if (!empty($validation['data']['last_name'])) {
            $setClauses[] = "last_name = ?";
            $params[] = $validation['data']['last_name'];
        }

        if (!empty($validation['data']['email'])) {
            // Check uniqueness
            $existing = fetchOne(
                "SELECT user_id FROM users WHERE email = ? AND user_id != ?",
                [$validation['data']['email'], $userId]
            );
            if ($existing) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Email already registered'
                ]);
                http_response_code(409);
                exit;
            }
            $setClauses[] = "email = ?";
            $params[] = $validation['data']['email'];
        }

        if (!empty($validation['data']['username'])) {
            // Check uniqueness
            $existing = fetchOne(
                "SELECT user_id FROM users WHERE username = ? AND user_id != ?",
                [$validation['data']['username'], $userId]
            );
            if ($existing) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Username already taken'
                ]);
                http_response_code(409);
                exit;
            }
            $setClauses[] = "username = ?";
            $params[] = $validation['data']['username'];
        }

        if (!empty($validation['data']['role_id'])) {
            $setClauses[] = "role_id = ?";
            $params[] = $validation['data']['role_id'];
        }

        if (!empty($validation['data']['is_active'])) {
            $setClauses[] = "is_active = ?";
            $params[] = $validation['data']['is_active'] ? 1 : 0;
        }

        // Admin password reset (Settings > Reset User Password): only admins may
        // set another user's password directly; admins resetting their own must use
        // the change-password endpoint (which verifies the current password).
        if (!empty($validation['data']['password'])) {
            if (!isAdmin()) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Not allowed to set another user password directly'
                ]);
                http_response_code(403);
                exit;
            }
            if ($userId === currentUserId()) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Use Change Password to update your own password'
                ]);
                http_response_code(422);
                exit;
            }
            $setClauses[] = "password = ?";
            $params[] = password_hash($validation['data']['password'], PASSWORD_DEFAULT);
        }

        if (empty($setClauses)) {
            echo json_encode([
                'ok' => false,
                'error' => 'No fields to update'
            ]);
            http_response_code(422);
            exit;
        }

        $params[] = $userId;
        $sql = "UPDATE users SET " . implode(', ', $setClauses) . " WHERE user_id = ?";
        query($sql, $params);

        audit_log('user.update', 'user', $userId, [
            'updated_fields' => array_keys($validation['data']),
            'updated_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'user_id' => $userId,
                'updated_fields' => array_keys($validation['data'])
            ]
        ]);

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Update user error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update user'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/users/{id}/password - Change password
if ($method === 'PUT' && preg_match('|/users/(\d+)/password$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $userId = (int) $matches[1];

        // Users can only change their own password unless admin
        if ($userId !== currentUserId() && !isAdmin()) {
            echo json_encode([
                'ok' => false,
                'error' => 'Not allowed to change other user password'
            ]);
            http_response_code(403);
            exit;
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'password'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid password data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $currentPassword = $validation['data']['current_password'];
        $newPassword = $validation['data']['new_password'];

        $user = fetchOne("SELECT password FROM users WHERE user_id = ?", [$userId]);
        if (!$user) {
            echo json_encode([
                'ok' => false,
                'error' => 'User not found'
            ]);
            http_response_code(404);
            exit;
        }

        if (!password_verify($currentPassword, $user['password'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Current password is incorrect'
            ]);
            http_response_code(422);
            exit;
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        query("UPDATE users SET password = ? WHERE user_id = ?", [$newHash, $userId]);

        audit_log('password.change', 'user', $userId, [
            'changed_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'user_id' => $userId,
                'message' => 'Password updated successfully'
            ]
        ]);

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Change password error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to change password'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/users/{id} - Soft delete user
if ($method === 'DELETE' && preg_match('|/users/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_users');

        $userId = (int) $matches[1];

        // Cannot delete self
        if ($userId === currentUserId()) {
            echo json_encode([
                'ok' => false,
                'error' => 'Cannot delete your own account'
            ]);
            http_response_code(422);
            exit;
        }

        $result = query("UPDATE users SET is_active = 0 WHERE user_id = ?", [$userId]);

        if ((int) $result->rowCount() === 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'User not found'
            ]);
            http_response_code(404);
            exit;
        }

        audit_log('user.delete', 'user', $userId, [
            'soft_deleted' => true,
            'deleted_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'user_id' => $userId,
                'soft_deleted' => true
            ]
        ]);

    } catch (Exception $e) {
        error_log("Delete user error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete user'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/roles - List roles
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/roles')) {
    try {
        requireLogin();

        $roles = fetchAll("SELECT * FROM roles ORDER BY role_id");
        $roleNames = array_column($roles, 'role_name');

        $permissions = [];
        if (!empty($roleNames)) {
            // role_permissions keys on role_name (no role_id column in this schema)
            $placeholders = str_repeat('?,', count($roleNames) - 1) . '?';
            $permissions = fetchAll(
                "SELECT rp.role_name, p.permission_name, p.description
                 FROM role_permissions rp
                 JOIN permissions p ON p.permission_name = rp.permission_name
                 WHERE rp.role_name IN ($placeholders)
                 ORDER BY p.permission_name",
                $roleNames
            );
        }

        // Group permissions by role
        $permsByRole = [];
        foreach ($permissions as $p) {
            $permsByRole[$p['role_name']][] = [
                'permission_name' => $p['permission_name'],
                'description' => $p['description']
            ];
        }

        foreach ($roles as &$role) {
            $role['permissions'] = $permsByRole[$role['role_name']] ?? [];
        }
        unset($role);

        echo json_encode([
            'ok' => true,
            'data' => [
                'roles' => $roles
            ]
        ]);
    } catch (Exception $e) {
        error_log("Roles list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve roles'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/permissions - List all permissions
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/permissions')) {
    try {
        requireLogin();
        requirePermission('manage_roles');

        $permissions = fetchAll("SELECT * FROM permissions ORDER BY permission_name");

        echo json_encode([
            'ok' => true,
            'data' => [
                'permissions' => $permissions
            ]
        ]);
    } catch (Exception $e) {
        error_log("Permissions list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve permissions'
        ]);
        http_response_code(500);
    }
    exit;
}

echo json_encode([
    'ok' => false,
    'error' => 'Invalid endpoint'
]);
http_response_code(404);

