<?php
/**
 * Input Validation Helper
 * Provides validation functions and exception handling for sanitizing and validating user input.
 */

class ValidationException extends RuntimeException {}

/**
 * Validate field required
 */
function validateRequired($value, string $fieldName): void
{
    if ($value === null || $value === '' || $value === false) {
        throw new ValidationException("$fieldName is required.");
    }
}

/**
 * Validate email address
 */
function validateEmail(mixed $value): string
{
    $value = trim((string) $value);
    if (!isValidEmail($value)) {
        throw new ValidationException("Invalid email address.");
    }
    return $value;
}

/**
 * Validate string length
 */
function validateLength($value, int $min, int $max, string $fieldName): string
{
    $value = trim((string) $value);
    $length = mb_strlen($value);

    if ($length < $min) {
        throw new ValidationException("$fieldName must be at least $min characters long.");
    }

    if ($length > $max) {
        throw new ValidationException("$fieldName must not exceed $max characters long.");
    }

    return $value;
}

/**
 * Validate numeric value
 */
function validateNumeric($value, string $fieldName): float
{
    if (!is_numeric($value) || (float) $value < 0) {
        throw new ValidationException("$fieldName must be a positive number.");
    }
    return (float) $value;
}

/**
 * Validate integer value
 */
function validateInteger($value, string $fieldName): int
{
    if (!ctype_digit((string) $value) && $value !== '') {
        throw new ValidationException("$fieldName must be an integer.");
    }
    return (int) $value;
}

/**
 * Validate positive integer
 */
function validatePositiveInteger($value, string $fieldName): int
{
    $value = validateInteger($value, $fieldName);

    if ($value <= 0) {
        throw new ValidationException("$fieldName must be a positive integer.");
    }

    return $value;
}

/**
 * Validate decimal value
 */
function validateDecimal($value, string $fieldName, int $decimals = 2): float
{
    $pattern = '/^\d+(\.\d{1,' . $decimals . '})?$/';
    if (!preg_match($pattern, (string) $value)) {
        throw new ValidationException("$fieldName must be a valid decimal number with up to $decimals decimal places.");
    }
    return (float) $value;
}

/**
 * Validate string in set
 */
function validateInSet($value, array $allowed, string $fieldName): string
{
    $value = trim((string) $value);
    if (!in_array($value, $allowed, true)) {
        throw new ValidationException("$fieldName must be one of: " . implode(', ', $allowed));
    }
    return $value;
}

/**
 * Validate date format
 */
function validateDate($value, string $format = 'Y-m-d'): ?string
{
    $dateObj = DateTime::createFromFormat($format, $value);
    if ($dateObj && $dateObj->format($format) === $value) {
        return $dateObj->format($format);
    }
    throw new ValidationException("Invalid date format. Expected: $format");
}

/**
 * Validate date range
 */
function validateDateRange($value, string $format = 'Y-m-d'): ?string
{
    $formatted = validateDate($value, $format);
    $dateTime = DateTime::createFromFormat($format, $formatted);

    // No additional range validation unless from/to provided
    return $formatted;
}

/**
 * Validate password strength
 */
function validatePassword(string $password): string
{
    if (mb_strlen($password) < 8) {
        throw new ValidationException("Password must be at least 8 characters long.");
    }

    // At least one uppercase, one lowercase, one number
    if (!preg_match('/[A-Z]/', $password)) {
        throw new ValidationException("Password must contain at least one uppercase letter.");
    }

    if (!preg_match('/[a-z]/', $password)) {
        throw new ValidationException("Password must contain at least one lowercase letter.");
    }

    if (!preg_match('/[0-9]/', $password)) {
        throw new ValidationException("Password must contain at least one number.");
    }

    return $password;
}

/**
 * Validate array content
 */
function validateArray($value, string $fieldName, callable $itemValidator): array
{
    if (!is_array($value)) {
        throw new ValidationException("$fieldName must be an array.");
    }

    if (empty($value)) {
        throw new ValidationException("$fieldName cannot be empty.");
    }

    $validated = [];
    foreach ($value as $index => $item) {
        try {
            $validated[] = $itemValidator($item, $index);
        } catch (ValidationException $e) {
            throw new ValidationException("Item at index $index: " . $e->getMessage());
        }
    }

    return $validated;
}

/**
 * Validate and sanitize input from POST
 */
function sanitizePost(string $key, mixed $default = '', ?callable $validator = null): mixed
{
    if (!isset($_POST[$key])) {
        return $default;
    }

    $value = $_POST[$key];

    // Convert array POST keys to dot notation for validation callbacks
    if (is_array($value) && $validator) {
        return $validator($value, null);
    }

    if ($validator) {
        return $validator($value, $key);
    }

    return $value;
}

/**
 * Batch validate multiple fields
 */
function validateFields(array $rules): array
{
    $data = [];
    $errors = [];

    // Get input data from POST or JSON body
    $inputData = $_POST;
    if (empty($inputData) && isset($_SERVER['CONTENT_TYPE']) && str_starts_with($_SERVER['CONTENT_TYPE'], 'application/json')) {
        $json = file_get_contents('php://input');
        $decoded = json_decode($json, true);
        if (is_array($decoded)) {
            $inputData = $decoded;
        }
    }

    foreach ($rules as $key => $handlers) {
        // Handlers: ['required', 'min:5', 'email']
        $value = $inputData[$key] ?? null;
        $successors = null;

        foreach ($handlers as $handler) {
            if (!is_string($handler)) {
                // Ignore malformed entries (e.g. stray integers) instead of crashing
                continue;
            }
            if (strpos($handler, ':') !== false) {
                [$name, $param] = explode(':', $handler, 2);
            } else {
                $name = $handler;
                $param = null;
            }

            // 'nullable' makes the whole field optional: when the value is absent,
            // skip the remaining validators for this key (they would otherwise
            // reject null — e.g. ['nullable','positiveInteger'] on a field not
            // sent in a partial PUT update).
            if ($name === 'nullable' && ($value === null || $value === '')) {
                break;
            }

            try {
                switch ($name) {
                    case 'required':
                        validateRequired($value, $key);
                        break;

                    case 'email':
                        $data[$key] = validateEmail($value ?? '');
                        break;

                    case 'string':
                    case 'text':
                        $data[$key] = validateLength($value ?? '', 0, 255, $key);
                        break;

                    case 'max':
                        $max = (int) $param;
                        $data[$key] = validateLength($value ?? '', 0, $max, $key);
                        break;

                    case 'min':
                        $min = (int) $param;
                        $data[$key] = validateLength($value ?? '', $min, 10000, $key);
                        break;

                    case 'integer':
                        $data[$key] = validateInteger($value, $key);
                        break;

                    case 'positiveInteger':
                        $data[$key] = validatePositiveInteger($value, $key);
                        break;

                    case 'numeric':
                    case 'decimal':
                        $decimals = $param ? (int) $param : 2;
                        $data[$key] = validateDecimal($value, $key, $decimals);
                        break;

                    case 'in':
                        $allowed = explode(',', $param);
                        $data[$key] = validateInSet($value, $allowed, $key);
                        break;

                    case 'date':
                        $data[$key] = validateDate($value, 'Y-m-d');
                        break;

                    case 'password':
                        $data[$key] = validatePassword($value ?? '');
                        break;

                    case 'array':
                        if (!is_array($value)) {
                            throw new ValidationException("$key must be an array.");
                        }
                        $data[$key] = $value;
                        break;

                    case 'positiveDecimal':
                        // Param (if given) = max decimal places; also enforces > 0
                        $decimals = $param ? (int) $param : 2;
                        $parsed = validateDecimal($value, $key, $decimals);
                        if ($parsed <= 0) {
                            throw new ValidationException("$key must be greater than zero.");
                        }
                        $data[$key] = $parsed;
                        break;

                    case 'boolean':
                        $data[$key] = !empty($value);
                        break;

                    case 'nullable':
                        // Marker only: allows null/empty value; skip any value storage
                        break;

                    default:
                        // Custom validator
                        if (is_callable($successors)) {
                            $data[$key] = $successors($value);
                        } else {
                            $successors = function ($v) use ($name, $param) {
                                if (is_callable($name)) {
                                    return $name($v, $param);
                                }
                                throw new ValidationException("Unknown validator: $name");
                            };
                        }
                }
            } catch (ValidationException $e) {
                $errors[$key] = $e->getMessage();
            } catch (TypeError $e) {
                // e.g. validateInteger() receiving an array
                $errors[$key] = "$key has an invalid type.";
            }
        }
    }

    return [
        'data' => !empty($errors) ? null : $data,
        'errors' => $errors,
    ];
}

/**
 * Validate item quantity must be positive integer
 */
function validateItemQty($value, string $fieldName = 'quantity'): int
{
    try {
        return validatePositiveInteger($value, $fieldName);
    } catch (ValidationException $e) {
        throw new ValidationException("Quantity must be a positive whole number.");
    }
}

/**
 * Validate price must be positive decimal
 */
function validatePrice($value, string $fieldName = 'price'): float
{
    try {
        return validateDecimal($value, $fieldName, 2);
    } catch (ValidationException $e) {
        throw new ValidationException("Price must be a positive number.");
    }
}