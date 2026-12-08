<?php
/**
 * Cashflow API Endpoints
 * Manages daily cash transactions via cashflow_management table for shifts and reconciliation.
 * Supports all transaction types: beginning cash, expenses, withdrawals, deposits, and other adjustments.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$httpMethod = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// Transaction types allowed by the DB enum
$CASHFLOW_TYPES = ['BEGINNING CASH', 'PETTY CASH', 'AR', 'BANK DEPOSIT', 'EXPENSES', 'WITHDRAWAL', 'CHANGE FUND', 'OTHER'];

// ---------------------------------------------------------------------------
// GET /api/cashflow - List cashflow transactions
// Query: from=YYYY-MM-DD, to=YYYY-MM-DD, type=<transaction_type>, page, per_page
// Match EXACTLY '/cashflow' — a prefix match also swallowed /cashflow/shift/*
// below, so shift endpoints were rejected by this handler's validation.
// ---------------------------------------------------------------------------
if ($httpMethod === 'GET' && ($_SERVER['PATH_INFO'] ?? '') === '/cashflow') {
    try {
        requireLogin();
        requirePermission('process_payment');

        $filters = [];
        $from = null;
        $to = null;
        $type = null;

        // Validate date params (must be YYYY-MM-DD — they are parameterized below,
        // but validation gives clean 422s instead of empty result sets)
        if (!empty($_GET['from'])) {
            $from = validateDate($_GET['from'], 'Y-m-d');
            $filters['DATE(cm.recorded_at) >='] = $from;
        }
        if (!empty($_GET['to'])) {
            $to = validateDate($_GET['to'], 'Y-m-d');
            $filters['DATE(cm.recorded_at) <='] = $to;
        }
        if (!empty($_GET['type'])) {
            $type = in_array($_GET['type'], $CASHFLOW_TYPES, true)
                ? $_GET['type']
                : strtoupper(str_replace(' ', ' ', trim($_GET['type'])));
            if (!in_array($type, $CASHFLOW_TYPES, true)) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Invalid transaction type. Allowed: ' . implode(', ', $CASHFLOW_TYPES)
                ]);
                http_response_code(422);
                exit;
            }
            $filters['cm.transaction_type'] = $type;
        }

        // Pagination
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        $baseSql = "SELECT cm.*, u.first_name, u.last_name
                    FROM cashflow_management cm
                    LEFT JOIN users u ON u.user_id = cm.user_id";

        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        // Count total
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) (fetchColumn($countSql, $params) ?? 0);

        // Add ORDER BY and pagination
        $sql .= " ORDER BY cm.recorded_at DESC, cm.cashflow_id DESC LIMIT $perPage OFFSET $offset";

        $transactions = fetchAll($sql, $params);

        // Summary — fully parameterized (the previous version interpolated $from/$to into SQL)
        // IMPORTANT: when no date range is given, the summary MUST be scoped to TODAY.
        // Previously an unfiltered summary summed ALL-TIME BEGINNING CASH rows, inflating
        // (or deflating) the Expected Cash on the cashier's Cash Flow page.
        $summaryConditions = [];
        $summaryParams = [];
        if ($from) {
            $summaryConditions[] = "DATE(recorded_at) >= ?";
            $summaryParams[] = $from;
        } else {
            $summaryConditions[] = "DATE(recorded_at) = ?";
            $summaryParams[] = date('Y-m-d');
        }
        if ($to) {
            $summaryConditions[] = "DATE(recorded_at) <= ?";
            $summaryParams[] = $to;
        }
        $summaryWhere = ' WHERE ' . implode(' AND ', $summaryConditions);

        $summary = fetchOne(
            "SELECT
                SUM(CASE WHEN transaction_type IN ('BEGINNING CASH','PETTY CASH','AR','BANK DEPOSIT','CHANGE FUND') THEN amount ELSE 0 END) as inflows,
                SUM(CASE WHEN transaction_type IN ('EXPENSES','WITHDRAWAL','OTHER') THEN amount ELSE 0 END) as outflows,
                SUM(CASE WHEN transaction_type = 'BEGINNING CASH' THEN amount ELSE 0 END) as opening_cash
             FROM cashflow_management" . $summaryWhere,
            $summaryParams
        );

        // Cash sales: today's completed cash payments straight from payments/orders,
        // so the cashier's Expected Cash never relies on a session variable
        $cashSalesRow = fetchOne(
            "SELECT COALESCE(SUM(p.amount_paid), 0) as cash_sales
             FROM payments p
             JOIN orders o ON o.order_id = p.order_id
             WHERE p.payment_method = 'cash'
               AND o.status = 'completed'
               AND DATE(p.payment_date) = ?",
            [date('Y-m-d')]
        );
        $cashSales = (float) ($cashSalesRow['cash_sales'] ?? 0);

        $inflows = (float) ($summary['inflows'] ?? 0);
        $outflows = (float) ($summary['outflows'] ?? 0);
        $openingCash = (float) ($summary['opening_cash'] ?? 0);
        $net = $inflows - $outflows;

        // Cash In = PETTY CASH / BANK DEPOSIT / CHANGE FUND / AR (excluding BEGINNING CASH)
        // Expected Cash = Opening Cash + Cash Sales + Cash In - Cash Out - Refunds
        // Opening/Beginning Cash is NEVER subtracted: it is reported standalone and added
        // once by the client as the base of the expected-cash formula. max(0, ...) guards
        // the edge case where historical data has no BEGINNING CASH row but other inflows
        // exist — cash_in must never go negative from the opening-cash deduction.
        $cashIn = max(0, $inflows - $openingCash);

        echo json_encode([
            'ok' => true,
            'data' => [
                'transactions' => $transactions,
                'summary' => [
                    'inflows' => $inflows,
                    'outflows' => $outflows,
                    'net' => $net,
                    'opening_cash' => $openingCash,
                    'cash_in' => $cashIn,
                    'cash_sales' => $cashSales,
                    'from' => $from,
                    'to' => $to
                ],
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => (int) ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (ValidationException $e) {
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Cashflow error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve cashflow'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// POST /api/cashflow - Add cashflow transaction
// Body: { transaction_type: <enum value>, amount: >0, remarks?: string }
// Match EXACTLY '/cashflow' so POST /cashflow/shift/open reaches the shift
// handler below instead of failing this handler's validation.
// ---------------------------------------------------------------------------
if ($httpMethod === 'POST' && ($_SERVER['PATH_INFO'] ?? '') === '/cashflow') {
    try {
        requireLogin();
        requirePermission('process_payment');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        // Read fields directly (flat scalars, so validateFields is safe — but we
        // validate manually to give precise enum errors)
        $transactionType = trim((string) ($input['transaction_type'] ?? ''));
        $amount = $input['amount'] ?? null;
        $remarks = isset($input['remarks']) ? trim((string) $input['remarks']) : null;

        $errors = [];

        if (!in_array($transactionType, $CASHFLOW_TYPES, true)) {
            $errors['transaction_type'] = 'transaction_type must be one of: ' . implode(', ', $CASHFLOW_TYPES)
                . " (received: {$transactionType})";
        }
        if (!is_numeric($amount) || (float) $amount <= 0) {
            $errors['amount'] = 'amount must be a number greater than zero.';
        } elseif (round((float) $amount, 2) != (float) $amount) {
            $errors['amount'] = 'amount must have at most 2 decimal places.';
        }
        if (mb_strlen((string) $remarks) > 255) {
            $errors['remarks'] = 'remarks must not exceed 255 characters.';
        }

        if (!empty($errors)) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid cashflow data',
                'details' => $errors
            ]);
            http_response_code(422);
            exit;
        }

        $amount = round((float) $amount, 2);

        query(
            "INSERT INTO cashflow_management (user_id, transaction_type, amount, remarks)
             VALUES (?,?,?,?)",
            [currentUserId(), $transactionType, $amount, $remarks]
        );

        $cashflowId = (int) db()->lastInsertId();

        audit_log('cashflow.create', 'cashflow', $cashflowId, [
            'transaction_type' => $transactionType,
            'amount' => $amount,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'cashflow_id' => $cashflowId,
                'transaction_type' => $transactionType,
                'amount' => $amount,
                'remarks' => $remarks,
                'recorded_at' => date('Y-m-d H:i:s')
            ]
        ]);
        http_response_code(201);

    } catch (Exception $e) {
        error_log("Cashflow create error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create cashflow transaction'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// Shift persistence (cashier_shifts table) — additive endpoints so a hard
// refresh never wipes shift history. Uses process_payment permission, which
// both Cashier and Admin/Manager roles hold.
// ---------------------------------------------------------------------------

// POST /api/cashflow/shift/open - Open a new shift
// Body: { opening_cash: number }
if ($httpMethod === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/cashflow/shift/open')) {
    try {
        requireLogin();
        requirePermission('process_payment');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $openingCash = is_numeric($input['opening_cash'] ?? null) ? round((float) $input['opening_cash'], 2) : 0.0;
        if ($openingCash < 0) {
            $openingCash = 0.0;
        }

        // Close any stale open shifts for this user first (defensive)
        query(
            "UPDATE cashier_shifts SET status = 'closed', closed_at = NOW()
             WHERE user_id = ? AND status = 'open'",
            [currentUserId()]
        );

        query(
            "INSERT INTO cashier_shifts (user_id, opening_cash, status) VALUES (?,?, 'open')",
            [currentUserId(), $openingCash]
        );
        $shiftId = (int) db()->lastInsertId();

        audit_log('shift.open', 'cashier_shift', $shiftId, [
            'opening_cash' => $openingCash,
            'user_id' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'shift_id' => $shiftId,
                'opening_cash' => $openingCash,
                'status' => 'open'
            ]
        ]);
        http_response_code(201);
    } catch (Exception $e) {
        error_log("Shift open error: " . $e->getMessage());
        echo json_encode(['ok' => false, 'error' => 'Failed to open shift']);
        http_response_code(500);
    }
    exit;
}

// GET /api/cashflow/shift/current - Current user's open shift (if any)
// Supports ?scope=shop to check any open shift today by any user
if ($httpMethod === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/cashflow/shift/current')) {
    try {
        requireLogin();

        $scope = $_GET['scope'] ?? '';

        if ($scope === 'shop') {
            // Shop-wide: find any open shift opened today by any user
            $shift = fetchOne(
                "SELECT * FROM cashier_shifts
                 WHERE status = 'open'
                   AND DATE(opened_at) = CURDATE()
                 ORDER BY shift_id DESC
                 LIMIT 1",
                []
            );
        } else {
            // Per-user (default): find current user's open shift
            $shift = fetchOne(
                "SELECT * FROM cashier_shifts WHERE user_id = ? AND status = 'open' ORDER BY shift_id DESC LIMIT 1",
                [currentUserId()]
            );
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'shift' => $shift,
                'shift_started' => $shift !== null
            ]
        ]);
    } catch (Exception $e) {
        error_log("Shift current error: " . $e->getMessage());
        echo json_encode(['ok' => false, 'error' => 'Failed to retrieve current shift']);
        http_response_code(500);
    }
    exit;
}

// GET /api/cashflow/shift/history - Shift history (most recent first)
if ($httpMethod === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/cashflow/shift/history')) {
    try {
        requireLogin();

        $limit = min(100, max(1, (int) ($_GET['limit'] ?? 20)));

        $shifts = fetchAll(
            "SELECT s.*, u.username, u.first_name, u.last_name
             FROM cashier_shifts s
             LEFT JOIN users u ON u.user_id = s.user_id
             ORDER BY s.shift_id DESC
             LIMIT $limit",
            []
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'shifts' => $shifts
            ]
        ]);
    } catch (Exception $e) {
        error_log("Shift history error: " . $e->getMessage());
        echo json_encode(['ok' => false, 'error' => 'Failed to retrieve shift history']);
        http_response_code(500);
    }
    exit;
}

// POST /api/cashflow/shift/close - Close the current open shift
// Body: { actual_cash: number, cash_sales?, cash_in?, cash_out?, refunds?, expected_cash? }
if ($httpMethod === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/cashflow/shift/close')) {
    try {
        requireLogin();
        requirePermission('process_payment');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $shift = fetchOne(
            "SELECT * FROM cashier_shifts WHERE user_id = ? AND status = 'open' ORDER BY shift_id DESC LIMIT 1",
            [currentUserId()]
        );

        if (!$shift) {
            echo json_encode(['ok' => false, 'error' => 'No open shift to close']);
            http_response_code(422);
            exit;
        }

        $num = static function ($key) use ($input): float {
            $v = $input[$key] ?? null;
            return is_numeric($v) ? round((float) $v, 2) : 0.0;
        };

        $openingCash = (float) $shift['opening_cash'];
        $cashSales = $num('cash_sales');
        $cashIn = $num('cash_in');
        $cashOut = $num('cash_out');
        $refunds = $num('refunds');
        $expected = $num('expected_cash');
        if ($expected === 0.0) {
            // Fallback: compute from the components
            $expected = round($openingCash + $cashSales + $cashIn - ($cashOut + $refunds), 2);
        }
        $actual = $num('actual_cash');
        $variance = round($actual - $expected, 2);

        query(
            "UPDATE cashier_shifts
             SET status = 'closed', closed_at = NOW(),
                 cash_sales = ?, cash_in = ?, cash_out = ?, refunds = ?,
                 expected_cash = ?, actual_cash = ?, variance = ?
             WHERE shift_id = ?",
            [$cashSales, $cashIn, $cashOut, $refunds, $expected, $actual, $variance, (int) $shift['shift_id']]
        );

        audit_log('shift.close', 'cashier_shift', (int) $shift['shift_id'], [
            'expected_cash' => $expected,
            'actual_cash' => $actual,
            'variance' => $variance,
            'user_id' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'shift_id' => (int) $shift['shift_id'],
                'expected_cash' => $expected,
                'actual_cash' => $actual,
                'variance' => $variance,
                'status' => 'closed'
            ]
        ]);
    } catch (Exception $e) {
        error_log("Shift close error: " . $e->getMessage());
        echo json_encode(['ok' => false, 'error' => 'Failed to close shift']);
        http_response_code(500);
    }
    exit;
}

// POST /api/cashflow/shift/reset - Testing helper: delete today's shift records
// and today's BEGINNING CASH cashflow entries so the Beginning Cash prompt
// re-triggers. Requires the same permission as closing a shift.
if ($httpMethod === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/cashflow/shift/reset')) {
    try {
        requireLogin();
        requirePermission('process_payment');

        // Close (not delete) any open shifts for this user — keep an audit trail,
        // but zero out the financials so the test starts clean.
        query(
            "UPDATE cashier_shifts
             SET status = 'closed', closed_at = NOW(),
                 cash_sales = 0, cash_in = 0, cash_out = 0, refunds = 0,
                 expected_cash = 0, actual_cash = 0, variance = 0
             WHERE user_id = ? AND status = 'open'",
            [currentUserId()]
        );

        // Remove today's BEGINNING CASH rows for this user so the daily prompt
        // re-appears (the summary derives opening cash from these rows).
        query(
            "DELETE FROM cashflow_management
             WHERE user_id = ? AND transaction_type = 'BEGINNING CASH'
               AND DATE(recorded_at) = CURDATE()",
            [currentUserId()]
        );

        audit_log('shift.reset', 'cashier_shift', 0, [
            'reset_by' => currentUserId(),
            'scope' => 'today'
        ]);

        echo json_encode([
            'ok' => true,
            'data' => ['reset' => true]
        ]);
    } catch (Exception $e) {
        error_log("Shift reset error: " . $e->getMessage());
        echo json_encode(['ok' => false, 'error' => 'Failed to reset shift']);
        http_response_code(500);
    }
    exit;
}

echo json_encode([
    'ok' => false,
    'error' => 'Invalid endpoint'
]);
http_response_code(404);
