<?php
/**
 * Application Bootstrap - Load all includes
 */

set_error_handler(function($errno, $errstr, $errfile, $errline) {
    if (!(error_reporting() & $errno)) {
        return false;
    }
    throw new ErrorException($errstr, 0, $errno, $errfile, $errline);
});

set_exception_handler(function($exception) {
    http_response_code(500);
    $message = "An error occurred: " . ($exception->getMessage() ?? 'Unknown error');
    error_log("Exception: " . $exception->getMessage() . " in " . $exception->getFile() . ":" . $exception->getLine());
    echo "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Error</title></head><body><h1>Error</h1><p>{$message}</p><p><small>" . htmlspecialchars($exception->getFile() . ":" . $exception->getLine()) . "</small></p></body></html>";
    exit;
});

date_default_timezone_set('Asia/Manila');
error_reporting(E_ALL);
ini_set('display_errors', false);
ini_set('log_errors', true);

require_once __DIR__ . '/security.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/validation.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/helpers.php';

startSession();
setSecurityHeaders();

// CSRF token if not set
if (!isset($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}