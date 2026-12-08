<?php
/**
 * Daily Inventory API
 *
 * GET  ?date=YYYY-MM-DD  Returns saved daily_inventory_logs rows for the date;
 *                        if none, initializes rows from active inventory_items
 *                        (beginning = prior day's saved actual_count, else live
 *                        stock; deliveries_in and waste_out auto-populated from
 *                        delivery/waste/breakage records on that date).
 * POST                   Upserts the submitted rows for report_date in a transaction.
 *
 * Column structure (11 columns):
 * ITEM NAME | BEGINNING INV | TOTAL QTY SOLD | WASTE | TRANSFER IN | TRANSFER OUT | REJECTS | MIN STOCK | ENDING INV | FINAL COUNT | DIFFERENCE
 * DIFFERENCE = Ending Inventory - Final Count
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

setCORS();
requireLogin();

$method = $_SERVER['REQUEST_METHOD'];

/**
 * Waste Log -> Daily Inventory sync helper.
 * Returns [$wasteMap, $breakageMap, $breakageByName] for the given date:
 * - $wasteMap[inventory_id]       = total waste_records quantity
 * - $breakageMap[inventory_id]    = total staff_breakage_records quantity (by id)
 * - $breakageByName[lowercased item_name] = total breakage (free-text items)
 */
function fetchDailyWasteMaps(string $date): array
{
    $wasteMap = [];
    $waste = fetchAll(
        "SELECT inventory_id, SUM(quantity) AS total_waste
         FROM waste_records
         WHERE DATE(recorded_at) = ?
         GROUP BY inventory_id",
        [$date]
    );
    foreach ($waste as $w) {
        $wasteMap[(int) $w['inventory_id']] = (float) $w['total_waste'];
    }

    $breakageMap = [];
    $breakageByName = [];
    $breakage = fetchAll(
        "SELECT inventory_id, item_name, SUM(quantity) AS total_breakage
         FROM staff_breakage_records
         WHERE DATE(reported_at) = ?
         GROUP BY inventory_id, item_name",
        [$date]
    );
    foreach ($breakage as $b) {
        if ($b['inventory_id']) {
            $breakageMap[(int) $b['inventory_id']] = ($breakageMap[(int) $b['inventory_id']] ?? 0) + (float) $b['total_breakage'];
        } elseif ($b['item_name']) {
            $breakageByName[mb_strtolower(trim($b['item_name']))] = ($breakageByName[mb_strtolower(trim($b['item_name']))] ?? 0) + (float) $b['total_breakage'];
        }
    }

    return [$wasteMap, $breakageMap, $breakageByName];
}

try {
    if ($method === 'GET') {

        $date = validateDate($_GET['date'] ?? date('Y-m-d')) ?? date('Y-m-d');

        // 1. Saved records exist? Return them, re-syncing waste from the Waste Log.
        $saved = fetchAll(
            "SELECT l.id, l.report_date, l.inventory_item_id, l.item_name, l.unit,
                    l.beginning_stock, l.deliveries_in, l.waste_out, l.used_qty,
                    l.transfer_out, l.rejects, l.minimum, l.actual_count, l.updated_at,
                    mc.category_name AS category
             FROM daily_inventory_logs l
             LEFT JOIN inventory_items i ON i.inventory_id = l.inventory_item_id
             LEFT JOIN menu_categories mc ON mc.category_id = i.inventory_category_id
             WHERE l.report_date = ?
             ORDER BY l.item_name",
            [$date]
        );

        if ($saved) {
            // Waste Log -> Daily Inventory sync: recompute waste_out from
            // waste_records + staff_breakage_records recorded on this date so
            // newly recorded (or deleted) waste always reflects in the report.
            [$wasteMap, $breakageMap, $breakageByName] = fetchDailyWasteMaps($date);

            // Beginning Inventory (out-of-stock) deliveries on this date add to BEGINNING INV
            $beginningDeliverySaved = fetchAll(
                "SELECT inventory_id,
                        SUM(CASE WHEN COALESCE(is_beginning_inventory, 0) = 1 THEN transfer_in ELSE 0 END) AS total_beginning
                 FROM delivery_records
                 WHERE DATE(delivery_date) = ?
                   AND status IN ('Confirm', 'Confirmed', 'Partial')
                 GROUP BY inventory_id",
                [$date]
            );
            $beginningDeliverySavedMap = [];
            foreach ($beginningDeliverySaved as $bd) {
                $beginningDeliverySavedMap[(int) $bd['inventory_id']] = (float) $bd['total_beginning'];
            }

            foreach ($saved as &$row) {
                $itemId = (int) $row['inventory_item_id'];

                // Sync the WASTE column with the Waste Log for this date
                $wasteOut = ($wasteMap[$itemId] ?? 0)
                    + ($breakageMap[$itemId] ?? 0)
                    + ($breakageByName[mb_strtolower(trim($row['item_name']))] ?? 0);

                if (abs($wasteOut - (float) ($row['waste_out'] ?? 0)) > 0.0001) {
                    query(
                        "UPDATE daily_inventory_logs SET waste_out = ? WHERE id = ?",
                        [$wasteOut, $row['id']]
                    );
                }

                $beginning = (float) ($row['beginning_stock'] ?? 0)
                    + ($beginningDeliverySavedMap[$itemId] ?? 0);
                $deliveriesIn = (float) ($row['deliveries_in'] ?? 0);
                $transferOut = (float) ($row['transfer_out'] ?? 0);
                $rejects = (float) ($row['rejects'] ?? 0);
                $usedQty = (float) ($row['used_qty'] ?? 0);
                $actualCountRaw = $row['actual_count'] ?? null;
                $actualCount = ($actualCountRaw === null || $actualCountRaw === '' || !is_numeric($actualCountRaw))
                    ? null : (float) $actualCountRaw;

                // Ending Inventory = Beginning + Transfer In - Transfer Out - Rejects - Total Qty Sold
                // If no movements and no final count, show blank (reset state)
                $hasMovements = ($deliveriesIn > 0) || ($transferOut > 0) || ($rejects > 0) || ($usedQty > 0) || ($wasteOut > 0);
                $endingInv = $hasMovements
                    ? $beginning + $deliveriesIn - $transferOut - $rejects - $usedQty
                    : 0;

                // Difference = Ending Inventory - Final Count
                // Handle null/unrecorded Final Count cleanly without NaN
                $difference = "";
                if ($actualCount !== null) {
                    $difference = $endingInv - $actualCount;
                }

                $row['waste_out'] = $wasteOut;
                $row['ending_inv'] = $endingInv;
                $row['final_count'] = $actualCount;
                $row['difference'] = $difference;
                $row['min_stock'] = (float) ($row['minimum'] ?? 0);
                $row['total_qty_sold'] = $usedQty;
                $row['transfer_in'] = $deliveriesIn;
                $row['waste'] = $wasteOut;
                $row['beginning_inv'] = $beginning;
            }
            unset($row);

            echo json_encode(['ok' => true, 'data' => $saved]);
            exit;
        }

        // 2. Initialize from active inventory items
        $rows = fetchAll(
            "SELECT i.inventory_id AS inventory_item_id,
                    i.item_name,
                    i.unit,
                    i.stock_quantity AS beginning_stock,
                    i.min_stock AS minimum,
                    mc.category_name AS category
             FROM inventory_items i
             LEFT JOIN menu_categories mc ON mc.category_id = i.inventory_category_id
             WHERE i.is_active = 1
             ORDER BY i.item_name"
        );

        if (!$rows) {
            echo json_encode(['ok' => true, 'data' => []]);
            exit;
        }

        // Beginning stock: prior day's saved actual_count, else live stock
        $priorDate = date('Y-m-d', strtotime($date . ' -1 day'));
        $prior = fetchAll(
            "SELECT inventory_item_id, actual_count
             FROM daily_inventory_logs
             WHERE report_date = ?",
            [$priorDate]
        );
        $priorMap = [];
        foreach ($prior as $p) {
            $priorMap[(int) $p['inventory_item_id']] = (float) $p['actual_count'];
        }

        // Deliveries on this date, split by restock mode:
        // - Beginning Inventory (out-of-stock items) -> BEGINNING INV column
        // - Transfer In (default, well/low stock)    -> TRANSFER IN column
        $deliveries = fetchAll(
            "SELECT inventory_id,
                    SUM(CASE WHEN COALESCE(is_beginning_inventory, 0) = 0 THEN transfer_in ELSE 0 END) AS total_transfer_in,
                    SUM(CASE WHEN COALESCE(is_beginning_inventory, 0) = 1 THEN transfer_in ELSE 0 END) AS total_beginning
             FROM delivery_records
             WHERE DATE(delivery_date) = ?
               AND status IN ('Confirm', 'Confirmed', 'Partial')
             GROUP BY inventory_id",
            [$date]
        );
        $deliveryMap = [];
        $beginningDeliveryMap = [];
        foreach ($deliveries as $d) {
            $deliveryMap[(int) $d['inventory_id']] = (float) $d['total_transfer_in'];
            $beginningDeliveryMap[(int) $d['inventory_id']] = (float) $d['total_beginning'];
        }

        // Waste + breakage on this date (Waste Log -> Daily Inventory sync)
        [$wasteMap, $breakageMap, $breakageByName] = fetchDailyWasteMaps($date);

        foreach ($rows as &$row) {
            $itemId = (int) $row['inventory_item_id'];

            $beginning = array_key_exists($itemId, $priorMap)
                ? $priorMap[$itemId]
                : (float) $row['beginning_stock'];

            // Out-of-stock (Beginning Inventory) deliveries add to BEGINNING INV on this date
            $beginning += $beginningDeliveryMap[$itemId] ?? 0;

            $deliveriesIn = $deliveryMap[$itemId] ?? 0;
            $wasteOut = ($wasteMap[$itemId] ?? 0)
                + ($breakageMap[$itemId] ?? 0)
                + ($breakageByName[mb_strtolower(trim($row['item_name']))] ?? 0);

            // transfer_out and rejects default to 0 for initialization
            $transferOut = 0;
            $rejects = 0;
            $usedQty = 0; // Total Qty Sold - initialized to 0
            $minStock = (float) ($row['minimum'] ?? 0);

            // Ending Inventory = Beginning + Transfer In - Transfer Out - Rejects - Total Qty Sold
            // If no movements and no final count, show 0 (reset state)
            $hasMovements = ($deliveriesIn > 0) || ($transferOut > 0) || ($rejects > 0) || ($usedQty > 0) || ($wasteOut > 0);
            $endingInv = $hasMovements
                ? $beginning + $deliveriesIn - $transferOut - $rejects - $usedQty
                : 0;

            // Difference = Ending Inventory - Final Count
            // Final Count is unrecorded at initialization - show empty string
            $difference = "";

            $row['beginning_inv'] = $beginning;
            $row['total_qty_sold'] = $usedQty;
            $row['waste'] = $wasteOut;
            $row['transfer_in'] = $deliveriesIn;
            $row['transfer_out'] = $transferOut;
            $row['rejects'] = $rejects;
            $row['min_stock'] = $minStock;
            $row['ending_inv'] = $endingInv;
            $row['final_count'] = null;
            $row['difference'] = $difference;

            // Keep original fields for compatibility
            $row['beginning_stock'] = $beginning;
            $row['deliveries_in'] = $deliveriesIn;
            $row['waste_out'] = $wasteOut;
            $row['used_qty'] = $usedQty;
            $row['transfer_out'] = $transferOut;
            $row['rejects'] = $rejects;
            $row['minimum'] = $minStock;
            $row['actual_count'] = null;
        }
        unset($row);

        echo json_encode(['ok' => true, 'data' => $rows]);
        exit;

    } elseif ($method === 'POST') {

        $raw = file_get_contents('php://input');
        $data = json_decode($raw, true);

        if (!is_array($data) || empty($data['date']) || !isset($data['items']) || !is_array($data['items'])) {
            echo json_encode(['ok' => false, 'error' => 'date and items are required']);
            http_response_code(422);
            exit;
        }

        $date = validateDate($data['date']);
        if (!$date) {
            echo json_encode(['ok' => false, 'error' => 'Invalid date format, expected YYYY-MM-DD']);
            http_response_code(422);
            exit;
        }

        $pdo = db();
        $pdo->beginTransaction();

        try {
            $stmt = $pdo->prepare(
                "INSERT INTO daily_inventory_logs
                    (report_date, inventory_item_id, item_name, unit,
                     beginning_stock, deliveries_in, waste_out, used_qty,
                     transfer_out, rejects, minimum, actual_count)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    item_name = VALUES(item_name),
                    unit = VALUES(unit),
                    beginning_stock = VALUES(beginning_stock),
                    deliveries_in = VALUES(deliveries_in),
                    waste_out = VALUES(waste_out),
                    used_qty = VALUES(used_qty),
                    transfer_out = VALUES(transfer_out),
                    rejects = VALUES(rejects),
                    minimum = VALUES(minimum),
                    actual_count = VALUES(actual_count)"
            );

            $count = 0;
            foreach ($data['items'] as $item) {
                if (!is_array($item) || !isset($item['inventory_item_id'])) {
                    continue;
                }
                $stmt->execute([
                    $date,
                    (int) $item['inventory_item_id'],
                    (string) ($item['item_name'] ?? ''),
                    (string) ($item['unit'] ?? ''),
                    (float) ($item['beginning_stock'] ?? $item['beginning_inv'] ?? 0),
                    (float) ($item['deliveries_in'] ?? $item['transfer_in'] ?? 0),
                    (float) ($item['waste_out'] ?? $item['waste'] ?? 0),
                    (float) ($item['used_qty'] ?? $item['total_qty_sold'] ?? 0),
                    (float) ($item['transfer_out'] ?? 0),
                    (float) ($item['rejects'] ?? 0),
                    (float) ($item['minimum'] ?? $item['min_stock'] ?? 0),
                    (float) ($item['actual_count'] ?? $item['final_count'] ?? 0)
                ]);
                $count++;
            }

            $pdo->commit();

            echo json_encode(['ok' => true, 'data' => ['saved' => $count, 'report_date' => $date]]);
            http_response_code(200);

        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
        exit;

    } else {
        echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
        http_response_code(405);
        exit;
    }

} catch (Exception $e) {
    error_log("daily_inventory.php error: " . $e->getMessage());
    echo json_encode(['ok' => false, 'error' => 'Server error: ' . $e->getMessage()]);
    http_response_code(500);
    exit;
}