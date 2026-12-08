<?php
/**
 * Authentication and Authorization Helpers
 * Provides session management and user authentication utilities for secure access control.
 */

/**
 * Start secure session
 */
function startSession(): void
{
    $config = require __DIR__ . '/../config.php';
    $sessionConfig = $config['auth'];

    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => $sessionConfig['session_lifetime'],
            'path' => $sessionConfig['session_path'],
            'domain' => $sessionConfig['session_domain'],
            'secure' => $sessionConfig['session_secure'],
            'httponly' => $sessionConfig['session_httponly'],
            'samesite' => $sessionConfig['session_samesite'],
        ]);
        session_name($sessionConfig['session_name']);
        session_start();
    }
}

/**
 * Check if user is logged in
 */
function isLoggedIn(): bool
{
    return isset($_SESSION['user_id']);
}

/**
 * Get current logged in user
 */
function currentUser(): ?array
{
    if (!isLoggedIn()) {
        return null;
    }

    return $_SESSION['user'] ?? null;
}

/**
 * Get current user ID
 */
function currentUserId(): ?int
{
    if (!isLoggedIn()) {
        return null;
    }

    return (int) ($_SESSION['user_id'] ?? 0);
}

/**
 * Get current user role
 */
function currentUserRole(): ?array
{
    $user = currentUser();
    return $user ?? null;
}

/**
 * Check if user has specific role
 */
function isRole(string $roleName): bool
{
    $user = currentUser();
    if (!$user) {
        return false;
    }
    return isset($user['role_name']) && $user['role_name'] === $roleName;
}

/**
 * Check if user is admin
 */
function isAdmin(): bool
{
    return isRole('Admin');
}

/**
 * Check if user is manager
 */
function isManager(): bool
{
    return isAdmin() || isRole('Manager');
}

/**
 * Check if user is cashier
 */
function isCashier(): bool
{
    return isAdmin() || isRole('Cashier');
}

/**
 * Check if user has permission
 */
function hasPermission(string $permission): bool
{
    $user = currentUser();
    if (!$user) {
        return false;
    }

    $permissions = $user['permissions'] ?? [];
    return in_array($permission, $permissions, true);
}

/**
 * Check if user has any of the specified permissions
 */
function hasAnyPermission(array $permissions): bool
{
    return !empty(array_filter($permissions, 'hasPermission'));
}

/**
 * Require user to be logged in
 */
function requireLogin(): void
{
    if (!isLoggedIn()) {
        setSecurityHeaders();
        // Check if this is an API request (expects JSON)
        $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (strpos($accept, 'application/json') !== false || strpos($contentType, 'application/json') !== false || str_starts_with($_SERVER['REQUEST_URI'] ?? '', '/api/')) {
            http_response_code(401);
            echo json_encode([
                'ok' => false,
                'error' => 'Session expired. Please log in.'
            ]);
            exit;
        }
        header('Location: login.php');
        exit;
    }
}

/**
 * Require user to have specific permission
 */
function requirePermission(string $permission): void
{
    if (!hasPermission($permission)) {
        setSecurityHeaders();
        http_response_code(403);
        error_log("Permission denied: $permission for user " . currentUserId());
        // API requests must get JSON (the forbidden.php view does not exist)
        $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (strpos($accept, 'application/json') !== false
            || strpos($contentType, 'application/json') !== false
            || str_starts_with($_SERVER['REQUEST_URI'] ?? '', '/api/')) {
            echo json_encode([
                'ok' => false,
                'error' => "Permission denied: $permission"
            ]);
            exit;
        }
        require __DIR__ . '/../views/forbidden.php';
        exit;
    }
}

/**
 * Require user to be admin
 */
function requireAdmin(): void
{
    requireLogin();
    if (!isAdmin()) {
        setSecurityHeaders();
        http_response_code(403);
        require __DIR__ . '/../views/forbidden.php';
        exit;
    }
}

/**
 * Require user to be manager
 */
function requireManager(): void
{
    requireLogin();
    if (!isManager()) {
        setSecurityHeaders();
        http_response_code(403);
        require __DIR__ . '/../views/forbidden.php';
        exit;
    }
}

/**
 * Login user with email/username and password
 */
function loginUser(string $emailOrUsername, string $password): bool
{
    $user = fetchOne(
        "SELECT u.*, r.role_name
         FROM users u
         JOIN roles r ON r.role_id = u.role_id
         WHERE (u.email = ? OR u.username = ?)
         AND u.is_active = 1
         LIMIT 1",
        [$emailOrUsername, $emailOrUsername]
    );

    if (!$user) {
        return false;
    }

    // Verify password
    if (!password_verify($password, $user['password'])) {
        error_log("Login failed for user: " . ($user['email'] ?? 'unknown'));
        return false;
    }

    // Rehash if needed
    if (password_needs_rehash($user['password'], PASSWORD_DEFAULT)) {
        $newHash = password_hash($password, PASSWORD_DEFAULT);
        query("UPDATE users SET password = ? WHERE user_id = ?", [$newHash, $user['user_id']]);
    }

    // Clear existing session data but keep the same session ID
    // This avoids the double-cookie problem from session_regenerate_id
    $_SESSION = [];

    // Build user session array
    $sessionUser = [
        'user_id' => (int) $user['user_id'],
        'role_id' => (int) $user['role_id'],
        'role_name' => $user['role_name'],
        'first_name' => $user['first_name'],
        'last_name' => $user['last_name'],
        'full_name' => $user['first_name'] . ' ' . $user['last_name'],
        'email' => $user['email'],
        'username' => $user['username'] ?? null,
    ];

    // Get permissions (role_permissions uses role_name as FK)
    $permissions = fetchAll(
        "SELECT p.permission_name
         FROM role_permissions rp
         JOIN permissions p ON p.permission_name = rp.permission_name
         WHERE rp.role_name = ?
         ORDER BY p.permission_name",
        [$user['role_name']]
    );

    $sessionUser['permissions'] = array_column($permissions, 'permission_name');

    // Store in session
    $_SESSION['user_id'] = $sessionUser['user_id'];
    $_SESSION['user'] = $sessionUser;
    $_SESSION['permissions'] = $sessionUser['permissions'];
    $_SESSION['role_name'] = $sessionUser['role_name'];

    // Generate CSRF token for the new session
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    // Log audit
    audit_log('login', 'user', (int) $sessionUser['user_id']);

    // Ensure session is written
    session_write_close();

    return true;
}

/**
 * Logout user
 */
function logoutUser(): void
{
    $user = currentUser();
    if ($user) {
        audit_log('logout', 'user', (int) $user['user_id']);
    }

    // Clear session
    $_SESSION = [];

    // Destroy session cookie
    if (isset($_COOKIE[session_name()])) {
        setcookie(session_name(), '', time() - 86400, '/');
    }

    session_destroy();
    setSecurityHeaders();

    // For API calls, return JSON; for web requests, redirect
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (strpos($accept, 'application/json') !== false || strpos($contentType, 'application/json') !== false || str_starts_with($_SERVER['REQUEST_URI'] ?? '', '/api/')) {
        http_response_code(200);
        echo json_encode([
            'ok' => true,
            'data' => ['message' => 'Successfully logged out']
        ]);
        exit;
    }

    header('Location: login.php');
    exit;
}

/**
 * Change user password
 */
function changePassword(int $userId, string $currentPassword, string $newPassword): bool
{
    $user = fetchOne("SELECT password_hash FROM users WHERE user_id = ?", [$userId]);

    if (!$user) {
        throw new RuntimeException("User not found.");
    }

    if (!password_verify($currentPassword, $user['password_hash'])) {
        throw new RuntimeException("Current password is incorrect.");
    }

    $hash = password_hash($newPassword, PASSWORD_DEFAULT);
    query("UPDATE users SET password_hash = ? WHERE user_id = ?", [$hash, $userId]);

    audit_log('password_change', 'user', $userId);
    return true;
}

/**
 * Password reset helper (send reset link - can be extended)
 */
function initiatePasswordReset(string $email): ?array
{
    $user = fetchOne(
        "SELECT user_id, email, first_name
         FROM users
         WHERE email = ? AND is_active = 1",
        [$email]
    );

    if (!$user) {
        // Don't reveal if user exists
        return null;
    }

    // Generate reset token
    $token = randomString(32);
    $expiresAt = date('Y-m-d H:i:s', strtotime('+1 hour'));

    query(
        "INSERT INTO password_reset_tokens (user_id, token, expires_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE token = ?, expires_at = ?",
        [$user['user_id'], $token, $expiresAt, $token, $expiresAt]
    );

    return $user;
}

/**
 * Validate password reset token
 */
function validatePasswordResetToken(string $token): ?int
{
    $reset = fetchOne(
        "SELECT user_id FROM password_reset_tokens
         WHERE token = ? AND expires_at > NOW() AND used = 0
         LIMIT 1",
        [$token]
    );

    return $reset ? (int) $reset['user_id'] : null;
}

/**
 * Mark reset token as used
 */
function consumePasswordResetToken(string $token): void
{
    query(
        "UPDATE password_reset_tokens SET used = 1, consumed_at = NOW() WHERE token = ?",
        [$token]
    );
}

/**
 * Get user by ID
 */
function getUser(int $userId): ?array
{
    return fetchOne(
        "SELECT u.*, r.role_name
         FROM users u
         JOIN roles r ON r.role_id = u.role_id
         WHERE u.user_id = ?",
        [$userId]
    );
}

/**
 * Get all users
 */
function getAllUsers(?int $page = null, ?int $perPage = null): array
{
    $page = max(1, (int) ($page ?? 1));
    $perPage = min(100, max(10, (int) ($perPage ?? 10)));
    $offset = ($page - 1) * $perPage;

    $total = (int) fetchColumn("SELECT COUNT(*) FROM users", []);
    $users = fetchAll("SELECT u.*, r.role_name FROM users u JOIN roles r ON r.role_id = u.role_id ORDER BY u.first_name, u.last_name LIMIT $perPage OFFSET $offset");

    return [
        'data' => $users,
        'pagination' => [
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
            'total_pages' => (int) ceil($total / $perPage),
        ],
    ];
}

/**
 * Check if user is the same as current
 */
function isCurrentUser(int $userId): bool
{
    return currentUserId() === $userId;
}

/**
 * Audit log
 */
function audit_log(string $action, string $entityType, ?int $entityId = null, ?array $details = null): void
{
    try {
        query(
            "INSERT INTO audit_logs (
                user_id, action_type, table_name, record_id, old_values, new_values
            )
            VALUES (?, ?, ?, ?, ?, ?)",
            [
                currentUserId(),
                $action,
                $entityType,
                $entityId,
                null,
                $details ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
            ]
        );
    } catch (Exception $e) {
        // Don't let audit failure break the app
        error_log("Audit log failed: " . $e->getMessage());
    }
}