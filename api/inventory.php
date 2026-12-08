<?php
/**
 * Inventory API Endpoints
 * Tracks inventory items, stock movements, and stock levels via inventory_items table.
 * Integrates with waste and breakage recording for accurate stock reconciliation.
 */

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// Use menu_categories as the categories table (inventory_categories may not exist)
$categoryTable = 'menu_categories';
$categoryIdCol = 'category_id';
$categoryNameCol = 'category_name';

// Detect if optional hierarchical columns exist
$categoryHasParentId = false;
$categoryHasSubCategory = false;
try {
    $colStmt = db()->query("SHOW COLUMNS FROM `{$categoryTable}`");
    foreach ($colStmt->fetchAll(PDO::FETCH_COLUMN) as $colName) {
        if ($colName === 'parent_id') $categoryHasParentId = true;
        if ($colName === 'sub_category') $categoryHasSubCategory = true;
    }
} catch (Exception $e) {
    $categoryHasParentId = false;
    $categoryHasSubCategory = false;
}

// Build the category SELECT fragments
$categoryExtraSelect = '';
//if ($categoryHasParentId && $categoryHasSubCategory) {
//    $categoryExtraSelect = ", c.parent_id, c.sub_category AS category_sub_category";
//} elseif ($categoryHasParentId) {
//    $categoryExtraSelect = ", c.parent_id";
//} elseif ($categoryHasSubCategory) {
//    $categoryExtraSelect = ", c.sub_category AS category_sub_category";
//}

// GET /api/inventory/items - List inventory items
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/inventory/items')) {
    try {
        requireLogin();

        // Parse filters
        $filters = [];
        $search = $_GET['q'] ?? null;
        $category = $_GET['cat'] ?? null;
        $lowStock = $_GET['low'] ?? null;

        // Always exclude soft-deleted items (is_active = 0) from the list,
        // otherwise deleted items keep rendering after a successful DELETE.
        $filters['i.is_active'] = 1;

        if ($search) {
            $filters['i.item_name LIKE'] = "%{$search}%";
        }

        // Category filter - can be ID (int) or name (string)
        // Sub-categories like "Rice Meals", "Cakes", "Coffee Based" map to main categories
        // Kitchen (3), Beverage (2), Cake & Pastries (1)
//        if ($category) {
//        $categoryId = null;
//
//            if (is_numeric($category)) {
//                // Direct numeric ID
//                $categoryId = (int) $category;
//            } else {
//                // First, try to find exact match in category_name
//                $cat = fetchOne(
//                    "SELECT {$categoryIdCol} FROM {$categoryTable} WHERE {$categoryNameCol} = ? AND is_active = 1",
//                    [$category]
//                );
//                if ($cat) {
//                    $categoryId = (int) ($cat[$categoryIdCol] ?? 0);
//                } else {
//                    // Map sub-category names to their parent/main category
//                    // Kitchen sub-categories
//                    $kitchenSubCats = ['Burgers & Sandwiches', 'Rice Meals', 'Pasta', 'Appetizers', 'Soup & Salad', 'Kitchen'];
//                    // Beverage sub-categories
//                    $beverageSubCats = ['Coffee Based', 'Non-Coffee Based', 'Others', 'Beverage'];
//                    // Cake & Pastry sub-categories
//                    $cakeSubCats = ['Cakes', 'Pastries', 'Breads', 'Cake & Pastry'];
//
//                    if (in_array($category, $kitchenSubCats, true)) {
//                        $categoryId = 3; // Kitchen
//                    } elseif (in_array($category, $beverageSubCats, true)) {
//                        $categoryId = 2; // Beverage
//                    } elseif (in_array($category, $cakeSubCats, true)) {
//                        $categoryId = 1; // Cake & Pastries
//                    }
//                }
//
//                if ($categoryId) {
//                    $filters['i.inventory_category_id'] = $categoryId;
//                } else {
//                    // Category not found - return empty result instead of error
//                    echo json_encode([
//                        'ok' => true,
//                        'data' => [
//                            'items' => [],
//                            'categories' => [],
//                            'pagination' => [
//                                'total' => 0,
//                                'page' => 1,
//                                'per_page' => 20,
//                                'total_pages' => 0,
//                            ]
//                        ]
//                    ]);
//                    exit;
//                }
//            }
//        }
if (!empty($sqlExtraWhere)) {
         $sql .= (stripos($sql, ' WHERE ') !== false ? ' AND ' : ' WHERE ') . $sqlExtraWhere;
         $params = array_merge($params, $sqlExtraParams);
     }

        if ($lowStock === '1') {
            // Use reorder_level if available, otherwise min_stock
            $filters['i.stock_quantity <= COALESCE(i.min_stock, i.min_stock, 0) AND i.is_active = 1'] = '1';
        }

        // Pagination
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(100, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        // Build base query with JOIN to categories table
        $baseSql = "SELECT i.*, c.{$categoryNameCol} as category_name{$categoryExtraSelect}
                    FROM inventory_items i
                    LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id";

        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        // Count total
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) fetchColumn($countSql, $params) ?: 0;

        // Add ORDER BY
        $sql .= " ORDER BY i.item_name";

        // Add pagination
        $sql .= " LIMIT $perPage OFFSET $offset";

        $items = fetchAll($sql, $params);

        // Transform items to match frontend expectations
        foreach ($items as &$item) {
            // Field name mapping for frontend compatibility
            $invId = (int) ($item['inventory_id'] ?? $item['item_id'] ?? 0);
            $item['item_id'] = $invId;
            $item['inventory_id'] = $invId; // Also available as inventory_id
            $item['item_name'] = $item['item_name'] ?? '';
            $item['category_name'] = $item['category_name'] ?? 'Uncategorized';
            $item['category'] = $item['category_name']; // Alias for frontend
            $item['quantity'] = (float) ($item['stock_quantity'] ?? 0);
            $item['stock_quantity'] = $item['quantity']; // Keep both for compatibility
            $item['unit'] = $item['unit'] ?? ($item['stock_unit'] ?? 'pcs');
            $item['stock_unit'] = $item['unit']; // Keep both for compatibility
            $item['min_stock'] = (float) ($item['min_stock'] ?? 0);
            $item['reorder_level'] = (float) ($item['min_stock'] ?? 0); // Use min_stock as reorder_level
            $item['cost_per_unit'] = 0; // Not in DB
            $item['average_unit_cost'] = 0; // Not in DB

            // Hierarchical category fields for unified Menu + Inventory
            // sub_category: Kitchen | Beverage | Cakes | Pastries | Breads | Coffee Based | etc.
            // Only present in the row if the category table actually has the column.
            // line 169 $item['sub_category'] = $categoryHasSubCategory ? ($item['sub_category'] ?? null) : null;
            $item['sub_category'] = !empty($item['sub_category']) ? $item['sub_category'] : null;

            // Helper function to derive sub_category from item_name (for items where sub_category is NULL in DB)
            $deriveSubCategory = function($itemName, $mainCat) {
                $nameUpper = strtoupper($itemName ?? '');
                $kitchenSubCats = ['Rice Meals' => ['ADOB', 'BANGUS', 'CHICKEN', 'TAPA', 'PASTA', 'LASAGNA', 'SOUP', 'SALAD', 'OMELETTE'],
                                   'Burgers & Sandwiches' => ['BURGER', 'SANDWICH', 'TOASTY'],
                                   'Pasta' => ['PASTA'],
                                   'Appetizers' => ['FRINGS', 'RING', 'CHEESE', 'APPETIZER'],
                                   'Soup & Salad' => ['SOUP', 'SALAD']];
                $beverageSubCats = ['Coffee Based' => ['COFFEE', 'LATTE', 'CAPPUCCINO', 'ESPRESSO', 'MOCHA', 'MACCHIATO', 'AMERICANO', 'SPIRAL', 'MATCHA', 'ESPALA'],
                                    'Ice Blended' => ['FRAPPE', 'SHAKE', 'ICE'],
                                    'Keto & Low-Carb Drinks' => ['KETO'],
                                    'Others' => ['COKE', 'SPRITE', 'WATER', 'SODA']];
                $cakeSubCats = ['Cakes' => ['CAKE', 'CREME', 'VELVET', 'MACAPPUNO', 'UBI'],
                               'Pastries' => ['CROISSANT', 'PASTRY', 'COOKIE', 'ROLL', 'MUFF', 'TART', 'ENSAYMA', 'HAM'],
                               'Breads' => ['BREAD', 'LOAF', 'TOAST', 'MUFFIN', 'BAGUI', 'RAI', 'AGAPITA']];

                if ($mainCat === 'Kitchen') {
                    foreach ($kitchenSubCats as $subCat => $keywords) {
                        foreach ($keywords as $kw) {
                            if (strpos($nameUpper, $kw) !== false) return $subCat;
                        }
                    }
                    return 'Rice Meals'; // Default for Kitchen
                }
                if ($mainCat === 'Beverage') {
                    foreach ($beverageSubCats as $subCat => $keywords) {
                        foreach ($keywords as $kw) {
                            if (strpos($nameUpper, $kw) !== false) return $subCat;
                        }
                    }
                    return 'Others'; // Default for Beverage
                }
                if ($mainCat === 'Cake & Pastry') {
                    foreach ($cakeSubCats as $subCat => $keywords) {
                        foreach ($keywords as $kw) {
                            if (strpos($nameUpper, $kw) !== false) return $subCat;
                        }
                    }
                    return 'Pastries'; // Default for Cake & Pastry
                }
                return $mainCat;
            };

            // main_category: derive from sub_category or category_name
            if ($item['sub_category']) {
                $mainCatMap = [
                    'Kitchen' => 'Kitchen', 'Beverage' => 'Beverage', 'Cake & Pastry' => 'Cake & Pastry',
                    'Burgers & Sandwiches' => 'Kitchen', 'Rice Meals' => 'Kitchen', 'Pasta' => 'Kitchen',
                    'Appetizers' => 'Kitchen', 'Soup & Salad' => 'Kitchen',
                    'Cakes' => 'Cake & Pastry', 'Pastries' => 'Cake & Pastry', 'Breads' => 'Cake & Pastry',
                    'Coffee Based' => 'Beverage', 'Non-Coffee Based' => 'Beverage', 'Others' => 'Beverage'
                ];
                $item['main_category'] = $mainCatMap[$item['sub_category']] ?? $item['sub_category'];
            } else {
                // Fallback: derive sub_category from item_name, main_category from category_name
                $catName = $item['category_name'];
                if (in_array($catName, ['Burgers & Sandwiches', 'Rice Meals', 'Pasta', 'Appetizers', 'Soup & Salad', 'Kitchen'])) {
                    $item['main_category'] = 'Kitchen';
                    $item['sub_category'] = $deriveSubCategory($item['item_name'], 'Kitchen');
                } elseif (in_array($catName, ['Coffee Based', 'Others', 'Beverage'])) {
                    $item['main_category'] = 'Beverage';
                    $item['sub_category'] = $deriveSubCategory($item['item_name'], 'Beverage');
                } elseif (in_array($catName, ['Cakes', 'Pastries', 'Breads', 'Cake & Pastry'])) {
                    $item['main_category'] = 'Cake & Pastry';
                    $item['sub_category'] = $deriveSubCategory($item['item_name'], 'Cake & Pastry');
                } else {
                    $item['main_category'] = $catName;
                    $item['sub_category'] = $deriveSubCategory($item['item_name'], $catName);
                }
            }

            // Additional computed fields
            $item['stock_display'] = formatQuantity($item['stock_quantity'] ?? 0);
            $item['unit_display'] = $item['unit'] ?? '';
            $item['stock_status'] = getStockStatus((float) ($item['stock_quantity'] ?? 0), (float) ($item['min_stock'] ?? 0));
            $item['is_active'] = $item['is_active'] ?? 1;

            // Admin panel expected fields - calculate from stock_movements table
            $inventoryId = $item['inventory_id'] ?? $item['item_id'];

            // Get stock movements for this item to calculate opening, transferIn, etc.
            // Note: stock_movements table may not exist in all environments
            $openingStock = (float) $item['stock_quantity'];
            $transferIn = 0;
            $transferOut = 0;
            $rejects = 0;
            $usage = 0;

            try {
                $movements = fetchAll(
                    "SELECT movement_type, quantity_changed, remarks, movement_date
                     FROM stock_movements
                     WHERE inventory_id = ? AND is_reversal = 0
                     ORDER BY movement_id ASC",
                    [$inventoryId]
                );

                foreach ($movements as $move) {
                    $qty = (float) ($move['quantity_changed'] ?? 0);
                    $type = $move['movement_type'] ?? '';
                    $remarks = strtolower($move['remarks'] ?? '');

                    if (strpos($remarks, 'waste') !== false || $type === 'waste') {
                        $rejects += abs($qty);
                    } elseif ($type === 'stock_out' || $type === 'decrease' || strpos($remarks, 'sale') !== false || strpos($remarks, 'order') !== false) {
                        $usage += abs($qty);
                        $transferOut += abs($qty);
                    } elseif ($type === 'stock_in' || $type === 'increase' || strpos($remarks, 'delivery') !== false || strpos($remarks, 'transfer') !== false) {
                        $transferIn += abs($qty);
                    }
                }
            } catch (Exception $e) {
                // stock_movements table may not exist or be empty - use defaults
                error_log("Stock movements query failed (continuing with defaults): " . $e->getMessage());
            }

            // Use beginning as the starting point for the current period
            $beginning = $openingStock;

            $item['opening_stock'] = $beginning;
            $item['transferIn'] = $transferIn;
            $item['transferOut'] = $transferOut;
            $item['rejects'] = $rejects;
            $item['usage'] = $usage;
            $item['ira'] = 'Pending';
            $item['minimum'] = (float) ($item['reorder_level'] ?? 0);
            $item['ending'] = $openingStock; // Current stock
            $item['difference'] = 0;
            $item['date'] = date('Y-m-d');

            // Handle item_type field
            $item['item_type'] = $item['item_type'] ?? 'ingredient';
        }
        unset($item);

        // Available categories from DB (hierarchical: main + sub-categories)
        $categoryOrderCol = $categoryHasParentId ? 'COALESCE(parent_id, category_id)' : 'category_id';
        $categories = fetchAll(
            "SELECT {$categoryIdCol} as category_id, {$categoryNameCol} as category_name{$categoryExtraSelect}
                     FROM {$categoryTable} WHERE is_active = 1 ORDER BY {$categoryOrderCol}, category_name"
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'items' => $items,
                'categories' => $categories,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Inventory items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve inventory items'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/inventory/items/{id}
if ($method === 'GET' && preg_match('|/inventory/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $itemId = (int) $matches[1];
        // Try both column names for flexibility
        $item = fetchOne(
            "SELECT i.*, c.{$categoryNameCol} as category_name FROM inventory_items i
             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
             WHERE i.inventory_id = ? OR i.item_id = ?",
            [$itemId, $itemId]
        );

        if (!$item) {
            echo json_encode([
                'ok' => false,
                'error' => 'Inventory item not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Get recent movements - try both column names
        $movements = fetchAll(
            "SELECT sm.*, u.username FROM stock_movements sm
             LEFT JOIN users u ON u.user_id = sm.user_id
             WHERE (sm.inventory_id = ? OR sm.movement_id = ?) AND sm.is_reversal = 0
             ORDER BY sm.movement_id DESC
             LIMIT 20",
            [$itemId, $itemId]
        );
        $item['recent_movements'] = $movements;

        echo json_encode([
            'ok' => true,
            'data' => $item
        ]);
    } catch (Exception $e) {
        error_log("Single inventory item error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve inventory item'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/inventory/categories - List categories
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/inventory/categories')) {
    try {
        requireLogin();

        $categories = fetchAll(
            "SELECT {$categoryIdCol} as category_id, {$categoryNameCol} as category_name FROM {$categoryTable} WHERE is_active = 1 ORDER BY category_name"
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'categories' => $categories
            ]
        ]);
    } catch (Exception $e) {
        error_log("Inventory categories error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve inventory categories'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/inventory/stock_alerts - Get low stock alerts
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/inventory/stock_alerts')) {
    try {
        requireLogin();

        // Get all active inventory items that are below minimum stock
        $alerts = fetchAll(
            "SELECT i.*, c.{$categoryNameCol} as category_name
             FROM inventory_items i
             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
             WHERE i.is_active = 1 AND i.stock_quantity <= COALESCE(i.min_stock, i.min_stock, 0)
             ORDER BY (i.stock_quantity / NULLIF(COALESCE(i.min_stock, i.min_stock, 0), 0)) ASC,
                      i.item_name ASC"
        );

        $alertData = [];
        foreach ($alerts as $alert) {
            $stock = (float) $alert['stock_quantity'];
            $minStock = (float) $alert['min_stock'];
            $category = $alert['category_name'] ?? 'Uncategorized';

            // Stock status thresholds:
            // Green (Good): stock > min_stock * 1.25
            // Yellow (Near Min): min_stock < stock <= min_stock * 1.25
            // Orange (At/Below): 0 < stock <= min_stock
            // Red (Out of Stock): stock <= 0
            if ($stock <= 0) {
                $status = 'out_of_stock';          // Red - URGENT
                $severity = 'red';
                $action = 'Request Delivery';
            } elseif ($stock <= $minStock) {
                $status = 'low_stock';             // Orange - At/Below Min
                $severity = 'orange';
                $action = 'Request Delivery';
            } elseif ($stock <= $minStock * 1.25) {
                $status = 'near_min_stock';       // Yellow - Near Min
                $severity = 'yellow';
                $action = 'Monitor';
            } else {
                $status = 'good';                  // Green - Good stock level
                $severity = 'green';
                $action = 'None';
            }

            $alertData[] = [
                'item_name' => $alert['item_name'],
                'unit' => $alert['unit'] ?? ($alert['stock_unit'] ?? 'pcs'),
                'min_stock' => $minStock,
                'current_qty' => $stock,
                'status' => $status,
                'severity' => $severity,
                'action' => $action,
                'category' => $category,
                'inventory_id' => (int) $alert['inventory_id']
            ];
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'stock_alerts' => $alertData,
                'total_alerts' => count($alertData)
            ]
        ]);
    } catch (Exception $e) {
        error_log("Stock alerts error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve stock alerts'
        ]);
        http_response_code(500);
    }
    exit;
}

//// POST /api/inventory/items - Create new inventory item
//if ($method === 'POST' && ($_SERVER['PATH_INFO'] ?? '') === '/inventory/items') {
//    try {
//        requireLogin();
//        requirePermission('manage_inventory');
//
//        $input = json_decode(file_get_contents('php://input'), true) ?? [];
//        $errors = [];
//
//        $itemName = trim($input['item_name'] ?? '');
//        $categoryId = (int) ($input['inventory_category_id'] ?? $input['category_id'] ?? 0);
//        $unit = $input['stock_unit'] ?? $input['unit'] ?? 'pcs';
//        $openingStock = (float) ($input['opening_stock'] ?? $input['stock_quantity'] ?? 0);
//        $minStock = (float) ($input['min_stock'] ?? 0);
//        $reorderLevel = (float) ($input['reorder_level'] ?? $minStock);
//        $averageCost = (float) ($input['average_unit_cost'] ?? $input['cost_per_unit'] ?? 0);
//        $isActive = isset($input['is_active']) ? (int) $input['is_active'] : 1;
//
//        if ($itemName === '') {
//            $errors[] = 'Item name is required';
//        }
//        if ($categoryId <= 0) {
//            $errors[] = 'Valid category is required';
//        }
//
//        if (!empty($errors)) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Validation failed',
//                'details' => $errors
//            ]);
//            http_response_code(400);
//            exit;
//        }
//
//        $insertedId = query(
//            "INSERT INTO inventory_items (item_name, inventory_category_id, unit, stock_quantity, min_stock, is_active)
//             VALUES (?, ?, ?, ?, ?, ?)",
//            [$itemName, $categoryId, $unit, $openingStock, $minStock, $isActive]
//        );
//
//        $item = fetchOne(
//            "SELECT i.*, c.{$categoryNameCol} as category_name FROM inventory_items i
//             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
//             WHERE i.inventory_id = ?",
//            [$insertedId]
//        );
//
//        echo json_encode([
//            'ok' => true,
//            'data' => $item
//        ]);
//    } catch (Exception $e) {
//        error_log("Create inventory item error: " . $e->getMessage());
//        echo json_encode([
//            'ok' => false,
//            'error' => 'Failed to create inventory item'
//        ]);
//        http_response_code(500);
//    }
//    exit;
//}
//
//// PUT /api/inventory/items/{id} - Update inventory item
//if ($method === 'PUT' && preg_match('|/inventory/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
//    try {
//        requireLogin();
//        requirePermission('manage_inventory');
//
//        $itemId = (int) $matches[1];
//        $input = json_decode(file_get_contents('php://input'), true) ?? [];
//        $errors = [];
//
//        $itemName = trim($input['item_name'] ?? '');
//        $categoryId = (int) ($input['inventory_category_id'] ?? $input['category_id'] ?? 0);
//        $unit = $input['stock_unit'] ?? $input['unit'] ?? 'pcs';
//        $minStock = (float) ($input['min_stock'] ?? 0);
//        $reorderLevel = (float) ($input['reorder_level'] ?? $minStock);
//        $averageCost = (float) ($input['average_unit_cost'] ?? $input['cost_per_unit'] ?? $input['unit_cost'] ?? 0);
//        $isActive = isset($input['is_active']) ? (int) $input['is_active'] : 1;
//
//        if ($itemName === '') {
//            $errors[] = 'Item name is required';
//        }
//        if ($categoryId <= 0) {
//            $errors[] = 'Valid category is required';
//        }
//
//        if (!empty($errors)) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Validation failed',
//                'details' => $errors
//            ]);
//            http_response_code(400);
//            exit;
//        }
//
//        $updated = query(
//            "UPDATE inventory_items SET item_name = ?, inventory_category_id = ?, unit = ?,
//             min_stock = ?, is_active = ?
//             WHERE inventory_id = ?",
//            [$itemName, $categoryId, $unit, $minStock, $isActive, $itemId]
//        );
//
//        if ($updated === 0) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Inventory item not found'
//            ]);
//            http_response_code(404);
//            exit;
//        }
//
//        $item = fetchOne(
//            "SELECT i.*, c.{$categoryNameCol} as category_name FROM inventory_items i
//             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
//             WHERE i.inventory_id = ?",
//            [$itemId]
//        );
//
//        echo json_encode([
//            'ok' => true,
//            'data' => $item
//        ]);
//    } catch (Exception $e) {
//        error_log("Update inventory item error: " . $e->getMessage());
//        echo json_encode([
//            'ok' => false,
//            'error' => 'Failed to update inventory item'
//        ]);
//        http_response_code(500);
//    }
//    exit;
//}
//
//// DELETE /api/inventory/items/{id} - Delete (soft delete) inventory item
//if ($method === 'DELETE' && preg_match('|/inventory/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
//    try {
//        requireLogin();
//        requirePermission('manage_inventory');
//
//        $itemId = (int) $matches[1];
//
//        // Check if item exists and has no pending orders
//        $hasOrders = fetchColumn(
//            "SELECT COUNT(*) FROM order_items WHERE inventory_item_id = ? AND status != 'cancelled'",
//            [$itemId]
//        );
//
//        if ($hasOrders > 0) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Cannot delete item with existing orders'
//            ]);
//            http_response_code(400);
//            exit;
//        }
//
//        query("UPDATE inventory_items SET is_active = 0 WHERE inventory_id = ?", [$itemId]);
//
//        echo json_encode([
//            'ok' => true,
//            'data' => ['inventory_id' => $itemId]
//        ]);
//    } catch (Exception $e) {
//        error_log("Delete inventory item error: " . $e->getMessage());
//        echo json_encode([
//            'ok' => false,
//            'error' => 'Failed to delete inventory item'
//        ]);
//        http_response_code(500);
//    }
//    exit;
//}
//
//// ---------------------------------------------------------------------------
//// POST /api/inventory/adjust - Adjust inventory stock
//// Accepts: { inventory_item_id, quantity_change, reason, batch_id (optional), notes }
//// ---------------------------------------------------------------------------
//if ($method === 'POST' && $_SERVER['PATH_INFO'] === '/inventory/adjust') {
//    try {
//        requireLogin();
//        requirePermission('manage_inventory');
//
//        $input = json_decode(file_get_contents('php://input'), true) ?? [];
//
//        // Validate input
//        $rules = [
//            'inventory_item_id' => ['required', 'positiveInteger'],
//            'quantity_change' => ['required', 'number', 'notZero:true'],
//            'reason' => ['required', 'string', 'max:255'],
//            'notes' => ['nullable', 'string', 'max:500'],
//            'batch_id' => ['nullable', 'positiveInteger'],
//        ];
//
//        $validation = validateFields($rules);
//
//        if (!empty($validation['errors'])) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Invalid adjustment data',
//                'details' => $validation['errors']
//            ]);
//            http_response_code(422);
//            exit;
//        }
//
//        $itemId = (int) $validation['data']['inventory_item_id'];
//        $quantityChange = (float) $validation['data']['quantity_change'];
//        $reason = $validation['data']['reason'];
//        $notes = $validation['data']['notes'] ?? null;
//        $batchId = $validation['data']['batch_id'] ?? null;
//
//        // Check item exists
//        $item = fetchOne(
//            "SELECT inventory_id, item_name, stock_quantity FROM inventory_items WHERE inventory_id = ? AND is_active = 1",
//            [$itemId]
//        );
//
//        if (!$item) {
//            echo json_encode([
//                'ok' => false,
//                'error' => 'Inventory item not found'
//            ]);
//            http_response_code(404);
//            exit;
//        }
//
//        $newStock = max(0, $item['stock_quantity'] + $quantityChange);
//        $movementType = $quantityChange >= 0 ? 'stock_in' : 'stock_out';
//
//        // Update stock_quantity only (don't modify min_stock)
//        query(
//            "UPDATE inventory_items SET stock_quantity = ? WHERE inventory_id = ?",
//            [$newStock, $itemId]
//        );
//
//        // Log stock movement
//        query(
//            "INSERT INTO stock_movements (inventory_id, user_id, order_id, movement_type, quantity_changed, remarks, is_reversal)
//             VALUES (?, ?, NULL, ?, ?, ?, 0)",
//            [$itemId, currentUserId(), $movementType, $quantityChange, $reason . ($notes ? ' - ' . $notes : '')]
//        );
//
//        // Audit log
//        audit_log('inventory.adjust', 'inventory_item', $itemId, [
//            'quantity_change' => $quantityChange,
//            'new_stock' => $newStock,
//            'reason' => $reason
//        ]);
//
//        echo json_encode([
//            'ok' => true,
//            'data' => [
//                'inventory_id' => $itemId,
//                'item_name' => $item['item_name'],
//                'old_stock' => $item['stock_quantity'],
//                'quantity_change' => $quantityChange,
//                'new_stock' => $newStock,
//                'movement_type' => $movementType
//            ]
//        ]);
//
//    } catch (ValidationException $e) {
//        error_log("Inventory adjustment validation error: " . $e->getMessage());
//        echo json_encode([
//            'ok' => false,
//            'error' => 'Validation error: ' . $e->getMessage()
//        ]);
//        http_response_code(422);
//    } catch (Exception $e) {
//        error_log("Inventory adjustment error: " . $e->getMessage());
//        echo json_encode([
//            'ok' => false,
//            'error' => 'Failed to adjust inventory'
//        ]);
//        http_response_code(500);
//    }
//    exit;
//}
//
//echo json_encode([
//    'ok' => false,
//    'error' => 'Invalid endpoint'
//]);
//http_response_code(404);
//

// POST /api/inventory/items - Create new inventory item (or restore soft-deleted)
if ($method === 'POST' && ($_SERVER['PATH_INFO'] ?? '') === '/inventory/items') {
    try {
        requireLogin();
        requirePermission('manage_inventory');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $errors = [];

        $itemName = trim($input['item_name'] ?? '');
        $categoryId = (int) ($input['inventory_category_id'] ?? $input['category_id'] ?? 0);
        $subCategory = trim($input['sub_category'] ?? '');
        $unit = $input['stock_unit'] ?? $input['unit'] ?? 'pcs';
        $openingStock = (float) ($input['opening_stock'] ?? $input['stock_quantity'] ?? 0);
        $minStock = (float) ($input['min_stock'] ?? 0);
        $isActive = isset($input['is_active']) ? (int) $input['is_active'] : 1;

        if ($itemName === '') $errors[] = 'Item name is required';
        if ($categoryId <= 0) $errors[] = 'Valid category is required';

        if (!empty($errors)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Validation failed', 'details' => $errors]);
            exit;
        }

        // Check if item_name already exists (active or soft-deleted)
        $existing = fetchOne("SELECT inventory_id, is_active FROM inventory_items WHERE item_name = ?", [$itemName]);

        if ($existing) {
            if ((int) $existing['is_active'] === 1) {
                http_response_code(409);
                echo json_encode(['ok' => false, 'error' => "Item '{$itemName}' already exists"]);
                exit;
            }
            // Reactivate previously deleted item
            $insertedId = (int) $existing['inventory_id'];
            query(
                "UPDATE inventory_items SET inventory_category_id = ?, sub_category = ?, unit = ?, stock_quantity = ?, min_stock = ?, is_active = 1 WHERE inventory_id = ?",
                [$categoryId, $subCategory !== '' ? $subCategory : null, $unit, $openingStock, $minStock, $insertedId]
            );
        } else {
            query(
                "INSERT INTO inventory_items (item_name, inventory_category_id, sub_category, unit, stock_quantity, min_stock, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?)",
                [$itemName, $categoryId, $subCategory !== '' ? $subCategory : null, $unit, $openingStock, $minStock, $isActive]
            );
            $insertedId = (int) db()->lastInsertId();
        }

        $item = fetchOne(
            "SELECT i.*, c.{$categoryNameCol} as category_name FROM inventory_items i
             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
             WHERE i.inventory_id = ?",
            [$insertedId]
        );

        echo json_encode(['ok' => true, 'data' => $item]);
    } catch (Exception $e) {
        error_log("Create inventory item error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Failed to create inventory item']);
    }
    exit;
}

// PUT /api/inventory/items/{id} - Update inventory item
if ($method === 'PUT' && preg_match('|/inventory/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_inventory');

        $itemId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $errors = [];

        $itemName = trim($input['item_name'] ?? '');
        $categoryId = (int) ($input['inventory_category_id'] ?? $input['category_id'] ?? 0);
        $subCategory = trim($input['sub_category'] ?? '');
        $unit = $input['stock_unit'] ?? $input['unit'] ?? 'pcs';
        $minStock = (float) ($input['min_stock'] ?? 0);
        $hasStock = isset($input['stock_quantity']) || isset($input['opening_stock']);
        $stockQty = (float) ($input['stock_quantity'] ?? $input['opening_stock'] ?? 0);
        $isActive = isset($input['is_active']) ? (int) $input['is_active'] : 1;

        if ($itemName === '') $errors[] = 'Item name is required';
        if ($categoryId <= 0) $errors[] = 'Valid category is required';

        if (!empty($errors)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Validation failed', 'details' => $errors]);
            exit;
        }

        $exists = fetchOne("SELECT inventory_id FROM inventory_items WHERE inventory_id = ?", [$itemId]);
        if (!$exists) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Inventory item not found']);
            exit;
        }

        if ($hasStock) {
            query(
                "UPDATE inventory_items SET item_name = ?, inventory_category_id = ?, sub_category = ?, unit = ?, stock_quantity = ?, min_stock = ?, is_active = ? WHERE inventory_id = ?",
                [$itemName, $categoryId, $subCategory !== '' ? $subCategory : null, $unit, $stockQty, $minStock, $isActive, $itemId]
            );
        } else {
            query(
                "UPDATE inventory_items SET item_name = ?, inventory_category_id = ?, sub_category = ?, unit = ?, min_stock = ?, is_active = ? WHERE inventory_id = ?",
                [$itemName, $categoryId, $subCategory !== '' ? $subCategory : null, $unit, $minStock, $isActive, $itemId]
            );
        }

        $item = fetchOne(
            "SELECT i.*, c.{$categoryNameCol} as category_name FROM inventory_items i
             LEFT JOIN {$categoryTable} c ON c.{$categoryIdCol} = i.inventory_category_id
             WHERE i.inventory_id = ?",
            [$itemId]
        );

        echo json_encode(['ok' => true, 'data' => $item]);
    } catch (Exception $e) {
        error_log("Update inventory item error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Failed to update inventory item']);
    }
    exit;
}

// DELETE /api/inventory/items/{id} - Soft delete inventory item
if ($method === 'DELETE' && preg_match('|/inventory/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {   
        requireLogin();
        requirePermission('manage_inventory');

        $itemId = (int) $matches[1];
        query("UPDATE inventory_items SET is_active = 0 WHERE inventory_id = ?", [$itemId]);

        echo json_encode(['ok' => true, 'data' => ['inventory_id' => $itemId]]);
    } catch (Exception $e) {
        error_log("Delete inventory item error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Failed to delete inventory item']);
    }
    exit;
}