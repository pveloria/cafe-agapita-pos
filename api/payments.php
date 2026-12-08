<?php
/**
 * Payments API Endpoints
 * Handles payment recording for orders via payments and receipts tables.
 * Supports cash, card, and e-wallet payment methods with receipt generation.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$httpMethod = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// ---------------------------------------------------------------------------
// POST /api/orders/{id}/pay - Record payment for an order
// Body: { method: "cash"|"Card"|"E-Wallet"|"cash"|"card"|"e_wallet",
//         amount: number, reference?: string }
// ---------------------------------------------------------------------------
if ($httpMethod === 'POST' && preg_match('|/orders/(\d+)/pay$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('process_payment');

        $orderId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        // Map the frontend label to the real enum value
        $rawMethod = trim((string) ($input['method'] ?? ''));
        $paymentMethod = mapPaymentMethod($rawMethod);
        if ($paymentMethod === null) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid payment method. Use cash, card, or e_wallet.',
                'details' => ['method' => "Received: {$rawMethod}"]
            ]);
            http_response_code(422);
            exit;
        }

        $amount = (float) ($input['amount'] ?? 0);
        if ($amount <= 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid payment data',
                'details' => ['amount' => 'amount must be greater than zero.']
            ]);
            http_response_code(422);
            exit;
        }

        // Bank transfer is valid on receipts but not on payments — normalize to card
        $receiptMethod = $paymentMethod;

        // Get order with row lock (real columns only) - include tax/service charge fields
        $order = fetchOne(
            "SELECT o.order_id, o.total_amount, o.subtotal, o.discount_amount, o.net_amount, o.vat_amount, o.service_charge, o.status, o.table_id
             FROM orders o
             WHERE o.order_id = ?
             FOR UPDATE",
            [$orderId]
        );

        if (!$order) {
            echo json_encode([
                'ok' => false,
                'error' => 'Order not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Only pending orders can be paid (real enum: pending|completed|cancelled)
        if (!in_array($order['status'], ['pending'], true)) {
            echo json_encode([
                'ok' => false,
                'error' => "Order cannot be paid. Current status: {$order['status']}"
            ]);
            http_response_code(422);
            exit;
        }

        // Double payment guard: a payment row for this order already exists
        $existingPayment = fetchOne(
            "SELECT payment_id FROM payments WHERE order_id = ? LIMIT 1",
            [$orderId]
        );

        if ($existingPayment) {
            echo json_encode([
                'ok' => false,
                'error' => 'Order is already paid'
            ]);
            http_response_code(422);
            exit;
        }

        // Use the new tax/service charge breakdown from the order
        $subtotal = (float) ($order['subtotal'] ?? $order['total_amount']);
        $discountAmount = (float) ($order['discount_amount'] ?? 0.0);
        $netAmount = (float) ($order['net_amount'] ?? 0.0);
        $vatAmount = (float) ($order['vat_amount'] ?? 0.0);
        $serviceCharge = (float) ($order['service_charge'] ?? 0.0);
        $total = (float) ($order['total_amount'] ?? $subtotal - $discountAmount + $serviceCharge);
        $tendered = $amount;

        // Cash handling
        if ($paymentMethod === 'cash') {
            if ($tendered + 0.005 < $total) {
                echo json_encode([
                    'ok' => false,
                    'error' => "Cash tendered (" . currency($tendered) . ") is less than the total (" . currency($total) . ")"
                ]);
                http_response_code(422);
                exit;
            }
            $change = round($tendered - $total, 2);
        } else {
            // For non-cash, amount must match the order total exactly
            if (abs($tendered - $total) > 0.01) {
                echo json_encode([
                    'ok' => false,
                    'error' => "Payment amount must match order total exactly for non-cash methods"
                ]);
                http_response_code(422);
                exit;
            }
            $change = 0.0;
        }

        $pdo = db();
        $pdo->beginTransaction();

        try {
            // Insert payment — real columns: order_id, amount_paid, payment_method
            query(
                "INSERT INTO payments (order_id, amount_paid, payment_method)
                 VALUES (?,?,?)",
                [$orderId, $total, $paymentMethod]
            );

            $paymentId = (int) db()->lastInsertId();

            // Generate receipt number
            $receiptNumber = 'RCP-' . date('Ymd') . '-' . str_pad((string) $orderId, 5, '0', STR_PAD_LEFT);

            // Insert receipt — real columns (cashier_name_snapshot is NOT NULL)
            $cashier = currentUser();
            $cashierName = $cashier['full_name'] ?? ($cashier['username'] ?? 'Cashier');
            query(
                "INSERT INTO receipts (order_id, receipt_number, subtotal, discount_amount, tax_amount, total_amount, amount_tendered, change_amount, payment_method, cashier_name_snapshot)
                 VALUES (?,?,?,?,?,?,?,?,?,?)",
                [
                    $orderId,
                    $receiptNumber,
                    $subtotal,
                    $discountAmount,
                    $vatAmount,
                    $total,
                    $tendered,
                    $change,
                    $receiptMethod,
                    $cashierName
                ]
            );

            // Update order status — real column is 'status'; updated_at auto-updates
            query(
                "UPDATE orders SET status = 'completed' WHERE order_id = ?",
                [$orderId]
            );

            // Mark table as available if dine-in (payment completed - no 'occupied' state in 2-state model)
            // Table remains 'available' after payment - staff manually marks 'occupied' when needed
            if (!empty($order['table_id'])) {
                query(
                    "UPDATE dining_tables SET status = 'available' WHERE table_id = ?",
                    [(int) $order['table_id']]
                );
            }

            // Audit log
            audit_log('order.pay', 'order', $orderId, [
                'method' => $paymentMethod,
                'amount' => $total,
                'payment_id' => $paymentId,
                'receipt_number' => $receiptNumber,
                'processed_by' => currentUserId()
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'payment_id' => $paymentId,
                    'receipt_number' => $receiptNumber,
                    'order_id' => $orderId,
                    'total' => $total,
                    'change' => $change,
                    'status' => 'completed'
                ]
            ]);
            http_response_code(201);

        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

    } catch (RuntimeException $e) {
        error_log("Payment error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Payment critical error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to process payment'
        ]);
        http_response_code(500);
    }
    exit;
}

// ---------------------------------------------------------------------------
// GET /api/receipts/{orderId} - Get receipt for order
// ---------------------------------------------------------------------------
if ($httpMethod === 'GET' && preg_match('|/receipts/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $orderId = (int) $matches[1];
        $receipt = fetchOne(
            "SELECT r.*, o.order_id, o.order_type, o.table_id, t.table_code
             FROM receipts r
             JOIN orders o ON o.order_id = r.order_id
             LEFT JOIN dining_tables t ON t.table_id = o.table_id
             WHERE r.order_id = ?
             ORDER BY r.issued_at DESC
             LIMIT 1",
            [$orderId]
        );

        if (!$receipt) {
            echo json_encode([
                'ok' => false,
                'error' => 'Receipt not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Compatibility: expose order_number derived from id
        $receipt['order_number'] = orderNumberFor($orderId, $receipt['issued_at'] ?? null);

        // Receipt items — real order_items columns
        $items = fetchAll(
            "SELECT oi.order_item_id, oi.order_id, oi.item_id, oi.item_name_snapshot,
                    oi.quantity, oi.price_snapshot, oi.subtotal
             FROM order_items oi
             WHERE oi.order_id = ?",
            [$orderId]
        );
        $receipt['items'] = $items;

        echo json_encode([
            'ok' => true,
            'data' => $receipt
        ]);

    } catch (Exception $e) {
        error_log("Receipt error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve receipt'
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
