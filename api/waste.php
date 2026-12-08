<?php
/**
 * Waste & Breakage API Endpoints
 * Records waste and breakage items with quantities, linked to inventory_items table.
 * Requires waste.record and breakage.record permissions respectively.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

/**
 * Local validators (validateFields() in validation.php silently skips unknown
 * validators like positiveDecimal and throws on null for optional fields, so
 * these endpoints validate manually instead.)
 */
function wasteRequirePositiveNumber($value, string $field): float
{
    if ($value === null || $value === '' || !is_numeric($value) || (float) $value <= 0) {
        throw new ValidationException("{$field} must be a positive number.");
    }
    return (float) $value;
}

function wasteOptionalPositiveInt($value, string $field): ?int
{
    if ($value === null || $value === '') {
        return null;
    }
    if (!ctype_digit((string) $value) || (int) $value <= 0) {
        throw new ValidationException("{$field} must be a positive integer.");
    }
    return (int) $value;
}

function wasteOptionalNumber($value, string $field): ?float
{
    if ($value === null || $value === '' || $value === 'null') {
        return null;
    }
    if (!is_numeric($value) || (float) $value < 0) {
        throw new ValidationException("{$field} must be a positive number.");
    }
    return round((float) $value, 2);
}

function wasteRequireString($value, string $field, int $maxLen = 255): string
{
    $value = trim((string) ($value ?? ''));
    if ($value === '') {
        throw new ValidationException("{$field} is required.");
    }
    if (mb_strlen($value) > $maxLen) {
        throw new ValidationException("{$field} must not exceed {$maxLen} characters.");
    }
    return $value;
}

function wasteOptionalString($value, int $maxLen = 255): string
{
    $value = trim((string) ($value ?? ''));
    if (mb_strlen($value) > $maxLen) {
        throw new ValidationException("item_name must not exceed {$maxLen} characters.");
    }
    return $value;
}

// POST /api/waste - Record waste
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/waste')) {
    try {
        requireLogin();
        requirePermission('waste.record');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        try {
            $errors = [];
            $inventoryItemId = null;
            $quantity = null;
            $reason = null;
            $unitCost = null;
            $recordedBy = null;

            try { $inventoryItemId = wasteRequirePositiveNumber($input['inventory_id'] ?? null, 'inventory_id'); }
            catch (ValidationException $e) { $errors['inventory_id'] = $e->getMessage(); }
            try { $quantity = wasteRequirePositiveNumber($input['quantity'] ?? null, 'quantity'); }
            catch (ValidationException $e) { $errors['quantity'] = $e->getMessage(); }
            try { $reason = wasteRequireString($input['reason'] ?? null, 'reason', 150); }
            catch (ValidationException $e) { $errors['reason'] = $e->getMessage(); }
            try { $unitCost = wasteOptionalNumber($input['unit_cost'] ?? null, 'unit_cost'); }
            catch (ValidationException $e) { $errors['unit_cost'] = $e->getMessage(); }
            // recorded_by is now auto-assigned from session, not accepted from client
            // try { $recordedBy = wasteOptionalPositiveInt($input['recorded_by'] ?? null, 'recorded_by'); }
            // catch (ValidationException $e) { $errors['recorded_by'] = $e->getMessage(); }

            if (!empty($errors)) {
                throw new ValidationException('Invalid waste data');
            }
        } catch (ValidationException $e) {
            echo json_encode([
                'ok' => false,
                'error' => $e->getMessage(),
                'details' => $errors ?? []
            ]);
            http_response_code(422);
            exit;
        }

        // Auto-assign recorded_by from current session
        $recordedBy = currentUserId();

        // Verify inventory item
        $item = fetchOne("SELECT * FROM inventory_items WHERE inventory_id = ?", [$inventoryItemId]);
        if (!$item) {
            echo json_encode([
                'ok' => false,
                'error' => 'Inventory item not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Check stock
        $currentStock = (float) ($item['stock_quantity'] ?? 0);
        if ($currentStock < $quantity && !cfg('allow_negative_stock')) {
            echo json_encode([
                'ok' => false,
                'error' => "Insufficient stock. Available: {$currentStock}"
            ]);
            http_response_code(422);
            exit;
        }

        // Default unit_cost to 0 if null
        $unitCost = $unitCost ?? 0.00;

        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Record waste (recorded_at is auto-set by DB default CURRENT_TIMESTAMP)
            $result = query(
                "INSERT INTO waste_records (inventory_id, user_id, quantity, reason, unit_cost, recorded_by)
                 VALUES (?,?,?,?,?,?)",
                [$inventoryItemId, currentUserId(), $quantity, $reason, $unitCost, $recordedBy]
            );

            $wasteId = (int) db()->lastInsertId();

            // Update stock
            query(
                "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                [$quantity, $inventoryItemId]
            );

            // Record stock movement
            query(
                "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                 VALUES (?,?,?,?,?)",
                [$inventoryItemId, 'waste', -$quantity, $reason, currentUserId()]
            );

            audit_log('waste.record', 'inventory_item', $inventoryItemId, [
                'quantity' => $quantity,
                'reason' => $reason,
                'unit_cost' => $unitCost,
                'recorded_by' => $recordedBy
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'waste_id' => $wasteId,
                    'inventory_id' => $inventoryItemId,
                    'quantity' => $quantity,
                    'reason' => $reason,
                    'unit_cost' => $unitCost,
                    'recorded_by' => $recordedBy
                ]
            ]);
            http_response_code(201);

        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Waste record error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to record waste'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/breakage - Record breakage (accepts free-text item_name OR inventory_id)
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/breakage')) {
    try {
        requireLogin();
        requirePermission('breakage.record');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $errors = [];
        $quantity = null;
        $description = null;
        $staffId = null;
        $itemName = '';
        $inventoryItemId = null;
        $unitCost = null;

        try { $quantity = wasteRequirePositiveNumber($input['quantity'] ?? null, 'quantity'); }
        catch (ValidationException $e) { $errors['quantity'] = $e->getMessage(); }
        // Description is optional, default to 'Breakage recorded' if blank
        $description = trim((string) ($input['description'] ?? ''));
        if ($description === '') {
            $description = 'Breakage recorded';
        }
        if (mb_strlen($description) > 255) {
            $errors['description'] = 'Description must not exceed 255 characters.';
        }
        try { $staffId = wasteOptionalPositiveInt($input['staff_id'] ?? null, 'staff_id'); }
        catch (ValidationException $e) { $errors['staff_id'] = $e->getMessage(); }
        // recorded_by is now auto-assigned from session, not accepted from client
        // try { $recordedBy = wasteOptionalPositiveInt($input['recorded_by'] ?? null, 'recorded_by'); }
        // catch (ValidationException $e) { $errors['recorded_by'] = $e->getMessage(); }
        try { $itemName = wasteOptionalString($input['item_name'] ?? '', 150); }
        catch (ValidationException $e) { $errors['item_name'] = $e->getMessage(); }
        try { $inventoryItemId = wasteOptionalPositiveInt($input['inventory_id'] ?? null, 'inventory_id'); }
        catch (ValidationException $e) { $errors['inventory_id'] = $e->getMessage(); }
        // unit_cost is optional, defaults to 0
        try { $unitCost = wasteOptionalNumber($input['unit_cost'] ?? null, 'unit_cost'); }
        catch (ValidationException $e) { $errors['unit_cost'] = $e->getMessage(); }

        if (!empty($errors) || ($itemName === '' && $inventoryItemId === null)) {
            $errors = $errors ?: ['item_name' => 'Either item_name or inventory_id is required'];
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid breakage data',
                'details' => $errors
            ]);
            http_response_code(422);
            exit;
        }

        // Auto-assign recorded_by from current session
        $recordedBy = currentUserId();

        // Require either a typed item name or an inventory item
        if ($itemName === '' && !$inventoryItemId) {
            echo json_encode([
                'ok' => false,
                'error' => 'Either item_name or inventory_id is required'
            ]);
            http_response_code(422);
            exit;
        }

        $item = null;
        if ($inventoryItemId) {
            $item = fetchOne("SELECT * FROM inventory_items WHERE inventory_id = ?", [$inventoryItemId]);
            if (!$item) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Inventory item not found'
                ]);
                http_response_code(404);
                exit;
            }

            $currentStock = (float) ($item['stock_quantity'] ?? 0);
            if ($currentStock < $quantity && !cfg('allow_negative_stock')) {
                echo json_encode([
                    'ok' => false,
                    'error' => "Insufficient stock. Available: {$currentStock}"
                ]);
                http_response_code(422);
                exit;
            }
        } else {
            // Free-text item: look up matching inventory item by name (optional),
            // but never fail when there is no match - typed items don't need a FK.
            $item = fetchOne(
                "SELECT * FROM inventory_items WHERE item_name = ? AND is_active = 1",
                [$itemName]
            );
            if ($item) {
                $inventoryItemId = (int) $item['inventory_id'];
            }
        }

        // Default unit_cost to 0 if null
        $unitCost = $unitCost ?? 0.00;

        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Record breakage (inventory_id is NULL for typed items not in inventory_items; reported_at is auto-set by DB default CURRENT_TIMESTAMP)
            query(
                "INSERT INTO staff_breakage_records (inventory_id, item_name, user_id, quantity, description, staff_id, recorded_by, unit_cost)
                 VALUES (?,?,?,?,?,?,?,?)",
                [$inventoryItemId, $itemName !== '' ? $itemName : null, currentUserId(), $quantity, $description, $staffId, $recordedBy, $unitCost]
            );

            $breakageId = (int) db()->lastInsertId();

            if ($inventoryItemId) {
                // Update stock
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                    [$quantity, $inventoryItemId]
                );

                // Record stock movement
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$inventoryItemId, 'waste', -$quantity, 'Breakage: ' . $description, currentUserId()]
                );
            }

            audit_log('breakage.record', 'inventory_item', $inventoryItemId, [
                'item_name' => $itemName,
                'quantity' => $quantity,
                'description' => $description,
                'staff_id' => $staffId,
                'recorded_by' => $recordedBy
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'breakage_id' => $breakageId,
                    'inventory_id' => $inventoryItemId,
                    'item_name' => $itemName !== '' ? $itemName : ($item['item_name'] ?? null),
                    'quantity' => $quantity,
                    'description' => $description,
                    'staff_id' => $staffId,
                    'recorded_by' => $recordedBy,
                    'unit_cost' => $unitCost
                ]
            ]);
            http_response_code(201);

        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Breakage record error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to record breakage'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/waste - List waste records (exact /waste only; sub-routes like /waste/users handled below)
if ($method === 'GET' && preg_match('#^/waste/?$#', $_SERVER['PATH_INFO'] ?? '')) {
    try {
        requireLogin();
        requirePermission('waste.record');

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        $waste = fetchAll(
            "SELECT wr.*, i.item_name, i.unit as stock_unit, mc.category_name,
                    u.first_name, u.last_name, u.username,
                    rb.first_name as recorded_by_first, rb.last_name as recorded_by_last, rb.username as recorded_by_username
             FROM waste_records wr
             JOIN inventory_items i ON i.inventory_id = wr.inventory_id
             LEFT JOIN menu_categories mc ON mc.category_id = i.inventory_category_id
             LEFT JOIN users u ON u.user_id = wr.user_id
             LEFT JOIN users rb ON rb.user_id = wr.recorded_by
             ORDER BY wr.recorded_at DESC
             LIMIT $perPage OFFSET $offset"
        );

        $total = (int) fetchColumn("SELECT COUNT(*) FROM waste_records");

        echo json_encode([
            'ok' => true,
            'data' => [
                'waste' => $waste,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Waste list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve waste records'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/breakage - List breakage records (exact /breakage only; sub-routes like /breakage/users handled below)
if ($method === 'GET' && preg_match('#^/breakage/?$#', $_SERVER['PATH_INFO'] ?? '')) {
    try {
        requireLogin();
        requirePermission('breakage.record');

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        $breakage = fetchAll(
            "SELECT sb.*, COALESCE(NULLIF(sb.item_name, ''), i.item_name) AS item_name, i.unit as stock_unit,
                    u.first_name, u.last_name, u.username,
                    s.first_name as staff_first, s.last_name as staff_last, s.username as staff_username,
                    rb.first_name as recorded_by_first, rb.last_name as recorded_by_last, rb.username as recorded_by_username
             FROM staff_breakage_records sb
             LEFT JOIN inventory_items i ON i.inventory_id = sb.inventory_id
             LEFT JOIN users u ON u.user_id = sb.user_id
             LEFT JOIN users s ON s.user_id = sb.staff_id
             LEFT JOIN users rb ON rb.user_id = sb.recorded_by
             ORDER BY sb.reported_at DESC
             LIMIT $perPage OFFSET $offset"
        );

        $total = (int) fetchColumn("SELECT COUNT(*) FROM staff_breakage_records");

        echo json_encode([
            'ok' => true,
            'data' => [
                'breakage' => $breakage,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Breakage list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve breakage records'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/waste/{id} - Update waste record
if ($method === 'PUT' && preg_match('#^/waste/(\d+)$#', $_SERVER['PATH_INFO'] ?? '', $m)) {
    try {
        requireLogin();
        requirePermission('waste.record');

        $wasteId = (int) $m[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $existing = fetchOne("SELECT * FROM waste_records WHERE waste_id = ?", [$wasteId]);
        if (!$existing) {
            echo json_encode(['ok' => false, 'error' => 'Waste record not found']);
            http_response_code(404);
            exit;
        }

        $inventoryItemId = (int) ($input['inventory_id'] ?? $existing['inventory_id']);
        $quantity = (float) ($input['quantity'] ?? $existing['quantity']);
        $reason = trim((string) ($input['reason'] ?? $existing['reason']));
        $unitCost = array_key_exists('unit_cost', $input)
            ? ($input['unit_cost'] !== null && $input['unit_cost'] !== '' ? (float) $input['unit_cost'] : 0.00)
            : ($existing['unit_cost'] !== null ? (float) $existing['unit_cost'] : 0.00);
        // recorded_by is not updated from client - it stays as originally recorded
        $recordedBy = $existing['recorded_by'] ?? currentUserId();

        if ($quantity <= 0 || $reason === '') {
            echo json_encode(['ok' => false, 'error' => 'Invalid waste data']);
            http_response_code(422);
            exit;
        }

        $item = fetchOne("SELECT * FROM inventory_items WHERE inventory_id = ?", [$inventoryItemId]);
        if (!$item) {
            echo json_encode(['ok' => false, 'error' => 'Inventory item not found']);
            http_response_code(404);
            exit;
        }

        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Adjust stock by the quantity delta
            $delta = $quantity - (float) $existing['quantity'];
            if (abs($delta) > 0.0001) {
                $newStock = (float) $item['stock_quantity'] - $delta;
                if ($newStock < 0 && !cfg('allow_negative_stock')) {
                    throw new Exception("Insufficient stock. Available: {$item['stock_quantity']}");
                }
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                    [$delta, $inventoryItemId]
                );
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$inventoryItemId, 'waste', -$delta, 'Waste adjustment: ' . $reason, currentUserId()]
                );
            }

            query(
                "UPDATE waste_records SET inventory_id = ?, quantity = ?, reason = ?, unit_cost = ?, recorded_by = ?
                 WHERE waste_id = ?",
                [$inventoryItemId, $quantity, $reason, $unitCost, $recordedBy, $wasteId]
            );

            audit_log('waste.update', 'waste_record', $wasteId, [
                'quantity' => $quantity,
                'reason' => $reason,
                'unit_cost' => $unitCost,
                'recorded_by' => $recordedBy
            ]);

            $pdo->commit();

            echo json_encode(['ok' => true, 'data' => ['waste_id' => $wasteId]]);
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (Exception $e) {
        error_log("Waste update error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage() ?: 'Failed to update waste record'
        ]);
        http_response_code($e->getMessage() && str_starts_with($e->getMessage(), 'Insufficient') ? 422 : 500);
    }
    exit;
}

// PUT /api/breakage/{id} - Update breakage record (accepts free-text item_name)
if ($method === 'PUT' && preg_match('#^/breakage/(\d+)$#', $_SERVER['PATH_INFO'] ?? '', $m)) {
    try {
        requireLogin();
        requirePermission('breakage.record');

        $breakageId = (int) $m[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $existing = fetchOne("SELECT * FROM staff_breakage_records WHERE breakage_id = ?", [$breakageId]);
        if (!$existing) {
            echo json_encode(['ok' => false, 'error' => 'Breakage record not found']);
            http_response_code(404);
            exit;
        }

        $itemName = trim((string) ($input['item_name'] ?? $existing['item_name'] ?? ''));
        $inventoryItemId = array_key_exists('inventory_id', $input)
            ? ($input['inventory_id'] !== null ? (int) $input['inventory_id'] : null)
            : ($existing['inventory_id'] !== null ? (int) $existing['inventory_id'] : null);
        $quantity = (float) ($input['quantity'] ?? $existing['quantity']);
        $description = trim((string) ($input['description'] ?? $existing['description']));
        if ($description === '') {
            $description = 'Breakage recorded';
        }
        $staffId = array_key_exists('staff_id', $input)
            ? ($input['staff_id'] !== null ? (int) $input['staff_id'] : null)
            : ($existing['staff_id'] !== null ? (int) $existing['staff_id'] : null);
        $unitCost = array_key_exists('unit_cost', $input)
            ? ($input['unit_cost'] !== null && $input['unit_cost'] !== '' ? (float) $input['unit_cost'] : 0.00)
            : ($existing['unit_cost'] !== null ? (float) $existing['unit_cost'] : 0.00);
        // recorded_by is not updated from client - it stays as originally recorded
        $recordedBy = $existing['recorded_by'] ?? currentUserId();

        if ($quantity <= 0 || ($itemName === '' && !$inventoryItemId)) {
            echo json_encode(['ok' => false, 'error' => 'Invalid breakage data']);
            http_response_code(422);
            exit;
        }

        // Resolve inventory item by id, or optionally by typed name match
        $item = null;
        if ($inventoryItemId) {
            $item = fetchOne("SELECT * FROM inventory_items WHERE inventory_id = ?", [$inventoryItemId]);
            if (!$item) {
                echo json_encode(['ok' => false, 'error' => 'Inventory item not found']);
                http_response_code(404);
                exit;
            }
        } elseif ($itemName !== '') {
            $item = fetchOne(
                "SELECT * FROM inventory_items WHERE item_name = ? AND is_active = 1",
                [$itemName]
            );
            if ($item) {
                $inventoryItemId = (int) $item['inventory_id'];
            }
        }

        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Adjust stock by the quantity delta (only for inventory-linked records)
            if ($inventoryItemId) {
                $delta = $quantity - (float) $existing['quantity'];
                if (abs($delta) > 0.0001) {
                    $newStock = (float) $item['stock_quantity'] - $delta;
                    if ($newStock < 0 && !cfg('allow_negative_stock')) {
                        throw new Exception("Insufficient stock. Available: {$item['stock_quantity']}");
                    }
                    query(
                        "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                        [$delta, $inventoryItemId]
                    );
                    query(
                        "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                         VALUES (?,?,?,?,?)",
                        [$inventoryItemId, 'waste', -$delta, 'Breakage adjustment: ' . $description, currentUserId()]
                    );
                }
            }

            query(
                "UPDATE staff_breakage_records
                 SET inventory_id = ?, item_name = ?, quantity = ?, description = ?, staff_id = ?, recorded_by = ?, unit_cost = ?
                 WHERE breakage_id = ?",
                [
                    $inventoryItemId,
                    $itemName !== '' ? $itemName : null,
                    $quantity,
                    $description,
                    $staffId,
                    $recordedBy,
                    $unitCost,
                    $breakageId
                ]
            );

            audit_log('breakage.update', 'breakage_record', $breakageId, [
                'item_name' => $itemName,
                'quantity' => $quantity,
                'description' => $description,
                'staff_id' => $staffId,
                'recorded_by' => $recordedBy
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'breakage_id' => $breakageId,
                    'inventory_id' => $inventoryItemId,
                    'item_name' => $itemName !== '' ? $itemName : ($item['item_name'] ?? null),
                    'unit_cost' => $unitCost
                ]
            ]);
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (Exception $e) {
        error_log("Breakage update error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage() ?: 'Failed to update breakage record'
        ]);
        http_response_code($e->getMessage() && str_starts_with($e->getMessage(), 'Insufficient') ? 422 : 500);
    }
    exit;
}

// GET /api/waste/users - Get users for dropdown (role_id 1=Admin, 4=Manager)
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/waste/users')) {
    try {
        requireLogin();

        $users = fetchAll(
            "SELECT user_id, first_name, last_name, username
             FROM users
             WHERE is_active = 1 AND role_id IN (1, 4)
             ORDER BY first_name, last_name"
        );

        // Format display name
        foreach ($users as &$user) {
            $fullName = trim(($user['first_name'] ?? '') . ' ' . ($user['last_name'] ?? ''));
            $user['display_name'] = $fullName ?: $user['username'];
        }
        unset($user);

        echo json_encode([
            'ok' => true,
            'data' => ['users' => $users]
        ]);
    } catch (Exception $e) {
        error_log("Waste users error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve users'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/breakage/users - Get all active users for staff dropdown
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/breakage/users')) {
    try {
        requireLogin();

        $users = fetchAll(
            "SELECT user_id, first_name, last_name, username
             FROM users
             WHERE is_active = 1
             ORDER BY first_name, last_name"
        );

        // Format display name
        foreach ($users as &$user) {
            $fullName = trim(($user['first_name'] ?? '') . ' ' . ($user['last_name'] ?? ''));
            $user['display_name'] = $fullName ?: $user['username'];
        }
        unset($user);

        echo json_encode([
            'ok' => true,
            'data' => ['users' => $users]
        ]);
    } catch (Exception $e) {
        error_log("Breakage users error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve users'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/waste/inventory-items - Get inventory items for waste/breakage forms
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/waste/inventory-items')) {
    try {
        requireLogin();

        $items = fetchAll(
            "SELECT inventory_id, item_name, unit, stock_quantity
             FROM inventory_items
             WHERE is_active = 1
             ORDER BY item_name"
        );

        echo json_encode([
            'ok' => true,
            'data' => ['items' => $items]
        ]);
    } catch (Exception $e) {
        error_log("Waste inventory items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve inventory items'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/waste/{id} - Delete waste record
if ($method === 'DELETE' && preg_match('#^/waste/(\d+)$#', $_SERVER['PATH_INFO'] ?? '', $m)) {
    try {
        requireLogin();
        requirePermission('waste.record');

        $wasteId = (int) $m[1];

        // Get existing record
        $existing = fetchOne("SELECT * FROM waste_records WHERE waste_id = ?", [$wasteId]);
        if (!$existing) {
            echo json_encode(['ok' => false, 'error' => 'Waste record not found']);
            http_response_code(404);
            exit;
        }

        // Restore inventory if inventory_id exists
        $inventoryItemId = $existing['inventory_id'] !== null ? (int) $existing['inventory_id'] : null;
        $quantityToRestore = (float) ($existing['quantity'] ?? 0);

        $pdo = db();
        $pdo->beginTransaction();

        try {
            if ($inventoryItemId) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                    [$quantityToRestore, $inventoryItemId]
                );

                // Reverse stock movement
                query(
                    "INSERT INTO stock_movements (inventory_id, user_id, movement_type, quantity_changed, remarks, is_reversal)
                     VALUES (?, ?, 'waste', ?, 'Waste record deletion reversal', 1)",
                    [$inventoryItemId, currentUserId(), $quantityToRestore]
                );
            }

            // Delete record
            query("DELETE FROM waste_records WHERE waste_id = ?", [$wasteId]);

            audit_log('waste.delete', 'waste_record', $wasteId, [
                'quantity_restored' => $quantityToRestore,
                'deleted_by' => currentUserId()
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => ['waste_id' => $wasteId]
            ]);
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (Exception $e) {
        error_log("Waste delete error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete waste record'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/breakage/{id} - Delete breakage record
if ($method === 'DELETE' && preg_match('#^/breakage/(\d+)$#', $_SERVER['PATH_INFO'] ?? '', $m)) {
    try {
        requireLogin();
        requirePermission('breakage.record');

        $breakageId = (int) $m[1];

        // Get existing record
        $existing = fetchOne("SELECT * FROM staff_breakage_records WHERE breakage_id = ?", [$breakageId]);
        if (!$existing) {
            echo json_encode(['ok' => false, 'error' => 'Breakage record not found']);
            http_response_code(404);
            exit;
        }

        // Restore inventory if inventory_id exists
        $inventoryItemId = $existing['inventory_id'] !== null ? (int) $existing['inventory_id'] : null;
        $quantityToRestore = (float) ($existing['quantity'] ?? 0);

        $pdo = db();
        $pdo->beginTransaction();

        try {
            if ($inventoryItemId) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                    [$quantityToRestore, $inventoryItemId]
                );

                // Reverse stock movement
                query(
                    "INSERT INTO stock_movements (inventory_id, user_id, movement_type, quantity_changed, remarks, is_reversal)
                     VALUES (?, ?, 'waste', ?, 'Breakage record deletion reversal', 1)",
                    [$inventoryItemId, currentUserId(), $quantityToRestore]
                );
            }

            // Delete record
            query("DELETE FROM staff_breakage_records WHERE breakage_id = ?", [$breakageId]);

            audit_log('breakage.delete', 'breakage_record', $breakageId, [
                'quantity_restored' => $quantityToRestore,
                'deleted_by' => currentUserId()
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => ['breakage_id' => $breakageId]
            ]);
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (Exception $e) {
        error_log("Breakage delete error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete breakage record'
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