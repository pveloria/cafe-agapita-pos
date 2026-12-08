<?php
/**
 * Database Connection and Query Helpers
 * Provides PDO database connection and query execution utilities for the application.
 */

/**
 * Get PDO database connection
 */
function db(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $config = require __DIR__ . '/../config.php';
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=%s',
            $config['db_host'],
            $config['db_name'],
            $config['db_charset']
        );

        try {
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_PERSISTENT => false,
            ];

            $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], $options);
            $pdo->exec("SET time_zone = '" . $config['db_timezone'] . "'");
        } catch (PDOException $e) {
            error_log("Database connection failed: " . $e->getMessage());
            throw new RuntimeException("Database connection failed. Please check your database settings.");
        }
    }

    return $pdo;
}

/**
 * Execute a prepared statement and return results
 */
function query(string $sql, array $params = []): PDOStatement
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    } catch (PDOException $e) {
        error_log("Query failed: " . $e->getMessage() . " | SQL: " . $sql);
        throw $e;
    }
}

/**
 * Fetch a single row
 */
function fetchOne(string $sql, array $params = []): ?array
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $result = $stmt->fetch();
        return $result ?: null;
    } catch (PDOException $e) {
        error_log("FetchOne failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Fetch all rows
 */
function fetchAll(string $sql, array $params = []): array
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    } catch (PDOException $e) {
        error_log("FetchAll failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Fetch a single column value
 */
function fetchColumn(string $sql, array $params = []): ?string
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $result = $stmt->fetchColumn();
        return $result !== false ? (string) $result : null;
    } catch (PDOException $e) {
        error_log("FetchColumn failed: " . $e->getMessage());
        throw $e;
    }
}

/**
 * Get last insert ID
 */
function lastInsertId(): string
{
    return db()->lastInsertId();
}

/**
 * Start a database transaction
 */
function beginTransaction(): bool
{
    return db()->beginTransaction();
}

/**
 * Commit a database transaction
 */
function commit(): bool
{
    return db()->commit();
}

/**
 * Rollback a database transaction
 */
function rollback(): bool
{
    return db()->rollBack();
}

/**
 * Execute a callback within a transaction
 */
function transaction(callable $callback)
{
    if (!beginTransaction()) {
        throw new RuntimeException("Failed to start transaction");
    }

    try {
        $result = $callback();
        commit();
        return $result;
    } catch (Exception $e) {
        rollback();
        throw $e;
    }
}

/**
 * Build a SQL WHERE clause from conditions
 */
function buildWhere(array $conditions, string $prefix = 'WHERE'): string
{
    if (empty($conditions)) {
        return '';
    }

    $where = [];
    foreach ($conditions as $column => $value) {
        if ($value === null) {
            $where[] = "$column IS NULL";
        } elseif (is_array($value)) {
            // IN clause
            $placeholders = str_repeat('?,', count($value) - 1) . '?';
            $where[] = "$column IN ($placeholders)";
        } elseif ($value instanceof \DateTime) {
            $where[] = "$column = ?";
        } else {
            $where[] = "$column = ?";
        }
    }

    return ' ' . $prefix . ' ' . implode(' AND ', $where);
}

/**
 * Apply filtering to a query
 */
function applyFilter(string $baseSql, array $filters, array $params = []): array
{
    if (empty($filters)) {
        return [$baseSql, $params];
    }

    $where = [];
    foreach ($filters as $column => $value) {
        if ($value === null) {
            $where[] = "$column IS NULL";
        } elseif (is_array($value)) {
            // IN clause
            $placeholders = str_repeat('?,', count($value) - 1) . '?';
            $where[] = "$column IN ($placeholders)";
            foreach ($value as $v) {
                $params[] = $v;
            }
        } elseif ($value instanceof \DateTime) {
            $where[] = "$column = ?";
            $params[] = $value->format('Y-m-d H:i:s');
        } else {
            // Check if column contains an operator like LIKE
            if (strpos($column, ' ') !== false) {
                $where[] = "$column ?";
            } else {
                $where[] = "$column = ?";
            }
            $params[] = $value;
        }
    }

    return [$baseSql . ' WHERE ' . implode(' AND ', $where), $params];
}