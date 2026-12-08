<?php
/**
 * Cafe Agapita Backend Configuration - Example Template
 * Copy this file to config.php and fill in your actual credentials
 *
 * IMPORTANT: Do NOT commit config.php with real credentials to version control!
 */

return [
    // Database
    'db_host' => 'localhost',
    'db_name' => 'new_cafe_agapita_db',
    'db_user' => 'root',
    'db_pass' => '',
    'db_charset' => 'utf8mb4',
    'db_timezone' => '+08:00',
    'db_collation' => 'utf8mb4_general_ci',

    // Application
    'app_name' => 'Cafe Agapita',
    'currency' => '₱',
    'timezone' => 'Asia/Manila',
    'tax_rate' => 0.00,
    'tax_inclusive' => true,
    'allow_negative_stock' => false,
    'debug' => false,

    // Settings
    'auth' => [
        'session_name' => 'cafec_agapita_session',
        'session_lifetime' => 86400, // 24 hours
        'session_path' => '/',       // Share session across subdirectories
        'session_domain' => '', // current domain
        'session_secure' => false, // true for HTTPS only
        'session_httponly' => true,
        'session_samesite' => 'Lax',
    ],
    'security' => [
        'csrf_token_name' => 'csrf_token',
        'csrf_token_header' => 'X-CSRF-Token',
        'csrf_secret' => 'CHANGE_ME_IN_PRODUCTION', // Set in production via env
        'csrf_expiration' => 3600, // 1 hour
    ],
    'validation' => [
        'email' => '/^[a-zA-Z0.9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/',
        'phone' => '/^[0-9\-\+\s]{10,15}$/',
        'alpha' => '/^[a-zA-Z\s\-]+$/',
        'alpha_num' => '/^[a-zA-Z0-9\s\-]+$/',
    ],
    'pagination' => [
        'default_page' => 1,
        'default_per_page' => 20,
        'max_per_page' => 100,
    ],
];