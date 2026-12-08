<?php
/**
 * Menu API Endpoints
 * Manages menu items, categories (hierarchical), and discounts via menu_items and menu_categories tables.
 * Supports item lookup by category, search, and availability filtering.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

require __DIR__ . '/../includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

// Enable CORS
setCORS();

// GET /api/menu/categories - List menu categories (hierarchical)
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/categories')) {
    try {
        requireLogin();

        // Return hierarchical structure: main categories with their sub-categories
        // parent_id IS NULL = main category (Kitchen, Beverage, Cake & Pastry)
        // sub_category IS NOT NULL = sub-category belonging to its parent
        $categories = fetchAll(
            "SELECT category_id, category_name, description, is_active, parent_id, sub_category
                     FROM menu_categories
                     WHERE is_active = 1
                     ORDER BY COALESCE(parent_id, category_id), category_name"
        );

        // Build hierarchical response
        $mainCategories = [];
        $subCategories = [];

        foreach ($categories as $cat) {
            if ($cat['parent_id'] === null) {
                $mainCategories[] = [
                    'category_id' => (int) $cat['category_id'],
                    'category_name' => $cat['category_name'],
                    'description' => $cat['description'] ?? '',
                    'is_active' => (int) $cat['is_active'],
                    'parent_id' => null,
                    'sub_category' => null,
                    'sub_categories' => []
                ];
            } else {
                $subCategories[] = (int) $cat['parent_id'];
            }
        }

        // Attach sub-categories to their parent
        foreach ($categories as $cat) {
            if ($cat['parent_id'] !== null) {
                $parentId = (int) $cat['parent_id'];
                // Find parent in mainCategories
                foreach ($mainCategories as &$parent) {
                    if ($parent['category_id'] === $parentId) {
                        $parent['sub_categories'][] = [
                            'category_id' => (int) $cat['category_id'],
                            'category_name' => $cat['category_name'],
                            'parent_id' => (int) $cat['parent_id'],
                            'sub_category' => $cat['sub_category']
                        ];
                    }
                }
            }
        }

        echo json_encode([
            'ok' => true,
            'data' => [
                'categories' => $mainCategories,
                'sub_category_list' => $subCategories
            ]
        ]);
    } catch (Exception $e) {
        error_log("Menu categories error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve menu categories'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/menu/categories - Create menu category
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/categories')) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        // Validate required fields
        $rules = [
            'category_name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid category data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $categoryName = $validation['data']['category_name'];
        $description = $validation['data']['description'] ?? null;
        $isActive = !empty($validation['data']['is_active']) ? 1 : 1;

        // Check for duplicate category name
        $existing = fetchColumn(
            "SELECT COUNT(*) FROM menu_categories WHERE category_name = ? AND is_active = 1",
            [$categoryName]
        );

        if ($existing > 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'A category with that name already exists'
            ]);
            http_response_code(409);
            exit;
        }

        // Insert category
        $result = query(
            "INSERT INTO menu_categories (category_name, description, is_active)
             VALUES (?,?,?)",
            [$categoryName, $description, $isActive]
        );

        $categoryId = (int) db()->lastInsertId();

        // Audit log
        audit_log('menu_category.create', 'menu_category', $categoryId, [
            'category_name' => $categoryName,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'category_id' => $categoryId,
                'category_name' => $categoryName,
                'description' => $description,
                'is_active' => $isActive
            ]
        ]);
        http_response_code(201);

    } catch (ValidationException $e) {
        error_log("Menu category validation error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (RuntimeException $e) {
        error_log("Menu category error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Menu category critical error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create menu category'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/menu/items - List menu items
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/items')) {
    try {
        requireLogin();

        // Parse filters
        $filters = [];
        $search = $_GET['q'] ?? null;
        $category = $_GET['category'] ?? null;
        // active=1 (default) shows only active items; active=0 shows only inactive;
        // active=all shows both — lets the admin Menu page fill its Unavailable grid.
        $activeOnly = $_GET['active'] ?? '1';

        if ($activeOnly === 'all') {
            // no is_active filter
        } elseif ($activeOnly === '0') {
            $filters['m.is_active'] = 0;
        } else {
            $filters['m.is_active'] = 1;
        }

        if ($search) {
            $filters['m.item_name LIKE'] = "%{$search}%";
        }

        if ($category) {
            $filters['m.category_id'] = (int) $category;
        }

        // Pagination
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(1000, max(10, (int) ($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $perPage;

        // Build base query - include stock quantity from menu_items
        // Also try to join with inventory_items if the menu item has a recipe
        // For items with recipe_ingredients, use the minimum available ingredient stock
        // For items without recipe (baked goods, etc.), use the menu_item's own stock_quantity
        $baseSql = "SELECT m.*, c.category_name, m.stock_quantity AS menu_stock,
                    (SELECT MIN(ii.stock_quantity / NULLIF(ri.quantity_required, 0))
                     FROM recipe_ingredients ri
                     LEFT JOIN inventory_items ii ON ii.inventory_id = ri.inventory_item_id
                     WHERE ri.menu_item_id = m.item_id) AS recipe_servings
                   FROM menu_items m
                   JOIN menu_categories c ON c.category_id = m.category_id";

        $params = [];
        [$sql, $params] = applyFilter($baseSql, $filters, $params);

        // Count total (need to use params before ORDER BY and LIMIT)
        $countSql = "SELECT COUNT(*) FROM (" . $sql . ") AS count_query";
        $total = (int) fetchColumn($countSql, $params) ?: 0;

        // Add ORDER BY
        $sql .= " ORDER BY m.item_name";

        // Add pagination
        $sql .= " LIMIT $perPage OFFSET $offset";

        $items = fetchAll($sql, $params);

        // Transform items to include field aliases expected by frontend
        $items = array_map(function($item) {
            $item['id'] = $item['item_id']; // Alias for frontend
            $item['categoryId'] = $item['category_id']; // Alias for frontend
            $item['available'] = $item['is_active'] == 1; // Boolean alias for frontend
            // Normalize category to the three frontend section names
            $catName = $item['category_name'] ?? '';
            if (strcasecmp($catName, 'Cake & Pastries') === 0 || strcasecmp($catName, 'Cake & Pastry') === 0) {
                $item['category_name'] = 'Cake & Pastry';
            }
            // 'type' = sub-category used by the admin Menu pills (stored in description)
            $item['type'] = $item['description'] ?? '';

            // Stock handling:
            // - If item has recipe_ingredients, use the minimum available ingredient stock
            //   (available_servings = how many servings can be made from tracked stock)
            // - Otherwise, use the menu item's own stock_quantity
            // - null stock = untracked (POS treats it as always available)
            if ($item['recipe_servings'] !== null) {
                $item['available_servings'] = (int) floor((float) $item['recipe_servings']);
                $item['stock_quantity'] = $item['available_servings'];
            } else {
                // No recipe — stock comes from the item's own count, or null if untracked
                $item['available_servings'] = null;
                $item['stock_quantity'] = $item['menu_stock'] !== null && $item['menu_stock'] !== ''
                    ? (int) $item['menu_stock'] : null;
            }
            $item['min_servings'] = 0;
            return $item;
        }, $items);

        echo json_encode([
            'ok' => true,
            'data' => [
                'items' => $items,
                'pagination' => [
                    'total' => $total,
                    'page' => $page,
                    'per_page' => $perPage,
                    'total_pages' => ceil($total / $perPage),
                ]
            ]
        ]);
    } catch (Exception $e) {
        error_log("Menu items error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve menu items'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/menu/items/{id}
if ($method === 'GET' && preg_match('|/menu/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();

        $itemId = (int) $matches[1];
        $item = fetchOne(
            "SELECT m.*, c.category_name FROM menu_items m
             JOIN menu_categories c ON c.category_id = m.category_id
             WHERE m.item_id = ?",
            [$itemId]
        );

        if (!$item) {
            echo json_encode([
                'ok' => false,
                'error' => 'Menu item not found'
            ]);
            http_response_code(404);
            exit;
        }

        // Get modifiers for this menu item
        $modifiers = fetchAll(
            "SELECT mim.*, mo.modifier_name, mo.selection_type, mo.price_delta,
                    mo.required_option_count
             FROM menu_item_modifiers mim
             JOIN modifiers mo ON mo.modifier_id = mim.modifier_id
             WHERE mim.menu_item_id = ? AND mo.is_active = 1",
            [$itemId]
        );

        // Get recipe ingredients for this menu item (modifiers tables don't exist in this schema)
        $ingredients = fetchAll(
            "SELECT ri.recipe_ingredient_id, ri.inventory_item_id, ii.item_name, ri.quantity_required, ri.unit
             FROM recipe_ingredients ri
             LEFT JOIN inventory_items ii ON ii.inventory_id = ri.inventory_item_id
             WHERE ri.menu_item_id = ?",
            [$itemId]
        );

        // Add field aliases for frontend compatibility
        $item['id'] = $item['item_id']; // Alias for frontend
        $item['categoryId'] = $item['category_id']; // Alias for frontend
        $item['available'] = $item['is_active'] == 1; // Boolean alias for frontend
        $item['type'] = $item['description'] ?? ''; // Sub-category alias

        $item['ingredients'] = $ingredients;
        $item['modifiers'] = [];

        echo json_encode([
            'ok' => true,
            'data' => $item
        ]);
    } catch (Exception $e) {
        error_log("Single menu item error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve menu item'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/menu/items - Create menu item
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/items')) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        // Validate required fields
        $rules = [
            'item_name' => ['required', 'string', 'max:150'],
            'category_id' => ['required', 'positiveInteger'],
            'price' => ['required', 'positiveDecimal', 2],
            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
            'stock_quantity' => ['nullable', 'numeric'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid menu item data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $itemName = $validation['data']['item_name'];
        $categoryId = $validation['data']['category_id'];
        $price = $validation['data']['price'];
        $isActive = !empty($validation['data']['is_active']) ? 1 : 0;
        $description = $validation['data']['description'] ?? null;
        $stockQuantity = isset($validation['data']['stock_quantity']) ? (int) $validation['data']['stock_quantity'] : 50;

        // Verify category exists and is active
        $category = fetchOne(
            "SELECT * FROM menu_categories WHERE category_id = ? AND is_active = 1",
            [$categoryId]
        );

        if (!$category) {
            echo json_encode([
                'ok' => false,
                'error' => 'Category not found or not active'
            ]);
            http_response_code(404);
            exit;
        }

        // Insert menu item (menu_items has no created_by column in this schema)
        $result = query(
            "INSERT INTO menu_items (category_id, item_name, description, price, is_active, stock_quantity)
             VALUES (?,?,?,?,?,?)",
            [$categoryId, $itemName, $description, $price, $isActive, $stockQuantity]
        );

        $menuItemId = (int) db()->lastInsertId();

        // Audit log
        audit_log('menu_item.create', 'menu_item', $menuItemId, [
            'item_name' => $itemName,
            'category_id' => $categoryId,
            'price' => $price,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'menu_item_id' => $menuItemId,
                'item_name' => $itemName,
                'category_id' => $categoryId,
                'price' => $price,
                'is_active' => $isActive,
                'description' => $description
            ]
        ]);
        http_response_code(201);

    } catch (ValidationException $e) {
        error_log("Menu item validation error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (RuntimeException $e) {
        error_log("Menu item error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Menu item critical error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create menu item'
        ]);
        http_response_code(500);
    }
    exit;
}

// PUT /api/menu/items/{id} - Update menu item
if ($method === 'PUT' && preg_match('|/menu/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $itemId = (int) $matches[1];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        // Validate fields to update
        $rules = [
            'item_name' => ['nullable', 'string', 'max:150'],
            'category_id' => ['nullable', 'positiveInteger'],
            'price' => ['nullable', 'positiveDecimal', 2],
            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid menu item data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $setClauses = [];
        $params = [];
        $updatedFields = [];

        // Use array_key_exists so explicit nulls/false (e.g. is_active: false) are applied
        $data = $validation['data'];

        if (array_key_exists('item_name', $data) && $data['item_name'] !== null && $data['item_name'] !== '') {
            $setClauses[] = "item_name = ?";
            $params[] = $data['item_name'];
            $updatedFields[] = 'item_name';
        }

        if (array_key_exists('category_id', $data) && !empty($data['category_id'])) {
            // Verify category exists
            $category = fetchOne(
                "SELECT * FROM menu_categories WHERE category_id = ? AND is_active = 1",
                [$data['category_id']]
            );
            if (!$category) {
                echo json_encode([
                    'ok' => false,
                    'error' => 'Category not found or not active'
                ]);
                http_response_code(404);
                exit;
            }
            $setClauses[] = "category_id = ?";
            $params[] = (int) $data['category_id'];
            $updatedFields[] = 'category_id';
        }

        if (array_key_exists('price', $data) && $data['price'] !== null && $data['price'] !== '') {
            $setClauses[] = "price = ?";
            $params[] = $data['price'];
            $updatedFields[] = 'price';
        }

        // is_active=false must deactivate the item — empty(false) is true, so check explicitly
        if (array_key_exists('is_active', $data) && $data['is_active'] !== null) {
            $isActive = $data['is_active'] ? 1 : 0;
            $setClauses[] = "is_active = ?";
            $params[] = $isActive;
            $updatedFields[] = 'is_active';
        }

        if (array_key_exists('description', $data) && $data['description'] !== null) {
            $setClauses[] = "description = ?";
            $params[] = $data['description'];
            $updatedFields[] = 'description';
        }

        if (empty($setClauses)) {
            echo json_encode([
                'ok' => true,
                'data' => [
                    'menu_item_id' => $itemId,
                    'updated_fields' => []
                ]
            ]);
            exit;
        }

        $params[] = $itemId;

        $sql = "UPDATE menu_items SET " . implode(', ', $setClauses) . " WHERE item_id = ?";
        $stmt = query($sql, $params);

        // Audit log
        audit_log('menu_item.update', 'menu_item', $itemId, [
            'updated_fields' => $updatedFields,
            'updated_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'menu_item_id' => $itemId,
                'updated_fields' => $updatedFields
            ]
        ]);

    } catch (ValidationException $e) {
        error_log("Menu item update validation error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (RuntimeException $e) {
        error_log("Menu item update error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Menu item update critical error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to update menu item'
        ]);
        http_response_code(500);
    }
    exit;
}

// DELETE /api/menu/items/{id} - Soft delete menu item
if ($method === 'DELETE' && preg_match('|/menu/items/(\d+)$|', $_SERVER['PATH_INFO'] ?? '', $matches)) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $itemId = (int) $matches[1];

        // Hard delete the menu item. Safe with existing FKs:
        // - order_items.item_id is ON DELETE SET NULL and rows keep
        //   item_name_snapshot / price_snapshot, so sales history survives.
        // - menu_item_modifiers.menu_item_id is ON DELETE CASCADE.
        // A soft delete would NOT work here: menu_items.is_active doubles as
        // the Available/Unavailable toggle, so setting it to 0 would merely
        // move the item to the "Unavailable" grid instead of deleting it.
        $pdo = db();
        $pdo->beginTransaction();
        try {
            $result = query(
                "DELETE FROM menu_items WHERE item_id = ?",
                [$itemId]
            );

            if ((int) $result->rowCount() === 0) {
                $pdo->rollBack();
                echo json_encode([
                    'ok' => false,
                    'error' => 'Menu item not found'
                ]);
                http_response_code(404);
                exit;
            }

            // Audit log
            audit_log('menu_item.delete', 'menu_item', $itemId, [
                'hard_deleted' => true,
                'deleted_by' => currentUserId()
            ]);

            $pdo->commit();

            echo json_encode([
                'ok' => true,
                'data' => [
                    'menu_item_id' => $itemId,
                    'deleted' => true
                ]
            ]);
        } catch (Exception $inner) {
            $pdo->rollBack();
            throw $inner;
        }

    } catch (Exception $e) {
        error_log("Menu item delete error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to delete menu item'
        ]);
        http_response_code(500);
    }
    exit;
}

// GET /api/menu/discounts - List discounts
if ($method === 'GET' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/discounts')) {
    try {
        requireLogin();

        $discounts = fetchAll(
            "SELECT * FROM discounts WHERE is_active = 1
             ORDER BY discount_name"
        );

        echo json_encode([
            'ok' => true,
            'data' => [
                'discounts' => $discounts
            ]
        ]);
    } catch (Exception $e) {
        error_log("Menu discounts error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to retrieve discounts'
        ]);
        http_response_code(500);
    }
    exit;
}

// POST /api/menu/discounts - Create discount
if ($method === 'POST' && str_starts_with($_SERVER['PATH_INFO'] ?? '', '/menu/discounts')) {
    try {
        requireLogin();
        requirePermission('manage_menu');

        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $rules = [
            'discount_name' => ['required', 'string', 'max:50'],
            'discount_percentage' => ['required', 'positiveDecimal', 2],
            'is_active' => ['nullable', 'boolean'],
        ];

        $validation = validateFields($rules);

        if (!empty($validation['errors'])) {
            echo json_encode([
                'ok' => false,
                'error' => 'Invalid discount data',
                'details' => $validation['errors']
            ]);
            http_response_code(422);
            exit;
        }

        $discountName = $validation['data']['discount_name'];
        $discountValue = $validation['data']['discount_percentage'];
        $isActive = !empty($validation['data']['is_active']) ? 1 : 0;

        // Check for duplicate discount name
        $existing = fetchColumn(
            "SELECT COUNT(*) FROM discounts WHERE discount_name = ? AND is_active = 1",
            [$discountName]
        );

        if ($existing > 0) {
            echo json_encode([
                'ok' => false,
                'error' => 'A discount with that name already exists'
            ]);
            http_response_code(409);
            exit;
        }

        // Insert discount (discounts table has no discount_type/valid_from/valid_until columns)
        $result = query(
            "INSERT INTO discounts (discount_name, discount_percentage, is_active)
             VALUES (?,?,?)",
            [$discountName, $discountValue, $isActive]
        );

        $discountId = (int) db()->lastInsertId();

        // Audit log
        audit_log('discount.create', 'discount', $discountId, [
            'discount_name' => $discountName,
            'discount_percentage' => $discountValue,
            'created_by' => currentUserId()
        ]);

        echo json_encode([
            'ok' => true,
            'data' => [
                'discount_id' => $discountId,
                'discount_name' => $discountName,
                'discount_percentage' => $discountValue,
                'is_active' => $isActive
            ]
        ]);
        http_response_code(201);

    } catch (ValidationException $e) {
        error_log("Discount validation error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Validation error: ' . $e->getMessage()
        ]);
        http_response_code(422);
    } catch (RuntimeException $e) {
        error_log("Discount error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage()
        ]);
        http_response_code(422);
    } catch (Exception $e) {
        error_log("Discount critical error: " . $e->getMessage());
        echo json_encode([
            'ok' => false,
            'error' => 'Failed to create discount'
        ]);
        http_response_code(500);
    }
    exit;
}

echo json_encode([
    'ok' => false,
    'error' => 'Invalid endpoint'
]);
http_response_code(404);

