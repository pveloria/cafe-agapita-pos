<?php
/**
 * Authentication API Endpoints
 * Handles user login, logout, session verification, and CSRF token generation.
 * Uses users table for authentication and session storage for session management.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
$response = ['ok' => false];

// Get CSRF token
if ($method === 'GET') {
    if (str_starts_with($_SERVER['PATH_INFO'] ?? '', '/csrf-token')) {
        echo json_encode([
            'ok' => true,
            'csrf_token' => csrf_token()
        ]);
        exit;
    }
}

// Login endpoint: POST /api/auth/login
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/auth/login')) {
    try {
        // Validate input (use 'string' for password, not 'password' validator)
        $rules = [
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid credentials',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $username = $validation['data']['username'] ?? '';
        $password = $validation['data']['password'] ?? '';

        if (loginUser($username, $password)) {
            $user = currentUser();
            // Ensure session data is written before response
            session_write_close();
            echo json_encode([
                'ok' => true,
                'data' => [
                    'user_id' => $user['user_id'],
                    'role_id' => $user['role_id'],
                    'role_name' => $user['role_name'],
                    'first_name' => $user['first_name'],
                    'last_name' => $user['last_name'],
                    'full_name' => $user['full_name'],
                    'permissions' => $user['permissions'],
                    'csrf_token' => csrf_token()
                ]
            ]);
            http_response_code(200);
        } else {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid username or password.'
            ]);
            http_response_code(401);
        }
    } catch (Exception $e) {
        error_log("Login error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Login failed. Please try again.'
        ]);
        http_response_code(500);
    }
    exit;
}

// Logout endpoint: POST /api/auth/logout
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/auth/logout')) {
    try {
        logoutUser();
        echo json_encode([
            'ok' => true,
            'data' => ['message' => 'Successfully logged out']
        ]);
        http_response_code(200);
    } catch (Exception $e) {
        error_log("Logout error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Logout failed'
        ]);
        http_response_code(500);
    }
    exit;
}

// Get current user: GET /api/auth/me
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/auth/me')) {
    requireLogin();

    $user = currentUser();
    if ($user) {
        echo json_encode([
            'ok' => true,
            'data' => [
                'user_id' => $user['user_id'],
                'role_id' => $user['role_id'],
                'role_name' => $user['role_name'],
                'first_name' => $user['first_name'],
                'last_name' => $user['last_name'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'username' => $user['username'],
                'permissions' => $user['permissions']
            ]
        ]);
    } else {
        echo json_encode([
            'ok' => false,
            'error' => 'User not logged in'
        ]);
        http_response_code(401);
    }
    exit;
}

// Check CSRF token: GET /api/auth/csrf
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/auth/csrf')) {
    echo json_encode([
        'ok' => true,
        'csrf_token' => getCSRFToken()
    ]);
    exit;
}

// Authentication error: GET /api/auth/error
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/auth/error')) {
    echo json_encode([
        'ok' => false,
        'error' => 'Session expired. Please log in.'
    ]);
    http_response_code(401);
    exit;
}

echo json_encode([
    'ok' => false,
    'error' => 'Invalid endpoint'
]);
http_response_code(404);

