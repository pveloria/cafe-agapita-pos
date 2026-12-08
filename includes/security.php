<?php
/**
 * Security Utilities: CSRF Protection, Output Escaping, Headers
 * Provides cross-site request forgery protection, output sanitization, and HTTP security headers.
 */

/**
 * Get CSP nonce for inline scripts/styles
 */
function getCSPNonce(): string
{
    return bin2hex(random_bytes(16));
}

/**
 * Set security headers
 */
function setSecurityHeaders(): void
{
    header("X-Content-Type-Options: nosniff");
    header("X-Frame-Options: DENY");
    header("X-XSS-Protection: 1; mode=block");
    header("Referrer-Policy: strict-origin-when-cross-origin");
}

/**
 * Set CORS headers for API
 */
function setCORS(?string $allowedOrigin = null): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    // When credentials are included (cookies), we must echo the exact origin, not use *
    $allowCredentials = !empty($origin);
    $corsOrigin = $allowCredentials ? $origin : ($allowedOrigin ?: '*');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');
        header('Access-Control-Max-Age: 86400');
        if ($allowCredentials) {
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Credentials: true');
        } else {
            header('Access-Control-Allow-Origin: ' . $corsOrigin);
        }
        exit(0);
    }

    if ($allowCredentials) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
    } else {
        header('Access-Control-Allow-Origin: ' . $corsOrigin);
    }
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');
    header('Vary: Origin');
}

/**
 * Get CSRF token from session
 */
function getCSRFToken(): string
{
    $config = require __DIR__ . '/../config.php';
    $sessionName = $config['auth']['session_name'];
    $tokenName = $config['security']['csrf_token_name'];

    // Generate new token if not exists
    if (!isset($_SESSION[$tokenName])) {
        $_SESSION[$tokenName] = bin2hex(random_bytes(32));
    }

    return $_SESSION[$tokenName];
}

/**
 * Generate CSRF token field HTML
 */
function csrfField(string $name = 'csrf_token', int $timeout = 0): string
{
    $token = getCSRFToken();
    $config = require __DIR__ . '/../config.php';
    $headerName = $config['security']['csrf_token_header'];

    return sprintf(
        '<input type="hidden" name="%s" value="%s" data-header-name="%s">',
        htmlspecialchars($name),
        htmlspecialchars($token),
        htmlspecialchars($headerName)
    );
}

/**
 * Validate CSRF token from POST body or header
 */
function validateCSRFToken(?string $receivedToken = null): bool
{
    $config = require __DIR__ . '/../config.php';
    $sessionName = $config['security']['session_name'];
    $tokenName = $config['security']['csrf_token_name'];

    if (!isset($_SESSION[$tokenName])) {
        return false;
    }

    $expectedToken = $_SESSION[$tokenName];

    if ($receivedToken === null) {
        // Try body first, then header
        $receivedToken = $_POST[$config['security']['csrf_token_name']] ?? $_SERVER[$config['security']['csrf_token_header']] ?? '';
    }

    return hash_equals($expectedToken, $receivedToken);
}

/**
 * Check if request is POST and CSRF is valid
 */
function isPostRequest(): bool
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        return false;
    }
    return validateCSRFToken();
}

/**
 * Sanitize output for HTML
 */
function e(string $string): string
{
    return htmlspecialchars((string) $string, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Sanitize for JavaScript
 */
function jsEscape(string $string): string
{
    return json_encode((string) $string, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/**
 * Sanitize for URL/query
 */
function u(string $string): string
{
    return urlencode((string) $string);
}

/**
 * Format currency
 */
function currency(float $amount): string
{
    $config = require __DIR__ . '/../config.php';
    $formatted = number_format($amount, 2, '.', '');
    return $config['currency'] . $formatted;
}

/**
 * Format date nicely
 */
function formatDate(?string $date): string
{
    if ($date === null || $date === '') {
        return '—';
    }

    try {
        $dateTime = new DateTime($date);
        return $dateTime->format('M d, Y');
    } catch (Exception $e) {
        return '—';
    }
}

/**
 * Format datetime nicely
 */
function formatDateTime(?string $dateTime): string
{
    if ($dateTime === null || $dateTime === '') {
        return '—';
    }

    try {
        $dateTimeObj = new DateTime($dateTime);
        return $dateTimeObj->format('M d, Y h:i A');
    } catch (Exception $e) {
        return '—';
    }
}

/**
 * Sanitize input
 */
function sanitizeInput($input): string
{
    if (is_array($input)) {
        return htmlspecialchars(implode(', ', $input), ENT_QUOTES, 'UTF-8');
    }
    return htmlspecialchars((string) $input, ENT_QUOTES, 'UTF-8');
}

/**
 * Validate email
 */
function isValidEmail(string $email): bool
{
    $config = require __DIR__ . '/../config.php';
    return preg_match($config['validation']['email'], $email) === 1;
}

/**
 * Validate alphanumeric string
 */
function isValidAlphaNum(string $string): bool
{
    $config = require __DIR__ . '/../config.php';
    return preg_match($config['validation']['alpha_num'], $string) === 1;
}

/**
 * Get CSRF token from session (alias for getCSRFToken)
 */
function csrf_token(): string
{
    return getCSRFToken();
}

/**
 * Generate random string
 */
function randomString(int $length = 32): string
{
    return bin2hex(random_bytes($length / 2));
}

/**
 * Generate order number
 */
function generateOrderNumber(): string
{
    return 'ORD-' . date('Ymd') . '-' . randomString(6);
}

/**
 * Generate receipt number
 */
function generateReceiptNumber(int $orderId): string
{
    return 'RCP-' . date('Ymd') . '-' . str_pad((string) $orderId, 5, '0', STR_PAD_LEFT);
}

/**
 * Generate unique ID
 */
function generateId(): string
{
    return bin2hex(random_bytes(16));
}