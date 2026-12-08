<?php
/**
 * Delivery Records API Endpoints
 * Manages delivery records linked to orders table, tracks delivery status and notes.
 * Supports listing, creating, and updating delivery records for takeaways.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

/**
 * Idempotent migration: adds the is_beginning_inventory flag to delivery_records.
 * 1 = delivery restocks via BEGINNING INV (out-of-stock items)
 * 0 = standard TRANSFER IN restock (well/low stock items)
 */
function ensureDeliveryBeginningInvColumn(): void
{
    static $done = false;
    if ($done) {
        return;
    }
    try {
        $exists = fetchOne(
            "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'delivery_records'
               AND COLUMN_NAME = 'is_beginning_inventory'"
        );
        if (!$exists) {
            query(
                "ALTER TABLE delivery_records
                 ADD COLUMN is_beginning_inventory TINYINT(1) NOT NULL DEFAULT 0
                 AFTER rejects"
            );
        }
        $done = true;
    } catch (Exception $e) {
        error_log("ensureDeliveryBeginningInvColumn: " . $e->getMessage());
    }
}

// GET /api/delivery - List delivery records
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/delivery')) {
    try {
        requireLogin();
        requirePermission('view_inventory');

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        $filters = [];
        if (!empty($_GET['status'])) {
            $filters['dr.status'] = $_GET['status'];
        }
        if (!empty($_GET['inventory_id'])) {
            $filters['dr.inventory_id'] = (int) $_GET['inventory_id'];
        }

        $baseSql = "SELECT dr.*, i.item_name, i.unit, i.inventory_category_id, i.min_stock, i.stock_quantity,
                           mc.category_name, u.first_name, u.last_name
                    FROM delivery_records dr
                    JOIN inventory_items i ON i.inventory_id = dr.inventory_id
                    LEFT JOIN menu_categories mc ON mc.category_id = i.inventory_category_id
                    LEFT JOIN users u ON u.user_id = dr.recorded_by";

        // Date range filter (Delivery History modal: daily / monthly / yearly views)
        $dateConditions = [];
        if (!empty($_GET['date_from'])) {
            $dateConditions[] = "dr.delivery_date >= ?";
            $paramsDate[] = $_GET['date_from'];
        }
        if (!empty($_GET['date_to'])) {
            $dateConditions[] = "dr.delivery_date < DATE_ADD(?, INTERVAL 1 DAY)";
            $paramsDate[] = $_GET['date_to'];
        }
        // Track whether the base SQL already has a WHERE clause so applyFilter
        // (which appends its own "WHERE") stays syntactically valid.
        $hasDateWhere = !empty($dateConditions);
        if ($hasDateWhere) {
            $baseSql .= " WHERE " . implode(" AND ", $dateConditions);
        }
        $params = $paramsDate ?? [];

        // When a date WHERE is already present, fold the simple equality
        // filters in manually (applyFilter would add a second WHERE).
        if ($hasDateWhere && !empty($filters)) {
            foreach ($filters as $column => $value) {
                $baseSql .= " AND $column = ?";
                $params[] = $value;
            }
            [$sql, $params] = [$baseSql, $params];
        } else {
            [$sql, $params] = applyFilter($baseSql, $filters, $params);
        }

        // Count
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) fetchColumn($countSql, $params) ?: 0;

        // Add ORDER BY and pagination
        $sql .= " ORDER BY dr.delivery_date DESC LIMIT $perPage OFFSET $offset";

        $deliveries = fetchAll($sql, $params);

        // Transform status values to match frontend expectations (Confirm -> Confirmed)
        foreach ($deliveries as &$d) {
            if ($d['status'] === 'Confirm') {
                $d['status'] = 'Confirmed';
            }
            // Beginning Inventory flag: out-of-stock items record restock as BEGINNING INV
            // (auto-detect legacy rows: transfer_in = 0 and stock was 0 at request time)
            if (!isset($d['is_beginning_inventory'])) {
                $d['is_beginning_inventory'] = ((int) $d['transfer_in'] === 0 && (float) $d['beginning_inv'] > 0) ? 1 : 0;
            }
            // Extract just the date portion for date filtering
            if (!empty($d['delivery_date'])) {
                $d['delivery_date'] = substr($d['delivery_date'], 0, 10);
            }
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'deliveries' => $deliveries,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Delivery list error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve delivery records'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/delivery - Create delivery record
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/delivery')) {
    try {
        requireLogin();
        requirePermission('stock_in');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'inventory_id' => ['required', 'positiveInteger'],
            'beginning_inv' => ['nullable', 'numeric'],
            'transfer_in' => ['nullable', 'numeric'],
            'rejects' => ['nullable', 'numeric'],
            'status' => ['required', 'in:Confirm,Confirmed,Not Delivered,Partial,New Menu'],
            'delivery_date' => ['nullable', 'date'],
            'is_beginning_inventory' => ['nullable', 'numeric'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid delivery data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $inventoryId = $validation['data']['inventory_id'];
        $beginningInv = $validation['data']['beginning_inv'] ?? 0;
        $transferIn = $validation['data']['transfer_in'] ?? 0;
        $rejects = $validation['data']['rejects'] ?? 0;
        $status = $validation['data']['status'];
        // Optional delivery date (defaults to now when not provided)
        $deliveryDate = $validation['data']['delivery_date'] ?? null;
        // Beginning Inventory flag: out-of-stock deliveries restock via BEGINNING INV not TRANSFER IN
        $isBeginningInventory = !empty($validation['data']['is_beginning_inventory']) ? 1 : 0;
        // Normalize status: frontend sends "Confirmed" but DB expects "Confirm"
        if ($status === 'Confirmed') $status = 'Confirm';

        $item = fetchOne("SELECT * FROM inventory_items WHERE inventory_id = ?", [$inventoryId]);
        if (!$item) {
            echo json_encode([
                'ok' => false,
                'error' => 'Inventory item not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Ensure the schema has the flag column (idempotent migration)
        ensureDeliveryBeginningInvColumn();

        $result = query(
            "INSERT INTO delivery_records (inventory_id, beginning_inv, transfer_in, rejects, status, recorded_by, delivery_date, is_beginning_inventory)
             VALUES (?,?,?,?,?,?,?,?)",
            [$inventoryId, $beginningInv, $transferIn, $rejects, $status, currentUserId(), $deliveryDate, $isBeginningInventory]
        );

        $deliveryId = (int) db()->lastInsertId();

        // If confirmed, update stock
        if ($status === 'Confirm') {
            // Beginning Inventory mode: delivered qty lands in beginning_inv, not transfer_in
            $netQty = $isBeginningInventory
                ? ($beginningInv - $rejects)
                : ($transferIn - $rejects);
            if ($netQty > 0) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                    [$netQty, $inventoryId]
                );

                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$inventoryId, 'stock_in', $netQty, $isBeginningInventory ? 'Delivery confirmed (beginning inv)' : 'Delivery confirmed', currentUserId()]
                );
            }
        }

        audit_log('delivery.create', 'inventory_item', $inventoryId, [
            'delivery_id' => $deliveryId,
            'status' => $status,
            'transfer_in' => $transferIn,
            'beginning_inv' => $beginningInv,
            'is_beginning_inventory' => $isBeginningInventory,
            'rejects' => $rejects,
            'recorded_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'delivery_id' => $deliveryId,
                'inventory_id' => $inventoryId,
                'beginning_inv' => $beginningInv,
                'transfer_in' => $transferIn,
                'rejects' => $rejects,
                'is_beginning_inventory' => $isBeginningInventory,
                'status' => $status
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
        error_log("Delivery create error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create delivery record'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/delivery/{id} - Update delivery record
if ($method === 'PUT' && preg_match('|/delivery/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('stock_in');

        $deliveryId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'status' => ['required', 'in:Confirm,Confirmed,Not Delivered,Partial,New Menu'],
            'transfer_in' => ['nullable', 'numeric'],
            'rejects' => ['nullable', 'numeric'],
            'beginning_inv' => ['nullable', 'numeric'],
            // Inline Edit (REF "Delivery Management"): item-level fields shown
            // in the delivery row are editable and propagate to inventory_items
            'item_name' => ['nullable', 'max:150'],
            'unit' => ['nullable', 'max:20'],
            'min_stock' => ['nullable', 'numeric'],
            'inventory_id' => ['nullable', 'positiveInteger'],
            'delivery_date' => ['nullable', 'date'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid delivery data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        // Get existing delivery
        $delivery = fetchOne("SELECT * FROM delivery_records WHERE delivery_id = ?", [$deliveryId]);
        if (!$delivery) {
            echo json_encode([
                'ok' => false,
                'error' => 'Delivery record not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Ensure the schema has the flag column (idempotent migration)
        ensureDeliveryBeginningInvColumn();

        $oldStatus = $delivery['status'];
        $newStatus = $validation['data']['status'];
        // Normalize status: frontend sends "Confirmed" but DB expects "Confirm"
        if ($newStatus === 'Confirmed') $newStatus = 'Confirm';
        $transferIn = $validation['data']['transfer_in'] ?? $delivery['transfer_in'];
        $rejects = $validation['data']['rejects'] ?? $delivery['rejects'];
        // Beginning Inventory mode is fixed at creation; the record's flag is authoritative
        $isBeginningInventory = (int) !empty($delivery['is_beginning_inventory']);
        // Frontend may re-send beginning_inv for out-of-stock (Beginning Inventory) confirmations
        $beginningInv = $validation['data']['beginning_inv'] ?? $delivery['beginning_inv'];

        // Inline Edit (REF): item-level fields propagate to inventory_items.
        // The row shows the linked inventory item's name/UOM/min stock, so an
        // edit there is an inventory edit - the delivery record joins live.
        $linkedItem = fetchOne(
            "SELECT item_name, unit, min_stock FROM inventory_items WHERE inventory_id = ?",
            [$delivery['inventory_id']]
        );
        $inventoryUpdate = [];
        if ($linkedItem) {
            if (array_key_exists('item_name', $validation['data'])
                && trim((string) $validation['data']['item_name']) !== ''
                && trim((string) $validation['data']['item_name']) !== (string) $linkedItem['item_name']) {
                $inventoryUpdate['item_name'] = trim((string) $validation['data']['item_name']);
            }
            if (array_key_exists('unit', $validation['data']) && (string) $validation['data']['unit'] !== ''
                && trim((string) $validation['data']['unit']) !== (string) $linkedItem['unit']) {
                $inventoryUpdate['unit'] = trim((string) $validation['data']['unit']);
            }
            if (isset($validation['data']['min_stock'])
                && (float) $validation['data']['min_stock'] !== (float) $linkedItem['min_stock']) {
                $inventoryUpdate['min_stock'] = (float) $validation['data']['min_stock'];
            }
        }
        if (!empty($inventoryUpdate)) {
            $setSql = implode(', ', array_map(
                fn($k) => "$k = ?",
                array_keys($inventoryUpdate)
            ));
            query(
                "UPDATE inventory_items SET $setSql WHERE inventory_id = ?",
                [...array_values($inventoryUpdate), $delivery['inventory_id']]
            );
        }

        // Block cancel (flipping to "New Menu") if item's live stock is still 0
        // "New Menu" is the cancel action - user is removing the pending delivery
        $pendingStatuses = ['Not Delivered', 'Partial'];
        if (in_array($oldStatus, $pendingStatuses, true) && $newStatus === 'New Menu') {
            $item = fetchOne("SELECT stock_quantity FROM inventory_items WHERE inventory_id = ?", [$delivery['inventory_id']]);
            if ($item && (float) $item['stock_quantity'] <= 0) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Cannot cancel: item is still out of stock. Restock first or confirm delivery.'
                ]);
                http_response_code(409);
                exit;
            }
        }

        // Update record; delivery_date is editable via Inline Edit (REF)
        $deliveryUpdateSql = "UPDATE delivery_records SET status = ?, transfer_in = ?, rejects = ?, beginning_inv = ?, is_beginning_inventory = ?";
        $deliveryUpdateParams = [$newStatus, $transferIn, $rejects, $beginningInv, $isBeginningInventory];
        if (!empty($validation['data']['delivery_date'])) {
            $deliveryUpdateSql .= ", delivery_date = ?";
            $deliveryUpdateParams[] = $validation['data']['delivery_date'] . ' ' . date('H:i:s', strtotime($delivery['delivery_date']));
        }
        $deliveryUpdateSql .= " WHERE delivery_id = ?";
        $deliveryUpdateParams[] = $deliveryId;
        query($deliveryUpdateSql, $deliveryUpdateParams);

        // Handle stock update for status change
        // Use normalized status for comparison
        $oldStatusNorm = $oldStatus === 'Confirm' ? 'Confirmed' : $oldStatus;
        $newStatusNorm = $newStatus === 'Confirm' ? 'Confirmed' : $newStatus;

        // Delivered quantity depends on the restock mode:
        // Beginning Inventory (out of stock) -> beginning_inv; Transfer In (default) -> transfer_in
        // For Partial, the frontend sends the ACTUAL received quantity in transfer_in/beginning_inv
        // For Confirmed, the frontend sends the FULL ordered quantity
        // For Not Delivered (washout), the frontend sends 0
        if ($isBeginningInventory) {
            $newNetQty = $beginningInv - $rejects;
            $oldNetQty = (float) $delivery['beginning_inv'] - (float) $delivery['rejects'];
        } else {
            $newNetQty = $transferIn - $rejects;
            $oldNetQty = (float) $delivery['transfer_in'] - (float) $delivery['rejects'];
        }

        // Statuses that add stock to inventory when transitioning TO them
        $stockAddingStatuses = ['Confirmed', 'Partial'];

        if (!in_array($oldStatusNorm, $stockAddingStatuses, true) && in_array($newStatusNorm, $stockAddingStatuses, true)) {
            // Was not Confirmed/Partial, now Confirmed/Partial - add stock
            // For Partial: $newNetQty is the ACTUAL received quantity (from inline field)
            // For Confirmed: $newNetQty is the FULL ordered quantity
            if ($newNetQty > 0) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                    [$newNetQty, $delivery['inventory_id']]
                );

                $remarks = $isBeginningInventory ? 'Delivery confirmed (beginning inv)' : 'Delivery confirmed (updated)';
                if ($newStatusNorm === 'Partial') {
                    $remarks = $isBeginningInventory ? 'Partial delivery confirmed (beginning inv)' : 'Partial delivery confirmed';
                }
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$delivery['inventory_id'], 'stock_in', $newNetQty, $remarks, currentUserId()]
                );
            }
        } elseif (in_array($oldStatusNorm, $stockAddingStatuses, true) && !in_array($newStatusNorm, $stockAddingStatuses, true)) {
            // Was Confirmed/Partial, now not Confirmed/Partial (Not Delivered or New Menu) - REMOVE stock
            // Washout: reverse the previously added stock ($oldNetQty)
            if ($oldNetQty > 0) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                    [$oldNetQty, $delivery['inventory_id']]
                );

                $remarks = $isBeginningInventory ? 'Delivery washed out (beginning inv)' : 'Delivery washed out';
                if ($oldStatusNorm === 'Partial') {
                    $remarks = $isBeginningInventory ? 'Partial delivery washed out (beginning inv)' : 'Partial delivery washed out';
                }
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$delivery['inventory_id'], 'stock_out', -$oldNetQty, $remarks, currentUserId()]
                );
            }
        } elseif (in_array($oldStatusNorm, $stockAddingStatuses, true) && in_array($newStatusNorm, $stockAddingStatuses, true)) {
            // Inline Edit (REF): a confirmed/partial delivery whose delivered quantity
            // changed stays confirmed/partial - apply the delta so stock matches.
            // For Partial: delta is the change in actual received quantity
            // For Confirmed: delta is the change in ordered quantity
            $delta = $newNetQty - $oldNetQty;
            if (abs($delta) > 0.0001) {
                $movementType = $delta > 0 ? 'stock_in' : 'stock_out';
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                    [$delta, $delivery['inventory_id']]
                );
                $remarks = $isBeginningInventory ? 'Delivery edited (beginning inv delta)' : 'Delivery edited (quantity delta)';
                if ($oldStatusNorm === 'Partial' || $newStatusNorm === 'Partial') {
                    $remarks = $isBeginningInventory ? 'Partial delivery edited (beginning inv delta)' : 'Partial delivery edited (quantity delta)';
                }
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?,?,?,?,?)",
                    [$delivery['inventory_id'], $movementType, $delta, $remarks, currentUserId()]
                );
            }
        }

        audit_log('delivery.update', 'inventory_item', $delivery['inventory_id'], [
            'delivery_id' => $deliveryId,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
            'is_beginning_inventory' => $isBeginningInventory,
            'item_fields_updated' => array_keys($inventoryUpdate),
            'updated_by' => currentUserId()
        ]);

        // Return status in frontend format (Confirmed instead of Confirm)
        $returnStatus = $newStatus === 'Confirm' ? 'Confirmed' : $newStatus;
        echo json_encode([
            'ok' => true,
            'data' => [
                'delivery_id' => $deliveryId,
                'status' => $returnStatus
            ]
        ]);

    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Delivery update error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update delivery record'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/delivery/{id} - Delete delivery record
if ($method === 'DELETE' && preg_match('|/delivery/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('stock_in');

        $deliveryId = (int) $matches[1];

        // Get existing delivery
        $delivery = fetchOne("SELECT * FROM delivery_records WHERE delivery_id = ?", [$deliveryId]);
        if (!$delivery) {
            echo json_encode([
                'ok' => false,
                'error' => 'Delivery record not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Intentional admin deletion is never 409-blocked: the confirm modal
        // is the guard. A pending (Not Delivered/Partial) record holds no
        // stock, so deleting it is side-effect free; a confirmed record has
        // its stock reversed below.

        // If was confirmed, restore inventory stock
        if ($delivery['status'] === 'Confirm') {
            // Beginning Inventory mode reversed from beginning_inv, Transfer In mode from transfer_in
            $isBeginningInventory = !empty($delivery['is_beginning_inventory']);
            $netQty = $isBeginningInventory
                ? ((float) $delivery['beginning_inv'] - (float) $delivery['rejects'])
                : ((float) $delivery['transfer_in'] - (float) $delivery['rejects']);
            if ($netQty > 0) {
                query(
                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                    [$netQty, $delivery['inventory_id']]
                );
                query(
                    "INSERT INTO stock_movements (inventory_id, movement_type, quantity_changed, remarks, user_id)
                     VALUES (?, 'stock_out', ?, ?, ?)",
                    [$delivery['inventory_id'], -$netQty, 'Delivery deletion reversal', currentUserId()]
                );
            }
        }

        // Delete record
        query("DELETE FROM delivery_records WHERE delivery_id = ?", [$deliveryId]);

        audit_log('delivery.delete', 'delivery_record', $deliveryId, [
            'deleted_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => ['delivery_id' => $deliveryId]
        ]);

    } catch (Exception $e) {
        error_log("Delivery delete error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete delivery record'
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

