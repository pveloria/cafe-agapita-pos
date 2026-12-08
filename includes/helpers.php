<?php
/**
 * Display Helper Functions
 * Provides utility functions for configuration access and data transformation used by frontend display.
 */

/**
 * Get configuration value
 */
function cfg(string $key, $default = null)
{
    $config = require __DIR__ . '/../config.php';
    return $config[$key] ?? $default;
}

/**
 * Get current open shift ID for the logged-in user
 * Returns null if no open shift exists
 */
function currentShiftId(): ?int
{
    if (!isLoggedIn()) {
        return null;
    }
    $userId = currentUserId();
    if (!$userId) {
        return null;
    }
    $shiftId = fetchColumn(
        "SELECT shift_id FROM cashier_shifts WHERE user_id = ? AND status = 'open' ORDER BY shift_id DESC LIMIT 1",
        [$userId]
    );
    return $shiftId ? (int) $shiftId : null;
}

/**
 * Map a frontend payment method label ("Cash", "Card", "E-Wallet", "cash", ...)
 * to the payments.payment_method enum value (cash | card | e_wallet).
 * Returns null when the label is not recognized.
 */
function mapPaymentMethod(string $raw): ?string
{
    $normalized = strtolower(str_replace(['-', ' '], '_', trim($raw)));
    return in_array($normalized, ['cash', 'card', 'e_wallet'], true) ? $normalized : null;
}

/**
 * Build the public-facing order number from the real order_id.
 * (orders has no order_number column; this is derived deterministically.)
 */
function orderNumberFor(int $orderId, ?string $createdAt = null): string
{
    $date = $createdAt ? date('Ymd', strtotime($createdAt)) : date('Ymd');
    return 'ORD-' . $date . '-' . str_pad((string) $orderId, 4, '0', STR_PAD_LEFT);
}


/**
 * Determine stock status with standardized thresholds
 * Green (Good): stock > min_stock * 1.25
 * Yellow (Near Min): min_stock < stock <= min_stock * 1.25
 * Orange (At/Below): 0 < stock <= min_stock
 * Red (Out of Stock): stock <= 0
 */
function getStockStatus(float $stock, float $minStock): string
{
    if ($stock <= 0) return 'out_of_stock';
    if ($stock <= $minStock) return 'low_stock';
    if ($stock <= $minStock * 1.25) return 'near_min_stock';
    return 'good';
}

/**
 * Format currency
 */
function money(float $amount): string
{
    $config = require __DIR__ . '/../config.php';
    $formatted = number_format($amount, 2, '.', '');
    return $config['currency'] . $formatted;
}

/**
 * Create form field HTML
 */
function fld(string $name, string $label, $val = '', string $type = 'text', string $extra = ''): void
{
    echo '<label>' . e($label) . '<input type="' . e($type) . '" name="' . e($name) . '" value="' . e($val) . '" ' . $extra . '></label>';
}

/**
 * Create select dropdown HTML
 */
function sel(string $name, string $label, array $opts, $cur = '', string $extra = ''): void
{
    echo '<label>' . e($label) . '<select name="' . e($name) . '" ' . $extra . '>';
    foreach ($opts as $v => $l)
        echo '<option value="' . e($v) . '"' . ((string) $v === (string) $cur ? ' selected' : '') . '>' . e($l) . '</option>';
    echo '</select></label>';
}

/**
 * Create checkbox HTML
 */
function checkbox(string $name, string $label, bool $on): void
{
    echo '<label class="chk"><input type="checkbox" name="' . e($name) . '" value="1"' . ($on ? ' checked' : '') . '> ' . e($label) . '</label>';
}

/**
 * Create options array from rows
 */
function opts_from(array $rows, string $k, string $l, bool $blank = false): array
{
    $o = $blank ? ['' => '—'] : [];
    foreach ($rows as $r)
        $o[$r[$k]] = $r[$l];
    return $o;
}

/**
 * Fetch a single row from database
 */
function row(string $sql, array $params = []): ?array
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $result = $stmt->fetch();
        return $result ?: null;
    } catch (PDOException $e) {
        error_log("Row failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Fetch a single value from database
 */
function val(string $sql, array $params = [])
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $result = $stmt->fetchColumn();
        return $result === false ? null : $result;
    } catch (PDOException $e) {
        error_log("Val failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Fetch all rows from database
 */
function rows(string $sql, array $params = []): array
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    } catch (PDOException $e) {
        error_log("Rows failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Get CSRF field HTML
 */
function csrf_field(): string
{
    return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">';
}

/**
 * Flash message
 */
function flash(string $message, string $type = 'ok'): void
{
    $_SESSION['flash'][] = [$type, $message];
}

/**
 * Display flash messages
 */
function flashes(): void
{
    foreach (($_SESSION['flash'] ?? []) as [$t, $m]) {
        echo '<div class="flash ' . e($t) . '">' . e($m) . '</div>';
    }
    unset($_SESSION['flash']);
}

/**
 * Check if user can do something (has permission)
 */
function can(string $permission): bool
{
    $user = currentUser();
    if (!$user) {
        return false;
    }
    $permissions = $user['permissions'] ?? [];
    return in_array($permission, $permissions, true);
}

/**
 * Format quantity
 */
function formatQuantity(float $value): string
{
    $rounded = round($value, 2);
    return rtrim(rtrim(number_format($rounded, 2, '.', ''), '0'), '.');
}

/**
 * Truncate text with ellipsis
 */
function truncate(string $text, int $length = 100, string $ellipsis = '...'): string
{
    if (mb_strlen($text) <= $length) {
        return $text;
    }
    return mb_substr($text, 0, $length) . $ellipsis;
}

/**
 * Highlight search query in text
 */
function highlightSearch(string $text, string $query, string $highlightClass = 'highlight'): string
{
    if (empty($query)) {
        return e($text);
    }

    // Escape the query for regex
    $patterns = [];
    $keywords = preg_split('/\s+/', trim($query));
    foreach ($keywords as $keyword) {
        if (!empty($keyword)) {
            $patterns[] = preg_quote($keyword, '/');
        }
    }

    if (empty($patterns)) {
        return e($text);
    }

    $pattern = implode('|', $patterns);
    return preg_replace(
        "/($pattern)/i",
        '<span class="' . e($highlightClass) . '">$1</span>',
        e($text)
    );
}

/**
 * Pluralize
 */
function plural(string $word, int $count): string
{
    if ($count !== 1) {
        return $word . 's';
    }
    return $word;
}

/**
 * Format relative time
 */
function formatRelativeTime(?string $dateTime): string
{
    if ($dateTime === null || $dateTime === '0000-00-00 00:00:00') {
        return '—';
    }

    try {
        $now = new DateTime();
        $target = new DateTime($dateTime);
        $diff = $now->diff($target);
        $totalSeconds = $diff->days * 86400 + $diff->h * 3600 + $diff->i * 60 + $diff->s;

        if ($totalSeconds < 60) {
            return 'Just now';
        } elseif ($totalSeconds < 3600) {
            return $diff->i . ' min' . plural('s', $diff->i) . ' ago';
        } elseif ($totalSeconds < 86400) {
            return $diff->h . ' hr' . plural('s', $diff->h) . ' ago';
        } elseif ($diff->y > 0) {
            return $diff->y . ' yr' . plural('s', $diff->y) . ' ago';
        } else {
            return $diff->days . ' day' . plural('s', $diff->days) . ' ago';
        }
    } catch (Exception $e) {
        return formatDate($dateTime);
    }
}

/**
 * Get initials from string
 */
function getInitials(string $name): string
{
    $words = explode(' ', trim($name));
    $initials = '';

    foreach ($words as $word) {
        $initials .= strtoupper(mb_substr($word, 0, 1));
    }

    return mb_substr($initials, 0, 2);
}

/**
 * Generate badge style CSS
 */
function getBadgeStyle(string $status): array
{
    $styles = [
        'completed' => 'status-completed',
        'pending' => 'status-pending',
        'cancelled' => 'status-cancelled',
        'active' => 'status-active',
        'inactive' => 'status-inactive',
        'available' => 'status-available',
        'occupied' => 'status-occupied',
        'reserved' => 'status-reserved',
        'low_stock' => 'status-low',
        'normal' => 'status-normal',
        'success' => 'status-success',
        'warning' => 'status-warning',
        'danger' => 'status-danger',
    ];

    return [$styles[$status] ?? 'status-pending', $status];
}

/**
 * Format table capacity
 */
function formatTableCapacity(int $capacity, ?string $status = null): string
{
    $styleClass = $status ? getBadgeStyle($status)[0] : '';

    $capText = "$capacity";
    if ($status === 'occupied') {
        $capText .= " <small class='light muted'>occupied</small>";
    } elseif ($status === 'available') {
        $capText .= " <small class='light muted'>available</small>";
    } elseif ($status === 'reserved') {
        $capText .= " <small class='light muted'>reserved</small>";
    }

    return "<span class='table-capacity $styleClass'>$capText</span>";
}

/**
 * Create pagination HTML
 */
function pagination(int $currentPage, int $totalPages, int $recordsPerPage, string $baseUrl, string $queryParams = ''): string
{
    if ($totalPages <= 1) {
        return '';
    }

    $html = '<nav class="pagination" aria-label="Pagination">';
    $html .= '<ul class="pagination-list">';

    // Previous button
    if ($currentPage > 1) {
        $prevPage = $currentPage - 1;
        $html .= sprintf(
            '<li><a href="%s?page=%d%s" class="pagination-link pagination-link--prev">%s</a></li>',
            $baseUrl,
            $prevPage,
            $queryParams,
            '<span aria-hidden="true">&laquo;</span> Previous'
        );
    } else {
        $html .= '<li class="pagination-link pagination-link--disabled"><a href="#" aria-disabled="true" class="pagination-link pagination-link--disabled">Previous</a></li>';
    }

    // Page numbers
    $startPage = max(1, $currentPage - 2);
    $endPage = min($totalPages, $currentPage + 2);

    if ($startPage > 1) {
        $html .= sprintf('<li><a href="%s?page=1%s" class="pagination-link">1</a></li>', $baseUrl, $queryParams);
        if ($startPage > 2) {
            $html .= '<li><span class="pagination-ellipsis">...</span></li>';
        }
    }

    for ($i = $startPage; $i <= $endPage; $i++) {
        $isActive = $i === $currentPage;
        $html .= sprintf(
            '<li><a href="%s?page=%d%s" class="pagination-link%s">%d</a></li>',
            $baseUrl,
            $i,
            $queryParams,
            $isActive ? ' pagination-link--active' : '',
            $i
        );
    }

    if ($endPage < $totalPages) {
        if ($endPage < $totalPages - 1) {
            $html .= '<li><span class="pagination-ellipsis">...</span></li>';
        }
        $html .= sprintf('<li><a href="%s?page=%d%s" class="pagination-link">%d</a></li>', $baseUrl, $totalPages, $queryParams, $totalPages);
    }

    // Next button
    if ($currentPage < $totalPages) {
        $nextPage = $currentPage + 1;
        $html .= sprintf(
            '<li><a href="%s?page=%d%s" class="pagination-link pagination-link--next">Next <span aria-hidden="true">&raquo;</span></a></li>',
            $baseUrl,
            $nextPage,
            $queryParams
        );
    } else {
        $html .= '<li class="pagination-link pagination-link--disabled"><a href="#" aria-disabled="true" class="pagination-link pagination-link--disabled">Next</a></li>';
    }

    $html .= '</ul></nav>';

    return $html;
}

/**
 * Get page title based on route
 */
function getPageTitle(string $route): string
{
    $titles = [
        'dashboard' => 'Dashboard',
        'pos' => 'Point of Sale',
        'orders' => 'Orders',
        'order_detail' => 'Order Details',
        'menu' => 'Menu',
        'inventory' => 'Inventory',
        'inventory_count' => 'Inventory Count',
        'payments' => 'Payments',
        'discounts' => 'Discounts',
        'tables' => 'Tables',
        'cashflow' => 'Cashflow',
        'reports' => 'Reports',
        'users' => 'User Management',
        'audit' => 'Audit Logs',
        'login' => 'Login',
        'logout' => 'Logout',
    ];

    return $titles[$route] ?? 'Cafe Agapita';
}

/**
 * Get navigation items based on role permissions
 */
function getNavigation(): array
{
    $user = currentUser();
    if (!$user) {
        return [];
    }

    $roleName = $user['role_name'] ?? '';
    $isAdmin = $roleName === 'Admin';
    $isManager = $roleName === 'Admin' || $roleName === 'Manager';
    $isCashier = $roleName === 'Admin' || $roleName === 'Cashier';

    $nav = [
        ['title' => 'Dashboard', 'route' => 'dashboard', 'relative' => false],
        ['title' => 'POS', 'route' => 'pos', 'relative' => false],
        ['title' => 'Orders', 'route' => 'orders', 'relative' => false],
        ['title' => 'Menu', 'route' => 'menu', 'relative' => false, 'guard' => ['admin', 'manager']],
        ['title' => 'Inventory', 'route' => 'inventory', 'relative' => false, 'guard' => ['admin', 'manager']],
        ['title' => 'Discounts', 'route' => 'discounts', 'relative' => false, 'guard' => ['admin', 'manager']],
        ['title' => 'Tables', 'route' => 'tables', 'relative' => false, 'guard' => ['admin', 'manager']],
        ['title' => 'Cashflow', 'route' => 'cashflow', 'relative' => false, 'guard' => ['admin', 'manager']],
        ['title' => 'Reports', 'route' => 'reports', 'relative' => false],
        ['title' => 'Users', 'route' => 'users', 'relative' => false, 'guard' => ['admin']],
        ['title' => 'Audit', 'route' => 'audit', 'relative' => false, 'guard' => ['admin']],
    ];

    $filtered = [];
    foreach ($nav as $item) {
        if (!isset($item['guard']) || in_array($roleName, $item['guard'])) {
            $filtered[] = $item;
        }
    }

    return $filtered;
}