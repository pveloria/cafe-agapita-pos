<?php
/**
 * Tables API Endpoints
 * Manages dining tables for POS floor planning and order assignment via dining_tables table.
 * Supports status filtering (available, occupied, reserved) for table tracking.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// GET /api/tables - List dining tables
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/tables')) {
    try {
        requireLogin();

        $filters = [];
        if (!empty($_GET['status'])) {
            $filters['status'] = $_GET['status'];
        }

        // Include active order's created_at for FIFO ranking on occupied/pending tables
        // Also include guest_count from orders table when there's an active order,
        // falling back to dining_tables.guest_count
        $baseSql = "SELECT dt.*,
                           COALESCE(o.guest_count, dt.guest_count) as current_customers,
                           o.order_id as active_order_id,
                           o.created_at as order_created_at
                    FROM dining_tables dt
                    LEFT JOIN orders o ON o.table_id = dt.table_id
                        AND o.status IN ('pending', 'open', 'in_progress')
                        AND o.order_id = (
                            SELECT MIN(o2.order_id)
                            FROM orders o2
                            WHERE o2.table_id = dt.table_id
                            AND o2.status IN ('pending', 'open', 'in_progress')
                        )";
        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        $tables = fetchAll($sql . " ORDER BY dt.table_code", $params);

        echo json_encode([
            'ok' => true,
            'data' => [
                'tables' => $tables
            ]
        ]);
    } catch (Exception $e) {
        error_log("Tables error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve tables'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/tables/{id} - Single table
if ($method === 'GET' && preg_match('|/tables/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $tableId = (int) $matches[1];
        $table = fetchOne("SELECT * FROM dining_tables WHERE table_id = ?", [$tableId]);

        if (!$table) {
            echo json_encode([
                'ok' => false,
                'error' => 'Table not found'
            ]);
            http_response_code(404);
            exit;
        }

        echo json_encode([
            'ok' => true,
            'data' => $table
        ]);
    } catch (Exception $e) {
        error_log("Single table error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve table'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/tables - Create table
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/tables')) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'table_code' => ['required', 'string', 'max:20'],
            'capacity' => ['required', 'positiveInteger'],
            'is_active' => ['nullable', 'boolean'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid table data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $tableCode = $validation['data']['table_code'];
        $capacity = $validation['data']['capacity'];
        $isActive = !empty($validation['data']['is_active']) ? 1 : 1;

        // Check duplicate
        $existing = fetchColumn(
            "SELECT COUNT(*) FROM dining_tables WHERE table_code = ?",
            [$tableCode]
        );

        if ($existing > 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'Table code already exists'
            ]);
            http_response_code(409);
            exit;
        }

        $result = query(
            "INSERT INTO dining_tables (table_code, capacity, is_active, status)
             VALUES (?,?,?,'available')",
            [$tableCode, $capacity, $isActive]
        );

        $tableId = (int) db()->lastInsertId();

        audit_log('table.create', 'dining_table', $tableId, [
            'table_code' => $tableCode,
            'capacity' => $capacity,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'table_id' => $tableId,
                'table_code' => $tableCode,
                'capacity' => $capacity,
                'is_active' => $isActive,
                'status' => 'available'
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
        error_log("Create table error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create table'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/tables/{id} - Update table
// Cashiers need to flip table status (available/pending/occupied) when running
// the POS, so a status-only update is allowed with create_order/process_payment.
// Renaming or recoding a table still requires manage_menu.
if ($method === 'PUT' && preg_match('|/tables/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $tableId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $inputKeys = array_keys($input);
        $isStatusOnly = !empty($input) && $inputKeys === ['status'];

        if ($isStatusOnly) {
            // Cashier-level: flipping table status is part of taking orders/payments
            if (!hasPermission('create_order') && !hasPermission('process_payment') && !hasPermission('manage_menu')) {
                echo json_encode([
                    'ok' => false,
                    'error' => "Permission denied: table status update requires create_order or process_payment"
                ]);
                http_response_code(403);
                exit;
            }
        } else {
            requirePermission('manage_menu');
        }

        $rules = [
            'table_code' => ['nullable', 'string', 'max:20'],
            'capacity' => ['nullable', 'positiveInteger'],
            'status' => ['nullable', 'in:available,pending,occupied,reserved'],
            'is_active' => ['nullable', 'boolean'],
            'guest_count' => ['nullable', 'positiveInteger'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid table data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $setClauses = [];
        $params = [];

        if (!empty($validation['data']['table_code'])) {
            // Check duplicate
            $existing = fetchOne(
                "SELECT table_id FROM dining_tables WHERE table_code = ? AND table_id != ?",
                [$validation['data']['table_code'], $tableId]
            );
            if ($existing) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Table code already exists'
                ]);
                http_response_code(409);
                exit;
            }
            $setClauses[] = "table_code = ?";
            $params[] = $validation['data']['table_code'];
        }

        if (!empty($validation['data']['capacity'])) {
            $setClauses[] = "capacity = ?";
            $params[] = $validation['data']['capacity'];
        }

        if (!empty($validation['data']['status'])) {
            $setClauses[] = "status = ?";
            $params[] = $validation['data']['status'];
        }

        if (!empty($validation['data']['is_active'])) {
            $setClauses[] = "is_active = ?";
            $params[] = $validation['data']['is_active'] ? 1 : 0;
        }

        if (!empty($validation['data']['guest_count'])) {
            $setClauses[] = "guest_count = ?";
            $params[] = (int) $validation['data']['guest_count'];
        }

        if (empty($setClauses)) {
            echo json_encode([
                'ok' => false,
                'error' => 'No fields to update'
            ]);
            http_response_code(422);
            exit;
        }

        $params[] = $tableId;
        $sql = "UPDATE dining_tables SET " . implode(', ', $setClauses) . " WHERE table_id = ?";
        query($sql, $params);

        audit_log('table.update', 'dining_table', $tableId, [
            'updated_fields' => array_keys($validation['data']),
            'updated_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'table_id' => $tableId,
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
        error_log("Update table error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update table'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/tables/{id} - Delete table (soft)
if ($method === 'DELETE' && preg_match('|/tables/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $tableId = (int) $matches[1];

        $result = query(
            "UPDATE dining_tables SET is_active = 0 WHERE table_id = ?",
            [$tableId]
        );

        if ((int) $result->rowCount() === 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'Table not found'
            ]);
            http_response_code(404);
            exit;
        }

        audit_log('table.delete', 'dining_table', $tableId, [
            'soft_deleted' => true,
            'deleted_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'table_id' => $tableId,
                'soft_deleted' => true
            ]
        ]);

    } catch (Exception $e) {
        error_log("Delete table error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete table'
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

