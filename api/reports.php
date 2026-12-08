<?php
/**
 * Reports API Endpoints
 * Provides analytics via database views: daily_sales, top_items, cashier_duties, stock_alerts.
 * Generates sales statistics and operational summaries for management review.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// Report data is live — never allow browser/proxy caching of any report response
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

// GET /api/reports/daily_sales - Daily sales report
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/daily_sales')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Parse date range
        $from = $_GET['from'] ?? date('Y-m-d', strtotime('-30 days'));
        $to = $_GET['to'] ?? date('Y-m-d');

        // Validate dates
        $from = validateDate($from, 'Y-m-d');
        $to = validateDate($to, 'Y-m-d');

        // Query the analytics_daily_sales view
        $sales = fetchAll(
            "SELECT * FROM analytics_daily_sales
             WHERE sale_date BETWEEN ? AND ?
             ORDER BY sale_date DESC",
            [$from, $to]
        );

        // Calculate totals
        $totalRevenue = array_sum(array_column($sales, 'total_revenue'));
        $totalTransactions = array_sum(array_column($sales, 'total_transactions'));

        echo json_encode([
            'ok' => true,
            'data' => [
                'sales' => $sales,
                'summary' => [
                    'from' => $from,
                    'to' => $to,
                    'total_revenue' => $totalRevenue,
                    'total_transactions' => $totalTransactions,
                    'days' => count($sales)
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Daily sales error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve daily sales'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/top_items - Top selling items
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/top_items')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        $limit = min(50, max(1, (int) ($_GET['limit'] ?? 10)));

        // Query the analytics_top_items view
        $items = fetchAll(
            "SELECT * FROM analytics_top_items
             LIMIT ?",
            [$limit]
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'top_items' => $items
            ]
        ]);
    } catch (Exception $e) {
        error_log("Top items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve top items'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/cashier_duties - Cashier duties log (legacy - uses cashier_duties_log view)
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/cashier_duties')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Parse filters
        $from = $_GET['from'] ?? date('Y-m-d', strtotime('-7 days'));
        $to = $_GET['to'] ?? date('Y-m-d');
        $cashier = $_GET['cashier'] ?? null;

        // Query the cashier_duties_log view
        $baseSql = "SELECT * FROM cashier_duties_log";
        $params = [];

        if ($cashier) {
            $baseSql = "SELECT * FROM cashier_duties_log WHERE CASHIER_NAME = ?";
            $params[] = $cashier;
        }

        $duties = fetchAll($baseSql, $params);

        // Calculate totals
        $totalRevenue = 0;
        foreach ($duties as $duty) {
            $totalRevenue += (float)($duty['TOTAL'] ?? 0);
        }

        // Add no-store cache headers
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');

        echo json_encode([
            'ok' => true,
            'data' => [
                'cashier_duties' => $duties,
                'summary' => [
                    'total_duties' => count($duties),
                    'total_revenue' => $totalRevenue,
                    'from' => $from,
                    'to' => $to
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Cashier duties error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve cashier duties'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/cashier-duty - alias (same payload as cashier_duty)
if ($method === 'GET' && ($_SERVER['PATH_INFO'] ?? '') === '/reports/cashier-duty') {
    $_SERVER['PATH_INFO'] = '/reports/cashier_duty';
}

// GET /api/reports/cashier_duty - Cashier duty shift report with reconciliation
// NOTE: users has NO full_name/role_name columns — name is CONCAT(first_name,
// last_name) and the role comes from roles via role_id. Per-shift order
// aggregates use the exact [opened_at, closed_at] window (o.created_at BETWEEN),
// which is correct across overnight/multi-day shifts and never double-counts
// orders shared between two shifts on the same day.
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/cashier_duty')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Parse filters
        $dateFrom = $_GET['date_from'] ?? date('Y-m-d', strtotime('-30 days'));
        $dateTo = $_GET['date_to'] ?? date('Y-m-d');
        $cashierId = $_GET['cashier_id'] ?? null;
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 50)));
        $offset = ($page - 1) * $perPage;

        $dateFrom = validateDate($dateFrom, 'Y-m-d');
        $dateTo = validateDate($dateTo, 'Y-m-d');

        $filterSql = "
            FROM cashier_shifts cs
            LEFT JOIN users u ON u.user_id = cs.user_id
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE DATE(cs.opened_at) BETWEEN ? AND ?
        ";
        $params = [$dateFrom, $dateTo];

        if ($cashierId) {
            $filterSql .= " AND cs.user_id = ?";
            $params[] = (int) $cashierId;
        }

        // Count total
        $countSql = "SELECT COUNT(*) $filterSql";
        $total = (int) (fetchColumn($countSql, $params) ?? 0);

        // Page rows
        $baseSql = "
            SELECT
                cs.shift_id,
                cs.user_id,
                u.username,
                TRIM(CONCAT(u.first_name, ' ', u.last_name)) as cashier_name,
                r.role_name,
                cs.opened_at,
                cs.closed_at,
                cs.opening_cash,
                cs.cash_sales,
                cs.cash_in,
                cs.cash_out,
                cs.refunds,
                cs.expected_cash,
                cs.actual_cash,
                cs.variance,
                cs.status as shift_status
            $filterSql
            ORDER BY cs.opened_at DESC
            LIMIT $perPage OFFSET $offset
        ";

        $shifts = fetchAll($baseSql, $params);

        // Batched per-shift order aggregation over the exact shift window
        // (no cartesian join on the main rows). Summary uses the same window
        // via correlated subqueries over ALL shifts in range.
        if (!empty($shifts)) {
            $shiftIds = array_column($shifts, 'shift_id');
            $placeholders = implode(',', array_fill(0, count($shiftIds), '?'));

            // Pull the (shift_id, order_id, payment method, amount) tuples for
            // every shift on the page in one query, then aggregate in PHP —
            // this keeps open shifts live and windows exact.
            $tupleSql = "
                SELECT cs.shift_id,
                       o.order_id,
                       o.total_amount,
                       COALESCE(pay.payment_method, o.payment_method) AS pay_method
                FROM cashier_shifts cs
                JOIN orders o
                    ON o.user_id = cs.user_id
                    AND o.status = 'completed'
                    AND o.created_at >= cs.opened_at
                    AND (cs.closed_at IS NULL OR o.created_at <= cs.closed_at)
                LEFT JOIN payments pay ON pay.order_id = o.order_id
                WHERE cs.shift_id IN ($placeholders)
            ";
            $tuples = fetchAll($tupleSql, $shiftIds);

            $aggByShift = [];
            foreach ($tuples as $tup) {
                $sid = (int) $tup['shift_id'];
                if (!isset($aggByShift[$sid])) {
                    $aggByShift[$sid] = [
                        'orders' => [],
                        'total_sales' => 0.0,
                        'cash_sales' => 0.0,
                        'non_cash_sales' => 0.0,
                    ];
                }
                $oid = (int) $tup['order_id'];
                if (!isset($aggByShift[$sid]['orders'][$oid])) {
                    // First tuple per order counts the sale; later tuples are
                    // just payment-method hints for the same order.
                    $aggByShift[$sid]['orders'][$oid] = true;
                    $aggByShift[$sid]['total_sales'] += (float) $tup['total_amount'];
                    $method = strtolower((string) $tup['pay_method']);
                    if ($method === 'cash') {
                        $aggByShift[$sid]['cash_sales'] += (float) $tup['total_amount'];
                    } else {
                        $aggByShift[$sid]['non_cash_sales'] += (float) $tup['total_amount'];
                    }
                }
            }

            foreach ($shifts as &$shift) {
                $sId = (int) $shift['shift_id'];
                $agg = $aggByShift[$sId] ?? null;
                $shift['order_count'] = $agg ? count($agg['orders']) : 0;
                $shift['total_sales'] = $agg ? round($agg['total_sales'], 2) : 0.0;
                $shift['cash_sales_calc'] = $agg ? round($agg['cash_sales'], 2) : 0.0;
                $shift['non_cash_sales_calc'] = $agg ? round($agg['non_cash_sales'], 2) : 0.0;

                // Expected cash = opening + cash sales + cash in - (cash out + refunds)
                // persisted value wins when set; recompute for open shifts.
                $expected = (float) $shift['expected_cash'];
                if ($expected == 0.0) {
                    $expected = round(
                        (float) $shift['opening_cash'] + (float) $shift['cash_sales'] + (float) $shift['cash_in']
                        - ((float) $shift['cash_out'] + (float) $shift['refunds']),
                        2
                    );
                }
                $shift['expected_cash_calc'] = $expected;
                $actual = (float) ($shift['actual_cash'] ?? 0);
                $shift['actual_cash_calc'] = $actual;
                $variance = ($shift['shift_status'] === 'closed' && $shift['variance'] !== null)
                    ? (float) $shift['variance']
                    : round($actual - $expected, 2);
                $shift['variance_calc'] = $variance;
                $shift['variance_label'] = $variance > 0 ? 'Over' : ($variance < 0 ? 'Short' : 'Exact');

                // Format dates for display
                $shift['shift_date'] = $shift['opened_at'] ? date('Y-m-d', strtotime($shift['opened_at'])) : '';
                $shift['opened_at_formatted'] = $shift['opened_at'] ? date('Y-m-d H:i:s', strtotime($shift['opened_at'])) : '';
                $shift['closed_at_formatted'] = $shift['closed_at'] ? date('Y-m-d H:i:s', strtotime($shift['closed_at'])) : 'Active / On Duty';
            }
            unset($shift);
        }

        // Summary across ALL shifts in range (not just current page)
        $summarySql = "
            SELECT
                COUNT(*) AS total_shifts,
                COALESCE(SUM(cs.opening_cash), 0) AS total_opening_cash,
                COALESCE(SUM(CASE WHEN cs.status = 'closed' THEN cs.actual_cash ELSE 0 END), 0) AS total_actual_cash,
                COALESCE(SUM(CASE WHEN cs.status = 'closed' THEN cs.variance ELSE 0 END), 0) AS total_variance,
                COALESCE(SUM(
                    CASE WHEN cs.status = 'closed' THEN cs.expected_cash
                    ELSE cs.opening_cash + cs.cash_sales + cs.cash_in - (cs.cash_out + cs.refunds)
                    END
                ), 0) AS total_expected_cash
            $filterSql
        ";
        $summaryRow = fetchOne($summarySql, $params) ?? [];

        // Order totals across all shifts in range (exact windows)
        $rangeTotalsSql = "
            SELECT COUNT(o.order_id) AS total_orders,
                   COALESCE(SUM(o.total_amount), 0) AS total_sales,
                   COALESCE(SUM(CASE WHEN COALESCE(pay.payment_method, o.payment_method) = 'cash' THEN o.total_amount ELSE 0 END), 0) AS total_cash_sales,
                   COALESCE(SUM(CASE WHEN COALESCE(pay.payment_method, o.payment_method) <> 'cash' THEN o.total_amount ELSE 0 END), 0) AS total_non_cash_sales
            FROM cashier_shifts cs
            JOIN orders o
                ON o.user_id = cs.user_id
                AND o.status = 'completed'
                AND o.created_at >= cs.opened_at
                AND (cs.closed_at IS NULL OR o.created_at <= cs.closed_at)
            LEFT JOIN payments pay ON pay.order_id = o.order_id
            WHERE DATE(cs.opened_at) BETWEEN ? AND ?
            " . ($cashierId ? "AND cs.user_id = " . (int) $cashierId : "") . "
            AND (pay.payment_id IS NULL OR pay.payment_id = (
                SELECT MIN(p2.payment_id) FROM payments p2 WHERE p2.order_id = o.order_id
            ))
        ";
        $rangeTotals = fetchOne($rangeTotalsSql, [$dateFrom, $dateTo]) ?? [];

        // Active cashier count today (distinct users with a shift opened today)
        $todayCashiers = fetchOne(
            "SELECT COUNT(DISTINCT cs.user_id) AS c FROM cashier_shifts cs WHERE DATE(cs.opened_at) = CURDATE()",
            []
        );

        $summary = [
            'total_shifts' => (int) ($summaryRow['total_shifts'] ?? 0),
            'total_orders' => (int) ($rangeTotals['total_orders'] ?? 0),
            'total_sales' => round((float) ($rangeTotals['total_sales'] ?? 0), 2),
            'total_cash_sales' => round((float) ($rangeTotals['total_cash_sales'] ?? 0), 2),
            'total_non_cash_sales' => round((float) ($rangeTotals['total_non_cash_sales'] ?? 0), 2),
            'total_opening_cash' => round((float) ($summaryRow['total_opening_cash'] ?? 0), 2),
            'total_expected_cash' => round((float) ($summaryRow['total_expected_cash'] ?? 0), 2),
            'total_actual_cash' => round((float) ($summaryRow['total_actual_cash'] ?? 0), 2),
            'total_variance' => round((float) ($summaryRow['total_variance'] ?? 0), 2),
            'today_cashiers' => (int) ($todayCashiers['c'] ?? 0),
        ];

        // Get all cashiers for dropdown filter (roles join — no role_name col on users)
        $cashiers = fetchAll(
            "SELECT u.user_id, u.username,
                    TRIM(CONCAT(u.first_name, ' ', u.last_name)) AS full_name,
                    r.role_name
             FROM users u
             LEFT JOIN roles r ON r.role_id = u.role_id
             WHERE u.is_active = 1
               AND r.role_name IN ('Cashier', 'Admin', 'Manager')
             ORDER BY u.username",
            []
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'shifts' => $shifts,
                'cashiers' => $cashiers,
                'summary' => $summary,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => (int) ceil(max(1, $total) / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Cashier duty error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve cashier duty report'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/stock_alerts - Low stock report
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/stock_alerts')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Query the stock_alerts view - use lowercase aliases for frontend compatibility
        // Status order: Out of Stock (Red) > Near Min Stock (Yellow) > Low Stock (Orange) > Normal (Green)
        $alerts = fetchAll("SELECT
                ITEM_LIST as item_name,
                UOM as unit,
                MIN_STOCK as min_stock,
                CURRENT_QTY as current_qty,
                STATUS as status,
                SEVERITY as severity,
                ACTION as action,
                'Inventory' as category
            FROM stock_alerts ORDER BY FIELD(SEVERITY, 'red', 'orange', 'yellow', 'green'), ITEM_LIST");

        $outOfStock = array_filter($alerts, fn($a) => $a['status'] === 'Out of Stock');
        $lowStock = array_filter($alerts, fn($a) => $a['status'] === 'Low Stock');
        $nearMinStock = array_filter($alerts, fn($a) => $a['status'] === 'Near Min Stock');
        $normal = array_filter($alerts, fn($a) => $a['status'] === 'Normal');

        echo json_encode([
            'ok' => true,
            'data' => [
                'stock_alerts' => $alerts,
                'summary' => [
                    'out_of_stock' => count($outOfStock),
                    'low_stock' => count($lowStock) + count($nearMinStock),
                    'near_min_stock' => count($nearMinStock),
                    'normal' => count($normal),
                    'total_items' => count($alerts)
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Stock alerts error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve stock alerts'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/sales_by_category - Sales by menu category
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/sales_by_category')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        $from = $_GET['from'] ?? date('Y-m-d', strtotime('-30 days'));
        $to = $_GET['to'] ?? date('Y-m-d');

        $from = validateDate($from, 'Y-m-d');
        $to = validateDate($to, 'Y-m-d');

        $sales = fetchAll(
            "SELECT c.category_name,
                    COUNT(DISTINCT o.order_id) as orders,
                    SUM(oi.quantity) as items_sold,
                    SUM(oi.subtotal) as revenue
             FROM orders o
             JOIN order_items oi ON oi.order_id = o.order_id
             JOIN menu_items mi ON mi.item_id = oi.item_id
             JOIN menu_categories c ON c.category_id = mi.category_id
             WHERE DATE(o.created_at) BETWEEN ? AND ?
             AND o.status = 'completed'
             GROUP BY c.category_id, c.category_name
             ORDER BY revenue DESC",
            [$from, $to]
        );

        $totalRevenue = array_sum(array_column($sales, 'revenue'));
        $totalItems = array_sum(array_column($sales, 'items_sold'));

        echo json_encode([
            'ok' => true,
            'data' => [
                'sales_by_category' => $sales,
                'summary' => [
                    'total_revenue' => $totalRevenue,
                    'total_items_sold' => $totalItems,
                    'categories' => count($sales),
                    'from' => $from,
                    'to' => $to
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Sales by category error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve sales by category'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/transactions - alias (same payload as transaction_history)
if ($method === 'GET' && ($_SERVER['PATH_INFO'] ?? '') === '/reports/transactions') {
    $_SERVER['PATH_INFO'] = '/reports/transaction_history';
}

// GET /api/reports/transaction_history - Transaction history with filters
// NOTE: orders has NO order_number column (derived via orderNumberFor()),
// users has NO full_name (first_name + last_name). Legacy orders (2026-12-05
// and earlier) store 0 in subtotal/net/vat/service_charge — the persisted
// values are used when > 0, otherwise derived from total_amount the same way
// the Cashier receipt does (net = gross/1.12, vat = gross - net, sc = net*0.06).
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/transaction_history')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Parse filters
        $dateFrom = $_GET['date_from'] ?? date('Y-m-d', strtotime('-30 days'));
        $dateTo = $_GET['date_to'] ?? date('Y-m-d');
        $paymentMethod = $_GET['payment_method'] ?? null; // cash, card, e_wallet, all
        $status = $_GET['status'] ?? null; // paid, voided, all
        $search = $_GET['search'] ?? null;
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 50)));
        $offset = ($page - 1) * $perPage;

        $dateFrom = validateDate($dateFrom, 'Y-m-d');
        $dateTo = validateDate($dateTo, 'Y-m-d');

        // Build filter SQL (shared by count, summary and page queries so the
        // summary covers the WHOLE filtered range, not just the current page).
        $filterSql = "
            FROM orders o
            LEFT JOIN dining_tables t ON t.table_id = o.table_id
            LEFT JOIN users u ON u.user_id = o.user_id
            LEFT JOIN receipts r ON r.order_id = o.order_id
            WHERE DATE(o.created_at) BETWEEN ? AND ?
            AND o.status IN ('completed', 'cancelled')
        ";
        $params = [$dateFrom, $dateTo];

        if ($paymentMethod && $paymentMethod !== 'all') {
            $filterSql .= " AND (r.payment_method = ? OR o.payment_method = ?)";
            $params[] = $paymentMethod;
            $params[] = $paymentMethod;
        }

        if ($status && $status !== 'all') {
            if ($status === 'paid') {
                $filterSql .= " AND o.status = 'completed'";
            } elseif ($status === 'voided') {
                $filterSql .= " AND o.status = 'cancelled'";
            }
        }

        if ($search) {
            $filterSql .= " AND (r.receipt_number LIKE ? OR u.username LIKE ?
                             OR CONCAT(u.first_name, ' ', u.last_name) LIKE ? OR t.table_code LIKE ?)";
            $searchTerm = "%$search%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm, $searchTerm]);
        }

        // Count total (in-range rows)
        $countSql = "SELECT COUNT(*) $filterSql";
        $total = (int) (fetchColumn($countSql, $params) ?? 0);

        // Summary over the WHOLE filtered range (not just current page).
        // gross = itemized subtotal when persisted, else total_amount grossed
        // back from 1.12 (legacy rows with subtotal = 0). VAT-exclusive basis.
        $summarySql = "
            SELECT
                COUNT(*) AS total_transactions,
                COALESCE(SUM(
                    CASE
                        WHEN o.subtotal > 0 THEN o.subtotal
                        WHEN o.total_amount > 0 THEN ROUND(o.total_amount / 1.12, 2)
                        ELSE 0
                    END
                ), 0) AS gross_sales,
                COALESCE(SUM(
                    CASE
                        WHEN o.net_amount > 0 THEN o.net_amount
                        WHEN o.total_amount > 0 THEN ROUND(o.total_amount / 1.12, 2)
                        ELSE 0
                    END
                ), 0) AS net_sales,
                COALESCE(SUM(
                    CASE
                        WHEN o.vat_amount > 0 THEN o.vat_amount
                        WHEN o.total_amount > 0 THEN ROUND(o.total_amount - (o.total_amount / 1.12), 2)
                        ELSE 0
                    END
                ), 0) AS vat_amount,
                COALESCE(SUM(
                    CASE
                        WHEN o.service_charge > 0 THEN o.service_charge
                        WHEN o.total_amount > 0 THEN ROUND((o.total_amount / 1.12) * 0.06, 2)
                        ELSE 0
                    END
                ), 0) AS service_charge,
                COALESCE(SUM(o.discount_amount), 0) AS discounts,
                COALESCE(SUM(o.total_amount), 0) AS total_collected
            $filterSql
        ";
        $summaryRow = fetchOne($summarySql, $params) ?? [];

        // Page rows — one row per order; receipts is 1:1 (unique order_id)
        $baseSql = "
            SELECT
                o.order_id,
                o.created_at,
                o.updated_at,
                o.order_type,
                o.status as order_status,
                o.payment_method as order_payment_method,
                o.subtotal,
                o.discount_amount,
                o.net_amount,
                o.vat_amount,
                o.service_charge,
                o.total_amount,
                t.table_code,
                u.username as cashier_username,
                TRIM(CONCAT(u.first_name, ' ', u.last_name)) as cashier_name,
                r.receipt_number,
                r.amount_tendered,
                r.change_amount,
                r.payment_method as receipt_payment_method,
                r.discount_amount as receipt_discount,
                r.tax_amount as receipt_tax,
                r.total_amount as receipt_total,
                r.cashier_name_snapshot
            $filterSql
            ORDER BY o.created_at DESC
            LIMIT $perPage OFFSET $offset
        ";

        $transactions = fetchAll($baseSql, $params);

        // Batched items per order (avoids cartesian duplication of the main rows)
        if (!empty($transactions)) {
            $orderIds = array_column($transactions, 'order_id');
            $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
            $allItems = fetchAll(
                "SELECT oi.order_id, oi.item_name_snapshot, oi.quantity, oi.price_snapshot, oi.subtotal
                 FROM order_items oi
                 WHERE oi.order_id IN ($placeholders)",
                $orderIds
            );
            $itemsByOrder = [];
            foreach ($allItems as $item) {
                $itemsByOrder[(int) $item['order_id']][] = $item;
            }
        } else {
            $itemsByOrder = [];
        }

        // Compute per-row display values (fallbacks mirror the Cashier receipt math)
        foreach ($transactions as &$txn) {
            $orderId = (int) $txn['order_id'];
            $items = $itemsByOrder[$orderId] ?? [];
            $txn['items'] = $items;
            $txn['items_text'] = implode(', ', array_map(
                fn($it) => $it['item_name_snapshot'] . ' x' . $it['quantity'],
                $items
            ));
            $txn['items_count'] = count($items);
            $txn['order_number'] = orderNumberFor($orderId, $txn['created_at'] ?? null);

            $gross = (float) $txn['total_amount'];
            $persistedSubtotal = (float) $txn['subtotal'];
            $subtotal = $persistedSubtotal > 0 ? $persistedSubtotal : ($gross > 0 ? round($gross / 1.12, 2) : 0.0);
            $net = (float) $txn['net_amount'] > 0 ? (float) $txn['net_amount'] : $subtotal;
            $vat = (float) $txn['vat_amount'] > 0 ? (float) $txn['vat_amount'] : round($gross - $subtotal, 2);
            $sc = (float) $txn['service_charge'] > 0 ? (float) $txn['service_charge'] : round($net * 0.06, 2);

            $txn['gross_sales'] = round($subtotal, 2);
            $txn['net_sales'] = round($net, 2);
            $txn['vat_amount_calc'] = $vat;
            $txn['service_charge_calc'] = $sc;
            $txn['discount_calc'] = (float) $txn['discount_amount'];
            $txn['total_due'] = round($gross, 2);

            // Receipt-level values fall back to order totals when receipt is 0
            $txn['amount_tendered_calc'] = (float) $txn['amount_tendered'] > 0
                ? (float) $txn['amount_tendered'] : $gross;
            $txn['change_calc'] = (float) $txn['change_amount'];

            // Payment method: receipt first, then order snapshot
            $txn['payment_method'] = $txn['receipt_payment_method'] ?: ($txn['order_payment_method'] ?? null);
            if (empty($txn['payment_method'])) {
                $pmStmt = fetchOne(
                    "SELECT payment_method FROM payments WHERE order_id = ? ORDER BY payment_id ASC LIMIT 1",
                    [$orderId]
                );
                $txn['payment_method'] = $pmStmt['payment_method'] ?? 'cash';
            }

            // Display cashier: snapshot only if it has a real name, else the account
            $snapshot = trim((string) ($txn['cashier_name_snapshot'] ?? ''));
            $account = trim((string) ($txn['cashier_name'] ?? '')) ?: ($txn['cashier_username'] ?? '');
            $txn['cashier_display'] = $snapshot !== '' ? $snapshot : ($account !== '' ? $account : 'Unknown');
        }
        unset($txn);

        $summary = [
            'total_transactions' => (int) ($summaryRow['total_transactions'] ?? 0),
            'gross_sales' => round((float) ($summaryRow['gross_sales'] ?? 0), 2),
            'net_sales' => round((float) ($summaryRow['net_sales'] ?? 0), 2),
            'vat_amount' => round((float) ($summaryRow['vat_amount'] ?? 0), 2),
            'service_charge' => round((float) ($summaryRow['service_charge'] ?? 0), 2),
            'discounts' => round((float) ($summaryRow['discounts'] ?? 0), 2),
            'total_collected' => round((float) ($summaryRow['total_collected'] ?? 0), 2),
        ];

        echo json_encode([
            'ok' => true,
            'data' => [
                'transactions' => $transactions,
                'summary' => $summary,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => (int) ceil(max(1, $total) / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Transaction history error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve transaction history'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/transactions - alias handled above (rewritten to transaction_history)

// GET /api/reports/dashboard - Dashboard summary data
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/dashboard')) {
    try {
        requireLogin();
        requirePermission('view_reports');

        // Get today's date
        $today = date('Y-m-d');
        $yesterday = date('Y-m-d', strtotime('-1 day'));
        $weekAgo = date('Y-m-d', strtotime('-7 days'));
        $monthAgo = date('Y-m-d', strtotime('-30 days'));

        // Today's sales
        $todaySales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE DATE(created_at) = ? AND status = 'completed'",
            [$today]
        );

        $yesterdaySales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE DATE(created_at) = ? AND status = 'completed'",
            [$yesterday]
        );

        // This month's sales
        $monthSales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE DATE(created_at) >= ? AND status = 'completed'",
            [$monthAgo]
        );

        // Open orders
        $openOrders = fetchOne(
            "SELECT COUNT(*) as count FROM orders WHERE status IN ('open','in_progress','pending')",
            []
        );

        // Stock alerts - mutually exclusive counts
        $outOfStock = fetchOne(
            "SELECT COUNT(*) as count FROM inventory_items WHERE is_active = 1 AND stock_quantity <= 0",
            []
        );
        $lowStock = fetchOne(
            "SELECT COUNT(*) as count FROM inventory_items WHERE is_active = 1 AND stock_quantity > 0 AND stock_quantity <= min_stock",
            []
        );
        $wellStocked = fetchOne(
            "SELECT COUNT(*) as count FROM inventory_items WHERE is_active = 1 AND stock_quantity > min_stock",
            []
        );
        $totalItems = fetchOne(
            "SELECT COUNT(*) as count FROM inventory_items WHERE is_active = 1",
            []
        );

        // Tables
        $totalTables = fetchOne("SELECT COUNT(*) as count FROM dining_tables WHERE is_active = 1", []);
        $pendingTables = fetchOne("SELECT COUNT(*) as count FROM dining_tables WHERE status = 'pending' AND is_active = 1", []);
        $availableTables = fetchOne("SELECT COUNT(*) as count FROM dining_tables WHERE status = 'available' AND is_active = 1", []);

        // Cashier count (active users today)
        $cashierCount = fetchOne(
            "SELECT COUNT(DISTINCT u.user_id) as count
             FROM users u
             JOIN orders o ON o.user_id = u.user_id
             WHERE DATE(o.created_at) = ? AND o.status = 'completed'",
            [$today]
        );

        // Today's cash flow
        $cashFlowToday = fetchOne(
            "SELECT
                SUM(CASE WHEN transaction_type IN ('BEGINNING CASH','PETTY CASH','AR','BANK DEPOSIT','CHANGE FUND') THEN amount ELSE 0 END) as inflows,
                SUM(CASE WHEN transaction_type IN ('EXPENSES','WITHDRAWAL','OTHER') THEN amount ELSE 0 END) as outflows
             FROM cashflow_management
             WHERE DATE(recorded_at) = ?",
            [$today]
        );

        // Top selling items (today)
        $topItems = fetchAll(
            "SELECT mi.item_name, SUM(oi.quantity) as qty, SUM(oi.subtotal) as revenue
             FROM orders o
             JOIN order_items oi ON oi.order_id = o.order_id
             JOIN menu_items mi ON mi.item_id = oi.item_id
             WHERE DATE(o.created_at) = ? AND o.status = 'completed'
             GROUP BY mi.item_id, mi.item_name
             ORDER BY revenue DESC
             LIMIT 5",
            [$today]
        );

        // Payment method breakdown (today)
        $paymentBreakdown = fetchAll(
            "SELECT p.payment_method, COUNT(*) as count, SUM(p.amount_paid) as total
             FROM payments p
             JOIN orders o ON o.order_id = p.order_id
             WHERE DATE(p.payment_date) = ? AND o.status = 'completed'
             GROUP BY p.payment_method",
            [$today]
        );

        // Low stock items for alerts
        $lowStockItems = fetchAll(
            "SELECT i.item_name, i.stock_quantity, i.min_stock, i.unit, c.category_name
             FROM inventory_items i
             LEFT JOIN menu_categories c ON c.category_id = i.inventory_category_id
             WHERE i.is_active = 1 AND i.stock_quantity <= i.min_stock
             ORDER BY (i.stock_quantity / NULLIF(i.min_stock, 0)) ASC, i.item_name
             LIMIT 10",
            []
        );

        // Recent completed orders (latest completed orders regardless of date)
        $recentOrders = fetchAll(
            "SELECT o.order_id as order_number, o.created_at, o.total_amount, o.order_type, t.table_code, u.username
             FROM orders o
             LEFT JOIN dining_tables t ON t.table_id = o.table_id
             LEFT JOIN users u ON u.user_id = o.user_id
             WHERE o.status = 'completed'
             ORDER BY o.created_at DESC
             LIMIT 10",
            []
        );

        // Sales by day (last 7 days) - fill in 0 for days with no sales
        // Optimized: single grouped query instead of one query per day.
        $salesByDay = [];
        $weekStart = date('Y-m-d', strtotime('-6 days'));
        $weekRows = fetchAll(
            "SELECT DATE(created_at) AS d, COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
             FROM orders
             WHERE DATE(created_at) BETWEEN ? AND ? AND status = 'completed'
             GROUP BY DATE(created_at)",
            [$weekStart, $today]
        );
        $weekMap = [];
        foreach ($weekRows as $wr) {
            $weekMap[$wr['d']] = $wr;
        }
        for ($i = 6; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-$i days"));
            $daySales = $weekMap[$day] ?? null;
            $salesByDay[] = [
                'date' => $day,
                'day_name' => date('D', strtotime($day)),
                'revenue' => (float) ($daySales['revenue'] ?? 0),
                'orders' => (int) ($daySales['orders'] ?? 0)
            ];
        }

        // Today's item usage - quantities sold from completed orders
        $todayItemUsage = fetchAll(
            "SELECT mi.item_name, SUM(oi.quantity) as qty, SUM(oi.subtotal) as revenue
             FROM orders o
             JOIN order_items oi ON oi.order_id = o.order_id
             JOIN menu_items mi ON mi.item_id = oi.item_id
             WHERE DATE(o.created_at) = ? AND o.status = 'completed'
             GROUP BY mi.item_id, mi.item_name
             ORDER BY qty DESC
             LIMIT 10",
            [$today]
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'summary' => [
                    'today_sales' => (float) ($todaySales['revenue'] ?? 0),
                    'today_orders' => (int) ($todaySales['orders'] ?? 0),
                    'yesterday_sales' => (float) ($yesterdaySales['revenue'] ?? 0),
                    'yesterday_orders' => (int) ($yesterdaySales['orders'] ?? 0),
                    'month_sales' => (float) ($monthSales['revenue'] ?? 0),
                    'month_orders' => (int) ($monthSales['orders'] ?? 0),
                    'open_orders' => (int) ($openOrders['count'] ?? 0),
                    'low_stock_count' => (int) ($lowStock['count'] ?? 0),
                    'out_of_stock_count' => (int) ($outOfStock['count'] ?? 0),
                    'well_stocked_count' => (int) ($wellStocked['count'] ?? 0),
                    'total_items' => (int) ($totalItems['count'] ?? 0),
                    'total_tables' => (int) ($totalTables['count'] ?? 0),
                    'pending_tables' => (int) ($pendingTables['count'] ?? 0),
                    'available_tables' => (int) ($availableTables['count'] ?? 0),
                    'cashier_count' => (int) ($cashierCount['count'] ?? 0),
                    'cash_inflows' => (float) ($cashFlowToday['inflows'] ?? 0),
                    'cash_outflows' => (float) ($cashFlowToday['outflows'] ?? 0),
                ],
                'top_items' => $topItems,
                'payment_breakdown' => $paymentBreakdown,
                'low_stock_items' => $lowStockItems,
                'recent_orders' => $recentOrders,
                'sales_by_day' => $salesByDay,
                'today_item_usage' => $todayItemUsage,
            ]
        ]);
    } catch (Exception $e) {
        error_log("Dashboard error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve dashboard data'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/reports/cashier_summary - Cashier dashboard KPIs
// Login-only (no view_reports permission) so Cashier accounts can load their
// dashboard. Additive endpoint — does not affect any existing reports routes.
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/reports/cashier_summary')) {
    try {
        requireLogin();

        $today = date('Y-m-d');

        // Today's sales + transactions (completed orders)
        $todaySales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE DATE(created_at) = ? AND status = 'completed'",
            [$today]
        );

        $yesterdaySales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE DATE(created_at) = ? AND status = 'completed'",
            [date('Y-m-d', strtotime('-1 day'))]
        );

        $monthSales = fetchOne(
            "SELECT COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
             FROM orders
             WHERE created_at >= ? AND status = 'completed'",
            [date('Y-m-01 00:00:00')]
        );

        // Total discount given today (receipts.discount_amount is authoritative)
        $totalDiscount = fetchOne(
            "SELECT COALESCE(SUM(r.discount_amount), 0) as total
             FROM receipts r
             JOIN orders o ON o.order_id = r.order_id
             WHERE DATE(r.issued_at) = ? AND o.status = 'completed'",
            [$today]
        );

        // Customers served today: distinct dine-in tables with a completed order
        $customersToday = fetchOne(
            "SELECT COUNT(DISTINCT o.table_id) as count
             FROM orders o
             WHERE o.status = 'completed' AND o.table_id IS NOT NULL AND DATE(o.created_at) = ?",
            [$today]
        );

        // Payment method breakdown today (for the pie panel)
        $paymentBreakdown = fetchAll(
            "SELECT p.payment_method, COUNT(*) as count, COALESCE(SUM(p.amount_paid), 0) as total
             FROM payments p
             JOIN orders o ON o.order_id = p.order_id
             WHERE DATE(p.payment_date) = ? AND o.status = 'completed'
             GROUP BY p.payment_method",
            [$today]
        );

        // Sales by day, last 7 days (zero-filled for the bar chart)
        // Optimized: single grouped query instead of one query per day.
        $salesByDay = [];
        $weekStart = date('Y-m-d', strtotime('-6 days'));
        $weekRows = fetchAll(
            "SELECT DATE(created_at) AS d, COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
             FROM orders
             WHERE DATE(created_at) BETWEEN ? AND ? AND status = 'completed'
             GROUP BY DATE(created_at)",
            [$weekStart, $today]
        );
        $weekMap = [];
        foreach ($weekRows as $wr) {
            $weekMap[$wr['d']] = $wr;
        }
        for ($i = 6; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-$i days"));
            $dayRow = $weekMap[$day] ?? null;
            $salesByDay[] = [
                'date' => $day,
                'day_name' => date('D', strtotime($day)),
                'revenue' => (float) ($dayRow['revenue'] ?? 0),
                'orders' => (int) ($dayRow['orders'] ?? 0)
            ];
        }

        // Recent completed transactions today (for the table)
        $recentTransactions = fetchAll(
            "SELECT o.order_id, o.created_at, o.updated_at, o.total_amount, o.order_type,
                    t.table_code, u.username AS cashier_name
             FROM orders o
             LEFT JOIN dining_tables t ON t.table_id = o.table_id
             LEFT JOIN users u ON u.user_id = o.user_id
             WHERE DATE(o.created_at) = ? AND o.status = 'completed'
             ORDER BY o.created_at DESC
             LIMIT 10",
            [$today]
        );

        // Enrich recent transactions with item names and payment method
        // Optimized: 3 batched IN (...) queries instead of 3 per transaction.
        if (!empty($recentTransactions)) {
            $txnIds = array_column($recentTransactions, 'order_id');
            $txnPlaceholders = implode(',', array_fill(0, count($txnIds), '?'));

            $allTxnItems = fetchAll(
                "SELECT order_id, item_name_snapshot, quantity FROM order_items WHERE order_id IN ($txnPlaceholders)",
                $txnIds
            );
            $allTxnPays = fetchAll(
                "SELECT order_id, payment_method FROM payments WHERE order_id IN ($txnPlaceholders)",
                $txnIds
            );
            $allTxnReceipts = fetchAll(
                "SELECT order_id, receipt_number FROM receipts WHERE order_id IN ($txnPlaceholders)",
                $txnIds
            );

            $itemsByTxn = [];
            foreach ($allTxnItems as $it) {
                $itemsByTxn[(int) $it['order_id']][] = $it;
            }
            $payByTxn = [];
            foreach ($allTxnPays as $p) {
                $pid = (int) $p['order_id'];
                if (!isset($payByTxn[$pid])) $payByTxn[$pid] = $p['payment_method'];
            }
            $receiptByTxn = [];
            foreach ($allTxnReceipts as $r) {
                $rid = (int) $r['order_id'];
                if (!isset($receiptByTxn[$rid])) $receiptByTxn[$rid] = $r['receipt_number'];
            }

            foreach ($recentTransactions as &$txn) {
                $txnId = (int) $txn['order_id'];
                $itemRows = $itemsByTxn[$txnId] ?? [];
                $txn['items_text'] = implode(', ', array_map(
                    fn($r) => $r['item_name_snapshot'] . ' x' . $r['quantity'],
                    $itemRows
                ));
                $txn['items_count'] = count($itemRows);
                $txn['payment_method'] = $payByTxn[$txnId] ?? 'cash';
                $txn['receipt_number'] = (string) ($receiptByTxn[$txnId] ?? '');
            }
            unset($txn);
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'summary' => [
                    'today_sales' => (float) ($todaySales['revenue'] ?? 0),
                    'today_transactions' => (int) ($todaySales['orders'] ?? 0),
                    'yesterday_sales' => (float) ($yesterdaySales['revenue'] ?? 0),
                    'month_sales' => (float) ($monthSales['revenue'] ?? 0),
                    'total_discount' => (float) ($totalDiscount['total'] ?? 0),
                    'total_customers' => (int) ($customersToday['count'] ?? 0)
                ],
                'payment_breakdown' => $paymentBreakdown,
                'sales_by_day' => $salesByDay,
                'recent_transactions' => $recentTransactions
            ]
        ]);
    } catch (Exception $e) {
        error_log("Cashier summary error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve cashier summary'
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

