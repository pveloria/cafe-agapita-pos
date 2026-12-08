<?php
/**
 * API Router
 * Routes all API requests to individual endpoint handlers based on PATH_INFO.
 * Dispatches to auth, menu, tables, orders, payments, cashflow, inventory, waste, delivery, users, reports modules.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

// Enable CORS for all API endpoints
setCORS();

// Parse path - use REQUEST_URI and remove the script path
$requestUri = $_SERVER['REQUEST_URI'] ?? '';
// Remove query string
$requestUri = parse_url($requestUri, PHP_URL_PATH);
// Remove /new_cafe_agapita/api/ or /cafe_agapita/api/ or /api/ prefix
$path = preg_replace('|^/new_cafe_agapita/api|', '', $requestUri);
$path = preg_replace('|^/cafe_agapita/api|', '', $path);
$path = preg_replace('|^/api|', '', $path);

$method = $_SERVER['REQUEST_METHOD'];

// Debug - log the path
error_log("API Router: path = $path, method = $method, REQUEST_URI = $requestUri");

// Route to handlers
if (preg_match('|^/auth(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/auth.php';
} elseif (preg_match('|^/orders/\d+/pay$|', $path) || preg_match('|^/receipts(/.*)?$|', $path)) {
    // Payment processing and receipts live in payments.php — these must be matched
    // BEFORE the generic /orders rule, otherwise POST /orders/{id}/pay is swallowed
    // by the order-create handler.
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/payments.php';
} elseif (preg_match('|^/orders(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/orders.php';
} elseif (preg_match('|^/inventory(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/inventory.php';
} elseif (preg_match('|^/menu(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/menu.php';
} elseif (preg_match('|^/payments(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/payments.php';
} elseif (preg_match('|^/reports(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/reports.php';
} elseif (preg_match('|^/tables(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/tables.php';
} elseif (preg_match('|^/cashflow(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/cashflow.php';
} elseif (preg_match('|^/waste(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/waste.php';
} elseif (preg_match('|^/breakage(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/waste.php';
} elseif (preg_match('|^/delivery(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/delivery.php';
} elseif (preg_match('|^/users(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/users.php';
} elseif (preg_match('#^/(roles|permissions)(/.*)?$#', $path)) {
    // Roles & permissions listing lives in users.php alongside the user CRUD
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/users.php';
} elseif (preg_match('|^/daily-inventory(/.*)?$|', $path)) {
    $_SERVER['PATH_INFO'] = $path;
    require __DIR__ . '/daily_inventory.php';
} else {
    http_response_code(404);
    echo json_encode([
        'ok' => false,
        'error' => 'API endpoint not found',
        'path' => $path
    ]);
}

