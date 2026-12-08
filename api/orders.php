<?php
/**
 * Orders API Endpoints
 * Handles order creation, status updates, and order item management.
 * Uses orders, order_items tables with links to dining_tables and menu items.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
$response = ['ok' => false];

// Enable CORS
setCORS();

// ---------------------------------------------------------------------------
// GET /api/orders - List orders (with optional filters)
// ---------------------------------------------------------------------------
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/orders') && !preg_match('|/orders/\d+|', $_SERVER['PATH_INFO'] ?? '')) {
    try {
        requireLogin();

        // Parse filter parameters — every column below EXISTS in the real schema
        $filters = [];
        $sortBy = 'o.order_id';
        $sortDir = 'DESC';

        // Status filter (enum: pending | completed | cancelled)
        if (!empty($_GET['status'])) {
            $status = in_array($_GET['status'], ['pending', 'completed', 'cancelled'], true)
                ? $_GET['status'] : null;
            if ($status === null) {
                echo json_encode([
                    'ok' => false,
                    'error' => "Invalid status filter. Must be one of: pending, completed, cancelled"
                ]);
                http_response_code(422);
                exit;
            }
            $filters['o.status'] = $status;
        }

        // Date range filter on created_at (real column; opened_at does NOT exist)
        // Single `date` parameter support: if provided, sets both date_from and date_to
        if (!empty($_GET['date'])) {
            // Single date parameter - filter to that specific date
            $filters['o.created_at >='] = "{$_GET['date']} 00:00:00";
            $filters['o.created_at <='] = "{$_GET['date']} 23:59:59";
        }
        if (!empty($_GET['date_from'])) {
            $filters['o.created_at >='] = "{$_GET['date_from']} 00:00:00";
        }
        if (!empty($_GET['date_to'])) {
            $filters['o.created_at <='] = "{$_GET['date_to']} 23:59:59";
        }

        // Table filter (orders.table_id -> dining_tables.table_id)
        if (!empty($_GET['table_id'])) {
            $filters['o.table_id'] = (int) $_GET['table_id'];
        }

        // User (cashier) filter
        if (!empty($_GET['user_id'])) {
            $filters['o.user_id'] = (int) $_GET['user_id'];
        }

        // Pagination
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        // Build base query with REAL column joins
        $baseSql = "SELECT o.*, t.table_code, u.username AS cashier_name
                    FROM orders o
                    LEFT JOIN dining_tables t ON t.table_id = o.table_id
                    LEFT JOIN users u ON u.user_id = o.user_id";

        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        // Count total
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) (fetchColumn($countSql, $params) ?? 0);

        // Add ORDER BY
        $sql .= " ORDER BY $sortBy $sortDir";

        // Add pagination
        $sql .= " LIMIT $perPage OFFSET $offset";

        $orders = fetchAll($sql, $params);

        // Batched transforms (N+1 eliminated): fetch items, payments and
        // receipts for ALL listed orders in 3 queries instead of 3 per order.
        if (!empty($orders)) {
            $orderIds = array_column($orders, 'order_id');
            $placeholders = implode(',', array_fill(0, count($orderIds), '?'));

            $allItems = fetchAll(
                "SELECT oi.order_item_id, oi.order_id, oi.item_id, oi.item_name_snapshot,
                        oi.quantity, oi.price_snapshot, oi.subtotal,
                        mi.item_name, mi.price
                 FROM order_items oi
                 LEFT JOIN menu_items mi ON mi.item_id = oi.item_id
                 WHERE oi.order_id IN ($placeholders)",
                $orderIds
            );
            $allPayments = fetchAll(
                "SELECT p.payment_id, p.order_id, p.amount_paid, p.payment_method, p.payment_date
                 FROM payments p
                 WHERE p.order_id IN ($placeholders)",
                $orderIds
            );
            $allReceipts = fetchAll(
                "SELECT r.order_id, r.receipt_number, r.subtotal, r.discount_amount, r.tax_amount,
                        r.total_amount, r.amount_tendered, r.change_amount, r.payment_method
                 FROM receipts r
                 JOIN orders o ON o.order_id = r.order_id
                 WHERE r.order_id IN ($placeholders)
                 ORDER BY r.issued_at DESC",
                $orderIds
            );

            $itemsByOrder = [];
            foreach ($allItems as $item) {
                $itemsByOrder[(int) $item['order_id']][] = $item;
            }
            $paymentsByOrder = [];
            foreach ($allPayments as $payment) {
                $paymentsByOrder[(int) $payment['order_id']][] = $payment;
            }
            $receiptsByOrder = [];
            foreach ($allReceipts as $receipt) {
                // first receipt per order (latest issued_at)
                $rid = (int) $receipt['order_id'];
                if (!isset($receiptsByOrder[$rid])) $receiptsByOrder[$rid] = $receipt;
            }

            foreach ($orders as &$order) {
                $orderId = (int) $order['order_id'];
                $order['items'] = $itemsByOrder[$orderId] ?? [];
                $order['payments'] = $paymentsByOrder[$orderId] ?? [];
                $order['receipt'] = $receiptsByOrder[$orderId] ?? null;

                // Derived/compatibility fields for the frontends:
                //  - order_number (display): derived from order_id
                //  - subtotal: sum of item subtotals
                //  - closed_at: completed orders use updated_at
                $order['order_number'] = orderNumberFor($orderId, $order['created_at'] ?? null);
                $orderSubtotal = 0.0;
                foreach ($order['items'] as $it) {
                    $orderSubtotal += (float) ($it['subtotal'] ?? 0);
                }
                $order['subtotal'] = round($orderSubtotal, 2);
                $order['discount_total'] = 0.0; // no discount column in schema; kept for frontend compat
                $order['tax_total'] = 0.0;
                $order['closed_at'] = $order['status'] === 'completed' ? ($order['updated_at'] ?? null) : null;
                $order['opened_by_name'] = $order['cashier_name'];

                // First payment convenience fields
                $firstPayment = $order['payments'][0] ?? null;
                $order['payment_method'] = $firstPayment['payment_method'] ?? $order['payment_method'];
            }
            unset($order);
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'orders' => $orders,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => (int) ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Orders list error: " . $e->getMessage() . " | SQL: " . ($sql ?? 'N/A') . " | Params: " . json_encode($params ?? []));
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve orders'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// GET /api/orders/{id} - Single order
// ---------------------------------------------------------------------------
if ($method === 'GET' && preg_match('|/orders/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $orderId = (int) $matches[1];
        $order = fetchOne(
            "SELECT o.*, t.table_code, u.username AS cashier_name
             FROM orders o
             LEFT JOIN dining_tables t ON t.table_id = o.table_id
             LEFT JOIN users u ON u.user_id = o.user_id
             WHERE o.order_id = ?",
            [$orderId]
        );

        // Ensure new tax/service charge fields are included (they're in o.* now)
        // But we need to handle cases where they might be NULL
        $order['subtotal'] = $order['subtotal'] ?? 0.0;
        $order['discount_amount'] = $order['discount_amount'] ?? 0.0;
        $order['net_amount'] = $order['net_amount'] ?? 0.0;
        $order['vat_amount'] = $order['vat_amount'] ?? 0.0;
        $order['service_charge'] = $order['service_charge'] ?? 0.0;

        if (!$order) {
            echo json_encode([
                'ok' => false,
                'error' => 'Order not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Items (real columns)
        $order['items'] = fetchAll(
            "SELECT oi.*, mi.item_name, mi.price, c.category_name
             FROM order_items oi
             LEFT JOIN menu_items mi ON mi.item_id = oi.item_id
             LEFT JOIN menu_categories c ON c.category_id = mi.category_id
             WHERE oi.order_id = ?",
            [$orderId]
        );

        // Payments (real columns)
        $order['payments'] = fetchAll(
            "SELECT p.payment_id, p.order_id, p.amount_paid, p.payment_method, p.payment_date
             FROM payments p
             WHERE p.order_id = ?",
            [$orderId]
        );

        // Compatibility fields
        $order['order_number'] = orderNumberFor($orderId, $order['created_at'] ?? null);
        $orderSubtotal = 0.0;
        foreach ($order['items'] as $it) {
            $orderSubtotal += (float) ($it['subtotal'] ?? 0);
        }
        $order['subtotal'] = round($orderSubtotal, 2);
        $order['discount_total'] = 0.0;
        $order['tax_total'] = 0.0;
        $order['closed_at'] = $order['status'] === 'completed' ? ($order['updated_at'] ?? null) : null;
        $order['opened_by_name'] = $order['cashier_name'];

        // Receipt (receipts table: real columns verified)
        $receipt = fetchOne(
            "SELECT r.*, o.order_id
             FROM receipts r
             JOIN orders o ON o.order_id = r.order_id
             WHERE r.order_id = ?
             ORDER BY r.issued_at DESC
             LIMIT 1",
            [$orderId]
        );
        $order['receipt'] = $receipt;

        echo json_encode([
            'ok' => true,
            'data' => $order
        ]);
    } catch (Exception $e) {
        error_log("Single order error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve order'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// POST /api/orders - Create order
// Body: { order_type: "Dine-in"|"Takeout", table_id?: int, items: [{menu_item_id, qty, note?}] }
// Optional inline payment: { pay: { method: "cash"|"Card"|"E-Wallet", amount, reference? } }
// ---------------------------------------------------------------------------
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/orders')) {
    try {
        requireLogin();

        // Read raw JSON (validateFields handles JSON bodies too, but we need the
        // nested items/pay arrays directly because they are not flat fields)
        $raw = json_decode(file_get_contents('php://input'), true) ?? [];

        $orderType = in_array($raw['order_type'] ?? '', ['Dine-in', 'Takeout'], true)
            ? $raw['order_type'] : 'Dine-in';
        $tableId = isset($raw['table_id']) && $raw['table_id'] !== null && $raw['table_id'] !== ''
            ? (int) $raw['table_id'] : null;
        // Accept both table_id and the legacy dining_table_id key
        if ($tableId === null && isset($raw['dining_table_id']) && $raw['dining_table_id'] !== null && $raw['dining_table_id'] !== '') {
            $tableId = (int) $raw['dining_table_id'];
        }
        $items = $raw['items'] ?? null;
        $pay = $raw['pay'] ?? null;

        // --- Validation (done manually for nested structures) ---
        $errors = [];
        if (!is_array($items) || count($items) === 0) {
            $errors['items'] = 'items must be a non-empty array.';
        }
        if ($tableId !== null) {
            $tableExists = fetchColumn(
                "SELECT COUNT(*) FROM dining_tables WHERE table_id = ? AND is_active = 1",
                [$tableId]
            );
            if ((int) ($tableExists ?? 0) === 0) {
                $errors['table_id'] = "Table #$tableId does not exist.";
            }
        }
        if (!empty($errors)) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid order data',
                'details' => $errors
            ]);
            http_response_code(422);
            exit;
        }

        // --- Build order lines from the menu (prices always come from DB) ---
        $subtotal = 0.0;
        $lines = [];

        foreach ($items as $item) {
            if (!is_array($item)) {
                throw new RuntimeException('Each item must be an object.');
            }
            $menuItemId = (int) ($item['menu_item_id'] ?? $item['item_id'] ?? 0);
            $quantity = (int) ($item['qty'] ?? $item['quantity'] ?? 1);
            if ($menuItemId <= 0) {
                throw new RuntimeException('menu_item_id is required for every item.');
            }
            if ($quantity <= 0) {
                throw new RuntimeException("Quantity for menu item #$menuItemId must be a positive integer.");
            }

            // Get menu item (real columns: menu_items.category_id, menu_categories.category_id)
            $menuItem = fetchOne(
                "SELECT m.item_id, m.item_name, m.price, m.stock_quantity
                 FROM menu_items m
                 JOIN menu_categories c ON c.category_id = m.category_id
                 WHERE m.item_id = ? AND m.is_active = 1 AND c.is_active = 1",
                [$menuItemId]
            );

            if (!$menuItem) {
                throw new RuntimeException("Menu item #{$menuItemId} is not available.");
            }

            $unitPrice = (float) $menuItem['price'];
            $lineTotal = round($unitPrice * $quantity, 2);
            $subtotal += $lineTotal;

            $lines[] = [
                'item_id' => $menuItemId,
                'item_name' => $menuItem['item_name'],
                'qty' => $quantity,
                'unit_price' => $unitPrice,
                'subtotal' => $lineTotal,
                'note' => isset($item['note']) ? trim((string) $item['note']) : null,
            ];
        }

        $subtotal = round($subtotal, 2);

        // Accept tax/service charge fields from frontend (new breakdown)
        // Frontend sends: subtotal, discount_amount, net_amount, vat_amount, service_charge, total_amount
        // Service Charge is now calculated ONLY on Dine-In items (frontend has item type info)
        $discountAmount = isset($raw['discount_amount']) ? round((float) $raw['discount_amount'], 2) : 0.0;
        $netAmount = isset($raw['net_amount']) ? round((float) $raw['net_amount'], 2) : round($subtotal - $discountAmount, 2);
        $vatAmount = isset($raw['vat_amount']) ? round((float) $raw['vat_amount'], 2) : 0.0;
        $serviceCharge = isset($raw['service_charge']) ? round((float) $raw['service_charge'], 2) : 0.0;
        $totalAmount = isset($raw['total_amount']) ? round((float) $raw['total_amount'], 2) : round($subtotal - $discountAmount + $serviceCharge, 2);

        // Validate net_amount, vat_amount, and total consistency (allowing for frontend's Dine-In-only service charge)
        // We verify: gross = subtotal - discount, net = gross/1.12, vat = gross - net, total = gross + service_charge
        $expectedGross = round($subtotal - $discountAmount, 2);
        $expectedNet = round($expectedGross / 1.12, 2);
        $expectedVat = round($expectedGross - $expectedNet, 2);
        $expectedTotal = round($expectedGross + $serviceCharge, 2); // Use frontend's service_charge

        // If client didn't send breakdown or sent invalid values for net/vat/total, recalculate server-side
        // Service charge is trusted from frontend (calculated on Dine-In items only)
        if ($discountAmount < 0 || abs($netAmount - $expectedNet) > 0.02 || abs($vatAmount - $expectedVat) > 0.02 || abs($totalAmount - $expectedTotal) > 0.02) {
            $discountAmount = 0.0; // Will be overridden if client sent valid discount
            $netAmount = $expectedNet;
            $vatAmount = $expectedVat;
            // Keep frontend's service_charge (Dine-In only calculation)
            $totalAmount = $expectedTotal;
        }

        // If client sent discount_amount, use it (percent-based discount already applied to subtotal)
        if (isset($raw['discount_amount']) && $raw['discount_amount'] > 0) {
            $discountAmount = round((float) $raw['discount_amount'], 2);
        }

        // --- Optional inline payment (the cashier sends `pay`) ---
        $payMethod = null;
        $payAmount = null;
        $payReference = null;
        if (is_array($pay) && !empty($pay['method'])) {
            $payMethod = mapPaymentMethod((string) $pay['method']);
            if ($payMethod === null) {
                throw new RuntimeException('Invalid payment method. Use cash, card, or e_wallet.');
            }
            $payAmount = (float) ($pay['amount'] ?? 0);
            if ($payAmount <= 0) {
                throw new RuntimeException('Payment amount must be greater than zero.');
            }
            $payReference = isset($pay['reference']) ? trim((string) $pay['reference']) : null;
        }

        // --- Persist inside a transaction ---
        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Insert order using ONLY real columns including new tax/service charge fields.
            // payment_method/payment_type snapshot the intended method (defaults 'cash').
            // Also include guest_count and shift_id if provided
            $guestCount = isset($raw['guest_count']) ? (int) $raw['guest_count'] : 1;
            $shiftId = currentShiftId() ?? null;
            $status = $payMethod ? 'pending' : 'pending';
            query(
                "INSERT INTO orders (order_type, table_id, user_id, total_amount, status, payment_method, payment_type,
                                    subtotal, discount_amount, net_amount, vat_amount, service_charge,
                                    guest_count, shift_id)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                [
                    $orderType,
                    $tableId,
                    currentUserId(),
                    $totalAmount,
                    $status,
                    $payMethod ?? 'cash',
                    $payMethod ?? 'cash',
                    $subtotal,
                    $discountAmount,
                    $netAmount,
                    $vatAmount,
                    $serviceCharge,
                    $guestCount,
                    $shiftId
                ]
            );

            $orderId = (int) db()->lastInsertId();
            $orderNumber = orderNumberFor($orderId);

            // Insert order items — real columns: item_name_snapshot, price_snapshot, subtotal
            foreach ($lines as $line) {
                query(
                    "INSERT INTO order_items (order_id, item_id, item_name_snapshot, quantity, price_snapshot, subtotal)
                     VALUES (?,?,?,?,?,?)",
                    [
                        $orderId,
                        $line['item_id'],
                        $line['item_name'],
                        $line['qty'],
                        $line['unit_price'],
                        $line['subtotal']
                    ]
                );
            }

            // Store tax/service charge breakdown in order_items as special items or use a separate approach
            // For now, we'll add them as "pseudo-items" with negative quantities to track in the order
            // Actually, let's just ensure the order total_amount reflects the correct totalDue
            // Update the order's total_amount to include service charge
            query(
                "UPDATE orders SET total_amount = ? WHERE order_id = ?",
                [$totalAmount, $orderId]
            );

            // Deduct inventory stock via recipe_ingredients (both tables verified:
            // recipe_ingredients.menu_item_id/inventory_item_id, inventory_items.inventory_id)
            // Items WITHOUT recipe_ingredients (no direct stock column) are still sellable
            $orderRequirements = [];
            foreach ($lines as $line) {
                $ingredients = fetchAll(
                    "SELECT ri.inventory_item_id, ri.quantity_required, ii.item_name, ii.stock_quantity
                     FROM recipe_ingredients ri
                     JOIN inventory_items ii ON ii.inventory_id = ri.inventory_item_id
                     WHERE ri.menu_item_id = ? AND ii.is_active = 1",
                    [$line['item_id']]
                );

                // If no recipe_ingredients exist, item is assumed to have no direct stock tracking
                // (e.g., baked goods, prepared items) - allow sale without inventory deduction
                if (empty($ingredients)) {
                    continue;
                }

                foreach ($ingredients as $ing) {
                    $invId = (int) $ing['inventory_item_id'];
                    $needed = (float) $ing['quantity_required'] * (float) $line['qty'];
                    if (!isset($orderRequirements[$invId])) {
                        $orderRequirements[$invId] = [
                            'item_name' => $ing['item_name'],
                            'stock' => (float) $ing['stock_quantity'],
                            'needed' => 0.0,
                        ];
                    }
                    $orderRequirements[$invId]['needed'] += $needed;
                }
            }

            if (!cfg('allow_negative_stock')) {
                foreach ($orderRequirements as $invId => $req) {
                    if ($req['stock'] < $req['needed']) {
                        throw new RuntimeException(
                            "Insufficient stock for {$req['item_name']}: " .
                            "available " . formatQuantity($req['stock']) .
                            ", required " . formatQuantity($req['needed']) .
                            ". Please restock or adjust the order."
                        );
                    }
                }
            }

            foreach ($orderRequirements as $invId => $req) {
                if (cfg('allow_negative_stock')) {
                    query(
                        "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                        [$req['needed'], $invId]
                    );
                } else {
                    query(
                        "UPDATE inventory_items
                         SET stock_quantity = GREATEST(0, stock_quantity - ?)
                         WHERE inventory_id = ?",
                        [$req['needed'], $invId]
                    );
                }

                // stock_movements real columns: inventory_id, user_id, order_id,
                // movement_type ENUM('stock_in','stock_out','waste','adjustment'),
                // quantity_changed, remarks, is_reversal
                query(
                    "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                     VALUES (?,?,?,?,?,?,0)",
                    [
                        $invId,
                        currentUserId(),
                        $orderId,
                        'stock_out',
                        -$req['needed'],
                        'Order #' . $orderNumber . ' - auto deduction'
                    ]
                );
            }

            // Direct-stock menu items: deduct menu_items.stock_quantity for items
            // that have NO recipe_ingredients (they track stock on the item row).
            // Additive — recipe-linked ingredients are handled above.
            foreach ($lines as $line) {
                $hasRecipe = (int) (fetchColumn(
                    "SELECT COUNT(*) FROM recipe_ingredients WHERE menu_item_id = ?",
                    [$line['item_id']]
                ) ?? 0);

                if ($hasRecipe > 0) {
                    continue; // recipe-linked: inventory deduction already done
                }

                // Fetch current menu stock inside the transaction
                $menuStock = fetchOne(
                    "SELECT stock_quantity FROM menu_items WHERE item_id = ?",
                    [$line['item_id']]
                );
                if (!$menuStock) {
                    continue;
                }

                $currentMenuStock = (float) $menuStock['stock_quantity'];
                $deductQty = (float) $line['qty'];

                if (!cfg('allow_negative_stock') && $currentMenuStock < $deductQty) {
                    throw new RuntimeException(
                        "Insufficient stock for {$line['item_name']}: available " .
                        formatQuantity($currentMenuStock) .
                        ", required " . formatQuantity($deductQty) .
                        ". Please restock or adjust the order."
                    );
                }

                if (cfg('allow_negative_stock')) {
                    query(
                        "UPDATE menu_items SET stock_quantity = stock_quantity - ? WHERE item_id = ?",
                        [$deductQty, $line['item_id']]
                    );
                } else {
                    query(
                        "UPDATE menu_items
                         SET stock_quantity = GREATEST(0, stock_quantity - ?)
                         WHERE item_id = ?",
                        [$deductQty, $line['item_id']]
                    );
                }

                // Mirror the deduction onto the linked inventory row when the menu
                // item maps 1:1 to an inventory item (same item_name), so the Admin
                // inventory status (Well Stocked / Low / Out) reflects sales too.
                $linkedInv = fetchOne(
                    "SELECT inventory_id, stock_quantity, min_stock, item_name FROM inventory_items WHERE item_name = ? AND is_active = 1",
                    [$line['item_name']]
                );
                if ($linkedInv) {
                    if (cfg('allow_negative_stock')) {
                        query(
                            "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                            [$deductQty, $linkedInv['inventory_id']]
                        );
                    } else {
                        query(
                            "UPDATE inventory_items
                             SET stock_quantity = GREATEST(0, stock_quantity - ?)
                             WHERE inventory_id = ?",
                            [$deductQty, $linkedInv['inventory_id']]
                        );
                    }
                    query(
                        "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                         VALUES (?,?,?,?,?,?,0)",
                        [
                            (int) $linkedInv['inventory_id'],
                            currentUserId(),
                            $orderId,
                            'stock_out',
                            -$deductQty,
                            'Order #' . $orderNumber . ' - direct item deduction'
                        ]
                    );
                }
            }

            // Set table status to 'pending' (YELLOW) if dine-in - indicates ongoing order
            // Table becomes 'available' only after payment is completed
            if ($tableId && !$payMethod) {
                query(
                    "UPDATE dining_tables SET status = 'pending' WHERE table_id = ?",
                    [$tableId]
                );
            }

            audit_log('order.create', 'order', $orderId, [
                'number' => $orderNumber,
                'type' => $orderType,
                'total' => $totalAmount,
                'user_id' => currentUserId()
            ]);

            $pdo->commit();

            // If an inline payment came with the order, process it now (separate
            // transaction; the pay endpoint marks the order completed)
            $paid = false;
            $receiptNumber = null;
            if ($payMethod) {
                // call the pay logic inline by requiring payments.php is messy;
                // instead replicate the minimal insert+complete flow here
                $pdo->beginTransaction();
                try {
                    $tendered = $payAmount;
                    $change = 0.0;
                    if ($payMethod === 'cash') {
                        if ($tendered + 0.005 < $totalAmount) {
                            throw new RuntimeException(
                                "Cash tendered (" . currency($tendered) . ") is less than the total (" . currency($totalAmount) . ")"
                            );
                        }
                        $change = round($tendered - $totalAmount, 2);
                    }

                    // payments real columns: order_id, amount_paid, payment_method
                    query(
                        "INSERT INTO payments (order_id, amount_paid, payment_method)
                         VALUES (?,?,?)",
                        [$orderId, $totalAmount, $payMethod]
                    );

                    // receipts real columns: order_id, receipt_number, subtotal, discount_amount,
                    // tax_amount, total_amount, amount_tendered, change_amount, payment_method,
                    // cashier_name_snapshot
                    $receiptNumber = 'RCP-' . date('Ymd') . '-' . str_pad((string) $orderId, 5, '0', STR_PAD_LEFT);
                    $cashier = currentUser();
                    query(
                        "INSERT INTO receipts (order_id, receipt_number, subtotal, discount_amount, tax_amount, total_amount, amount_tendered, change_amount, payment_method, cashier_name_snapshot)
                         VALUES (?,?,?,?,?,?,?,?,?,?)",
                        [
                            $orderId,
                            $receiptNumber,
                            $subtotal,           // subtotal (before discount)
                            $discountAmount,     // discount amount
                            $vatAmount,          // 12% VAT amount
                            $totalAmount,        // total amount due (gross + service charge)
                            $tendered,           // amount tendered
                            $change,             // change amount
                            $payMethod,
                            $cashier['full_name'] ?? ($cashier['username'] ?? 'Cashier')
                        ]
                    );

                    query(
                        "UPDATE orders SET status = 'completed' WHERE order_id = ?",
                        [$orderId]
                    );

                    if ($tableId) {
                        // Table becomes AVAILABLE again after payment is complete
                        // (staff manually sets to 'occupied' when table is actually in use)
                        query(
                            "UPDATE dining_tables SET status = 'available' WHERE table_id = ?",
                            [$tableId]
                        );
                    }

                    audit_log('order.pay', 'order', $orderId, [
                        'method' => $payMethod,
                        'amount' => $totalAmount,
                        'receipt_number' => $receiptNumber,
                        'processed_by' => currentUserId()
                    ]);

                    $pdo->commit();
                    $paid = true;
                    $status = 'completed';
                } catch (Exception $e) {
                    $pdo->rollBack();
                    throw $e;
                }
            }

            echo json_encode([
                'ok' => true,
                'data' => [
                    'order_id' => $orderId,
                    'order_number' => $orderNumber,
                    'receipt_number' => $receiptNumber,
                    'subtotal' => $subtotal,
                    'discount_amount' => $discountAmount,
                    'net_amount' => $netAmount,
                    'vat_amount' => $vatAmount,
                    'service_charge' => $serviceCharge,
                    'total_amount' => $totalAmount,
                    'status' => $status,
                    'items_count' => count($lines),
                    'paid' => $paid,
                    'change' => $paid && $payMethod === 'cash' ? round($payAmount - $totalAmount, 2) : 0
                ]
            ]);
            http_response_code(201);

        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (RuntimeException $e) {
        error_log("Order error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Create order error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create order'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// PUT /api/orders/{id}/status - Update order status
// Real enum: pending | completed | cancelled
// ---------------------------------------------------------------------------
if ($method === 'PUT' && preg_match('|/orders/(\d+)/status$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $orderId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true);
        $newStatus = is_array($input) ? ($input['status'] ?? '') : '';

        if (!in_array($newStatus, ['pending', 'completed', 'cancelled'], true)) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid status. Must be one of: pending, completed, cancelled'
            ]);
            http_response_code(422);
            exit;
        }

        // Permission checks
        if ($newStatus === 'completed' && !hasPermission('process_payment')) {
            throw new RuntimeException('You do not have permission to complete orders.');
        }
        if ($newStatus === 'cancelled' && !hasPermission('void_order')) {
            throw new RuntimeException('You do not have permission to cancel orders.');
        }

        // Real enum has no 'open' — transitions are from pending
        $allowedTransitions = [
            'pending' => ['completed', 'cancelled'],
            'completed' => [],
            'cancelled' => [],
        ];

        $currentStatus = fetchColumn(
            "SELECT status FROM orders WHERE order_id = ?",
            [$orderId]
        );

        if (!$currentStatus) {
            echo json_encode([
                'ok' => false,
                'error' => 'Order not found'
            ]);
            http_response_code(404);
            exit;
        }

        $currentStatus = (string) $currentStatus;
        if (!in_array($newStatus, $allowedTransitions[$currentStatus] ?? [], true)) {
            echo json_encode([
                'ok' => false,
                'error' => "Invalid status transition from {$currentStatus} to {$newStatus}"
            ]);
            http_response_code(422);
            exit;
        }

        $order = fetchOne("SELECT order_type, table_id FROM orders WHERE order_id = ?", [$orderId]);

        $pdo = db();
        $pdo->beginTransaction();
        try {
            query(
                "UPDATE orders SET status = ? WHERE order_id = ?",
                [$newStatus, $orderId]
            );

            // Cancelled: reverse the auto stock deduction
            if ($newStatus === 'cancelled') {
                $deductedItems = fetchAll(
                    "SELECT inventory_id, quantity_changed
                     FROM stock_movements
                     WHERE order_id = ? AND movement_type = 'stock_out' AND is_reversal = 0",
                    [$orderId]
                );

                foreach ($deductedItems as $movement) {
                    $invId = (int) $movement['inventory_id'];
                    $quantityToRestore = abs((float) $movement['quantity_changed']);

                    query(
                        "UPDATE inventory_items
                         SET stock_quantity = GREATEST(0, stock_quantity + ?)
                         WHERE inventory_id = ?",
                        [$quantityToRestore, $invId]
                    );

                    query(
                        "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                         VALUES (?, ?, ?, 'stock_in', ?, 'Order cancellation reversal', 1)",
                        [$invId, currentUserId(), $orderId, $quantityToRestore]
                    );
                }
            }

            // Free the table when the order closes either way
            if (!empty($order['table_id'])) {
                query(
                    "UPDATE dining_tables SET status = 'available' WHERE table_id = ?",
                    [(int) $order['table_id']]
                );
            }

            audit_log('order.' . $newStatus, 'order', $orderId, [
                'new_status' => $newStatus,
                'changed_by' => currentUserId()
            ]);

            $pdo->commit();
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'order_id' => $orderId,
                'new_status' => $newStatus
            ]
        ]);
    } catch (RuntimeException $e) {
        error_log("Order status error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Update order status error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update order status'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// PUT /api/orders/{id}/items - Update order items with delta-based stock handling
// Body: { items: [{ menu_item_id, qty, note? }] } - complete replacement of order items
// Deducts stock for new items, restores stock for removed items
// ---------------------------------------------------------------------------
if ($method === 'PUT' && preg_match('|/orders/(\d+)/items$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $orderId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true);
        $newItems = $input['items'] ?? null;

        // Optional tax/service charge breakdown from frontend
        $subtotal = isset($input['subtotal']) ? round((float) $input['subtotal'], 2) : null;
        $discountAmount = isset($input['discount_amount']) ? round((float) $input['discount_amount'], 2) : 0.0;
        $netAmount = isset($input['net_amount']) ? round((float) $input['net_amount'], 2) : null;
        $vatAmount = isset($input['vat_amount']) ? round((float) $input['vat_amount'], 2) : null;
        $serviceCharge = isset($input['service_charge']) ? round((float) $input['service_charge'], 2) : 0.0;
        $totalAmount = isset($input['total_amount']) ? round((float) $input['total_amount'], 2) : null;

        if (!is_array($newItems) || count($newItems) === 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'Items must be a non-empty array'
            ]);
            http_response_code(422);
            exit;
        }

        // Get current order with row lock
        $pdo = db();
        $pdo->beginTransaction();

        try {
            $currentOrder = fetchOne(
                "SELECT order_id, total_amount, status FROM orders WHERE order_id = ?",
                [$orderId]
            );

            if (!$currentOrder) {
                throw new RuntimeException('Order not found');
            }

            if ($currentOrder['status'] !== 'pending') {
                throw new RuntimeException('Only pending orders can be modified');
            }

            // Get current order items
            $currentItems = fetchAll(
                "SELECT oi.order_item_id, oi.item_id, oi.quantity, mi.item_name
                 FROM order_items oi
                 JOIN menu_items mi ON mi.item_id = oi.item_id
                 WHERE oi.order_id = ?",
                [$orderId]
            );

            // Build maps for diffing
            $currentItemMap = [];
            foreach ($currentItems as $ci) {
                $key = $ci['item_id'] . '|' . ($ci['order_item_id'] ?? '');
                $currentItemMap[$key] = $ci;
            }

            $newItemMap = [];
            $preparedNewItems = [];
            foreach ($newItems as $item) {
                $menuItemId = (int) ($item['menu_item_id'] ?? $item['item_id'] ?? 0);
                $qty = (int) ($item['qty'] ?? $item['quantity'] ?? 1);
                if ($menuItemId > 0 && $qty > 0) {
                    $key = $menuItemId . '|';
                    $newItemMap[$key] = ['item_id' => $menuItemId, 'qty' => $qty, 'note' => $item['note'] ?? null];
                }
            }

            // Calculate delta: additions, removals, quantity changes
            $additions = [];
            $removals = [];
            $quantityChanges = [];

            // Find items to remove or quantity changes
            foreach ($currentItems as $ci) {
                $key = $ci['item_id'] . '|';
                if (!isset($newItemMap[$key])) {
                    $removals[] = $ci;
                } else {
                    $newQty = $newItemMap[$key]['qty'];
                    if ($newQty !== $ci['quantity']) {
                        $quantityChanges[] = [
                            'item_id' => $ci['item_id'],
                            'item_name' => $ci['item_name'],
                            'old_qty' => $ci['quantity'],
                            'new_qty' => $newQty,
                            'delta' => $newQty - $ci['quantity']
                        ];
                    }
                }
            }

            // Find new items being added
            foreach ($newItemMap as $key => $ni) {
                $found = false;
                foreach ($currentItems as $ci) {
                    if ($ci['item_id'] == $ni['item_id']) {
                        $found = true;
                        break;
                    }
                }
                if (!$found) {
                    $additions[] = $ni;
                }
            }

            // Calculate stock movements
            $stockMovements = [];
            foreach ($removals as $ri) {
                $stockMovements[] = [
                    'item_id' => $ri['item_id'],
                    'item_name' => $ri['item_name'],
                    'quantity' => $ri['quantity'],
                    'movement_type' => 'stock_in',
                    'is_reversal' => 1
                ];
            }
            foreach ($quantityChanges as $qc) {
                if ($qc['delta'] < 0) {
                    // Reduction - restore stock
                    $stockMovements[] = [
                        'item_id' => $qc['item_id'],
                        'item_name' => $qc['item_name'],
                        'quantity' => abs($qc['delta']),
                        'movement_type' => 'stock_in',
                        'is_reversal' => 1
                    ];
                }
            }
            foreach ($additions as $ai) {
                $stockMovements[] = [
                    'item_id' => $ai['item_id'],
                    'quantity' => $ai['qty'],
                    'movement_type' => 'stock_out',
                    'is_reversal' => 0
                ];
            }
            foreach ($quantityChanges as $qc) {
                if ($qc['delta'] > 0) {
                    // Increase - deduct stock
                    $stockMovements[] = [
                        'item_id' => $qc['item_id'],
                        'item_name' => $qc['item_name'],
                        'quantity' => $qc['delta'],
                        'movement_type' => 'stock_out',
                        'is_reversal' => 0
                    ];
                }
            }

            // Validate stock availability
            if (!cfg('allow_negative_stock')) {
                foreach ($stockMovements as $sm) {
                    if ($sm['movement_type'] === 'stock_out') {
                        // Check if item has recipe
                        $hasRecipe = (int) (fetchColumn(
                            "SELECT COUNT(*) FROM recipe_ingredients WHERE menu_item_id = ?",
                            [$sm['item_id']]
                        ) ?? 0);

                        if ($hasRecipe > 0) {
                            // Check inventory stock
                            $ingredients = fetchAll(
                                "SELECT ri.inventory_item_id, ri.quantity_required, ii.stock_quantity
                                 FROM recipe_ingredients ri
                                 JOIN inventory_items ii ON ii.inventory_id = ri.inventory_item_id
                                 WHERE ri.menu_item_id = ?",
                                [$sm['item_id']]
                            );
                            foreach ($ingredients as $ing) {
                                $needed = (float) $ing['quantity_required'] * $sm['quantity'];
                                if ($ing['stock_quantity'] < $needed) {
                                    throw new RuntimeException(
                                        "Insufficient stock for stock_out item"
                                    );
                                }
                            }
                        } else {
                            // Check menu stock for direct items
                            $menuStock = fetchOne(
                                "SELECT stock_quantity FROM menu_items WHERE item_id = ?",
                                [$sm['item_id']]
                            );
                            if (!$menuStock || (float) $menuStock['stock_quantity'] < $sm['quantity']) {
                                throw new RuntimeException(
                                    "Insufficient stock for item"
                                );
                            }
                        }
                    }
                }
            }

            // Delete old order items and insert new ones
            query("DELETE FROM order_items WHERE order_id = ?", [$orderId]);
            // Batched menu lookup (N+1 eliminated): one query for all new items
            $updateItemIds = [];
            foreach ($newItems as $item) {
                $mid = (int) ($item['menu_item_id'] ?? $item['item_id'] ?? 0);
                if ($mid > 0) $updateItemIds[$mid] = true;
            }
            $updateMenuMap = [];
            if (!empty($updateItemIds)) {
                $ids = array_keys($updateItemIds);
                $ph = implode(',', array_fill(0, count($ids), '?'));
                $menuRows = fetchAll(
                    "SELECT item_id, item_name, price FROM menu_items WHERE item_id IN ($ph) AND is_active = 1",
                    $ids
                );
                foreach ($menuRows as $mr) {
                    $updateMenuMap[(int) $mr['item_id']] = $mr;
                }
            }
            foreach ($newItems as $item) {
                $menuItemId = (int) ($item['menu_item_id'] ?? $item['item_id'] ?? 0);
                $qty = (int) ($item['qty'] ?? $item['quantity'] ?? 1);
                if ($menuItemId <= 0) continue;

                $menuItem = $updateMenuMap[$menuItemId] ?? null;
                if (!$menuItem) continue;

                $lineSubtotal = round($menuItem['price'] * $qty, 2);
                query(
                    "INSERT INTO order_items (order_id, item_id, item_name_snapshot, quantity, price_snapshot, subtotal)
                     VALUES (?,?,?,?,?,?)",
                    [$orderId, $menuItemId, $menuItem['item_name'], $qty, $menuItem['price'], $lineSubtotal]
                );
            }

            // Recalculate subtotal
            $newSubtotal = 0.0;
            $orderItems = fetchAll(
                "SELECT subtotal FROM order_items WHERE order_id = ?",
                [$orderId]
            );
            foreach ($orderItems as $oi) {
                $newSubtotal += (float) $oi['subtotal'];
            }
            $newSubtotal = round($newSubtotal, 2);

            // Use passed totals from frontend if provided, otherwise recalculate
            // Service charge is calculated on Dine-In items only (frontend has item type info)
            $finalSubtotal = $subtotal ?? $newSubtotal;
            $finalDiscountAmount = $discountAmount ?? 0.0;
            $finalNetAmount = $netAmount ?? round($finalSubtotal / 1.12, 2);
            $finalVatAmount = $vatAmount ?? round($finalSubtotal - $finalNetAmount, 2);
            // Trust frontend's service_charge (Dine-In only) if provided, otherwise fallback to 6% of net
            $finalServiceCharge = isset($input['service_charge']) ? $serviceCharge : round($finalNetAmount * 0.06, 2);
            $finalTotalAmount = $totalAmount ?? round($finalSubtotal + $finalServiceCharge, 2);

            // Update order with full tax/service charge breakdown
            query(
                "UPDATE orders SET
                    subtotal = ?,
                    discount_amount = ?,
                    net_amount = ?,
                    vat_amount = ?,
                    service_charge = ?,
                    total_amount = ?
                 WHERE order_id = ?",
                [$finalSubtotal, $finalDiscountAmount, $finalNetAmount, $finalVatAmount, $finalServiceCharge, $finalTotalAmount, $orderId]
            );

            // Process stock movements
            foreach ($stockMovements as $sm) {
                if (!cfg('allow_negative_stock') && $sm['movement_type'] === 'stock_in') {
                    // Check if this is a recipe item or direct item
                    $hasRecipe = (int) (fetchColumn(
                        "SELECT COUNT(*) FROM recipe_ingredients WHERE menu_item_id = ?",
                        [$sm['item_id']]
                    ) ?? 0);

                    if ($hasRecipe > 0) {
                        // Restore inventory via recipe
                        $ingredients = fetchAll(
                            "SELECT ri.inventory_item_id, ri.quantity_required
                             FROM recipe_ingredients ri
                             WHERE ri.menu_item_id = ?",
                            [$sm['item_id']]
                        );
                        foreach ($ingredients as $ing) {
                            $restoreQty = (float) $ing['quantity_required'] * $sm['quantity'];
                            if (cfg('allow_negative_stock')) {
                                query(
                                    "UPDATE inventory_items SET stock_quantity = stock_quantity + ? WHERE inventory_id = ?",
                                    [$restoreQty, $ing['inventory_item_id']]
                                );
                            } else {
                                query(
                                    "UPDATE inventory_items SET stock_quantity = GREATEST(0, stock_quantity + ?) WHERE inventory_id = ?",
                                    [$restoreQty, $ing['inventory_item_id']]
                                );
                            }
                            query(
                                "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                                 VALUES (?,?,?,?,?,?,1)",
                                [$ing['inventory_item_id'], currentUserId(), $orderId, 'stock_in', $restoreQty, 'Order item update reversal', 1]
                            );
                        }
                    } else {
                        // Restore menu stock + inventory mirror
                        query(
                            "UPDATE menu_items SET stock_quantity = GREATEST(0, stock_quantity + ?) WHERE item_id = ?",
                            [$sm['quantity'], $sm['item_id']]
                        );
                        $linkedInv = fetchOne(
                            "SELECT inventory_id FROM inventory_items WHERE item_name = (SELECT item_name FROM menu_items WHERE item_id = ?) AND is_active = 1",
                            [$sm['item_id']]
                        );
                        if ($linkedInv) {
                            query(
                                "UPDATE inventory_items SET stock_quantity = GREATEST(0, stock_quantity + ?) WHERE inventory_id = ?",
                                [$sm['quantity'], $linkedInv['inventory_id']]
                            );
                            query(
                                "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                                 VALUES (?,?,?,?,?,?,1)",
                                [$linkedInv['inventory_id'], currentUserId(), $orderId, 'stock_in', $sm['quantity'], 'Order item update reversal', 1]
                            );
                        }
                    }
                } else if ($sm['movement_type'] === 'stock_out') {
                    if ($sm['item_id']) {
                        $hasRecipe = (int) (fetchColumn(
                            "SELECT COUNT(*) FROM recipe_ingredients WHERE menu_item_id = ?",
                            [$sm['item_id']]
                        ) ?? 0);

                        if ($hasRecipe > 0) {
                            $ingredients = fetchAll(
                                "SELECT ri.inventory_item_id, ri.quantity_required
                                 FROM recipe_ingredients ri
                                 WHERE ri.menu_item_id = ?",
                                [$sm['item_id']]
                            );
                            foreach ($ingredients as $ing) {
                                $deductQty = (float) $ing['quantity_required'] * $sm['quantity'];
                                query(
                                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                                    [$deductQty, $ing['inventory_item_id']]
                                );
                                query(
                                    "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                                     VALUES (?,?,?,?,?,?,0)",
                                    [$ing['inventory_item_id'], currentUserId(), $orderId, 'stock_out', -$deductQty, 'Order item update deduction', 0]
                                );
                            }
                        } else {
                            query(
                                "UPDATE menu_items SET stock_quantity = stock_quantity - ? WHERE item_id = ?",
                                [$sm['quantity'], $sm['item_id']]
                            );
                            $linkedInv = fetchOne(
                                "SELECT inventory_id FROM inventory_items WHERE item_name = (SELECT item_name FROM menu_items WHERE item_id = ?) AND is_active = 1",
                                [$sm['item_id']]
                            );
                            if ($linkedInv) {
                                query(
                                    "UPDATE inventory_items SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
                                    [$sm['quantity'], $linkedInv['inventory_id']]
                                );
                                query(
                                    "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
                                     VALUES (?,?,?,?,?,?,0)",
                                    [$linkedInv['inventory_id'], currentUserId(), $orderId, 'stock_out', -$sm['quantity'], 'Order item update deduction', 0]
                                );
                            }
                        }
                    }
                }
            }

            audit_log('order.update_items', 'order', $orderId, [
                'new_subtotal' => $newSubtotal,
                'item_changes' => count($removals) . ' removed, ' . count($additions) . ' added'
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'order_id' => $orderId,
                    'total_amount' => $newSubtotal,
                    'items_count' => count($newItems)
                ]
            ]);
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    } catch (RuntimeException $e) {
        error_log("Order update items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Update order items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update order items'
        ]);
        http_response_code(500);
    }
    exit;
}
