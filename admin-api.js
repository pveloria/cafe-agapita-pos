/**
 * Admin API - Integration Layer
 * Manages all API communications for the admin dashboard
 * Updates UI state based on real-time data from MySQL database
 */
// State management
let adminState = {
    kitchenItems: [],
    beverageItems: [],
    cakeItems: [],
    wasteRecords: [],
    breakageRecords: [],
    deliveryRecords: [],
    menuItems: [],
    stockAlerts: [],
    completedOrders: [],
    cashierDuties: [],
    dailyInventory: [],
    settings: {},
    currentUser: null
};

// Category ID mapping (will be loaded dynamically)
let categoryIdToName = {};
let categorNameToId = {};

async function loadCategoryMappings() {
    try {
        const result = await api.getInventoryCategories();
        if (result.ok && result.data?.categories) {
            categoryIdToName = {};
            categorNameToId = {};
            result.data.categories.forEach(cat => {
                const catId = cat.category_id || cat.inventory_category_id;
                if (catId !== undefined) {
                    categoryIdToName[catId] = cat.category_name || 'Uncategorized';
                    categorNameToId[cat.category_name || 'Uncategorized'] = catId;
                }
            });
        }
    } catch (error) {
        console.error('Failed to load category mappings:', error);
    }
}

// Initialize admin panel with API data
async function initAdminAPI() {
    try {
        // Load current user
        const userResult = await api.getCurrentUser();
        if (userResult.ok && userResult.data) {
            adminState.currentUser = userResult.data;
            updateUserDisplay(userResult.data);
        }

        // Load category mappings first for dynamic category lookups
        await loadCategoryMappings();

        // Load all initial data in parallel
        await Promise.all([
            loadKitchenInventory(),
            loadBeverageInventory(),
            loadCakeInventory(),
            loadWasteRecords(),
            loadBreakageRecords(),
            loadMenuItems(),
            loadStockAlerts(),
            loadCompletedOrders(),
            loadCashierDuties(),
            loadDailyInventory(),
            loadDashboardData()
        ]);

        // Use admin.js loadDeliveryRecords to keep both in sync
        if (window.loadDeliveryRecords) await window.loadDeliveryRecords();

        // Auto-create delivery records for Out-of-Stock items
        await autoCreateOutOfStockDeliveryRecords();

        // Reload delivery records after auto-creation
        if (window.loadDeliveryRecords) await window.loadDeliveryRecords();

        // Initialize UI after data loaded
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof renderBeverageInventory === 'function') renderBeverageInventory();
        if (typeof renderCakeInventory === 'function') renderCakeInventory();
        if (typeof renderWasteTable === 'function') renderWasteTable();
        if (typeof renderBreakageTable === 'function') renderBreakageTable();
        if (typeof renderDeliveryTable === 'function') renderDeliveryTable();
        if (typeof renderMenuCards === 'function') renderMenuCards();
        if (typeof renderTable === 'function') renderTable();
        if (typeof renderCashierTable === 'function') renderCashierTable();
        if (typeof renderDashboard === 'function') renderDashboard();

        // Trigger stock alerts sync after initial inventory load
        if (window.StockAlerts && typeof window.StockAlerts.refresh === 'function') {
            window.StockAlerts.refresh();
        }

    } catch (error) {
        console.error('Failed to initialize admin API:', error);
        showToast('Failed to load data from server. Please refresh the page.');
    }
}

function updateUserDisplay(user) {
    // Top navbar profile avatar: populated from the authenticated session user
    // (GET /auth/me via window.api) — no hardcoded names, no localStorage mocks.
    const nameEl = document.getElementById('topbarProfileName');
    const roleEl = document.getElementById('topbarProfileRole');
    const photoEl = document.getElementById('topbarProfileImage');
    const iconEl = document.getElementById('topbarProfileIcon');

    const fullName = String(user.full_name || '').trim() || user.username || 'User';
    const roleName = String(user.role_name || '').trim() || '';

    if (nameEl) nameEl.textContent = fullName;
    if (roleEl) roleEl.textContent = roleName;

    // Show session profile photo only if one was uploaded via Settings; otherwise
    // fall back to the user's first initial inside the avatar circle.
    let savedPhoto = '';
    try { savedPhoto = localStorage.getItem('agapitaSettingsPhoto') || ''; } catch (e) {}

    if (photoEl && iconEl) {
        if (savedPhoto) {
            photoEl.src = savedPhoto;
            photoEl.style.display = 'block';
            iconEl.style.display = 'none';
        } else {
            photoEl.removeAttribute('src');
            photoEl.style.display = 'none';
            iconEl.style.display = '';
            // Show the user's first initial inside the circle (replaces the icon glyph)
            const first = String(fullName).trim().charAt(0).toUpperCase();
            iconEl.textContent = first || '';
            iconEl.classList.remove('bx-user');
        }
    }

    // Also sync Settings page display if present
    const settingsName = document.querySelector('.settings-profile-info strong');
    const settingsRole = document.querySelector('.settings-profile-info small');
    if (settingsName && settingsName.textContent.includes('Makoy')) {
        settingsName.textContent = fullName;
    }
    if (settingsRole && settingsRole.textContent.includes('Administrator')) {
        settingsRole.textContent = roleName || 'User';
    }
}

// TOP NAVBAR PROFILE PHOTO
// Mirrors the photo saved in Settings > Change Photo (called from admin.js)
window.updateTopbarAvatar = function (photo) {
    const img = document.getElementById('topbarProfileImage');
    const icon = document.getElementById('topbarProfileIcon');

    if (!img || !icon) return;

    if (photo) {
        img.src = photo;
        img.style.display = 'block';
        icon.style.display = 'none';
    } else {
        img.removeAttribute('src');
        img.style.display = 'none';
        icon.style.display = '';
        // Restore the session user's initial if known
        const u = adminState.currentUser;
        const name = u ? (String(u.full_name || '').trim() || u.username || '') : '';
        const first = name.charAt(0).toUpperCase();
        if (first) {
            icon.textContent = first;
            icon.classList.remove('bx-user');
        }
    }
};

// ==========================================
// INVENTORY API (Kitchen, Beverage, Cake)
// ==========================================

// Category mapping functions
function getKitchCategoryId() {
    // Use dynamic mapping or fallback to 'Kitchen' category
    return categorNameToId['Kitchen'] || categorNameToId['Rice Meals'] || categorNameToId['Burgers & Sandwiches'] || categorNameToId['Pasta'] || categorNameToId['Appetizers'] || categorNameToId['Soup & Salad'] || 3;
}

function getBeverageCategoryId() {
    return categorNameToId['Beverage'] || categorNameToId['Coffee Based'] || categorNameToId['Non-Coffee Based'] || categorNameToId['Others'] || 2;
}

function getCakeCategoryId() {
    return categorNameToId['Cake & Pastry'] || categorNameToId['Cakes'] || categorNameToId['Pastries'] || categorNameToId['Breads'] || 1;
}

// Load ALL inventory items - frontend will filter by category
function resolveMainCategory(item) {
    const raw = (item.main_category || item.category_name || '').trim();
    const sub = (item.sub_category || '').trim();
    const check = (raw + ' ' + sub).toLowerCase();

    if (raw === 'Kitchen' || /kitchen|rice|burger|sandwich|pasta|appetizer|soup|salad/.test(check)) {
        return 'Kitchen';
    }
    if (raw === 'Beverage' || /beverage|coffee|drink|frappe|shake|soda|tea|water/.test(check)) {
        return 'Beverage';
    }
    if (raw === 'Cake & Pastry' || /cake|pastry|pastries|bread|croissant|cookie|muffin|tart/.test(check)) {
        return 'Cake & Pastry';
    }
    return raw || 'Kitchen';
}

function getSubCategoryForItem(itemName, mainCategory) {
    if (!itemName) return mainCategory;

    const nameUpper = itemName.toUpperCase();
    const kitchenSubCats = {
        'Rice Meals': ['ADOB', 'BANGUS', 'CHICKEN', 'TAPA', 'OMELETTE'],
        'Burgers & Sandwiches': ['BURGER', 'SANDWICH', 'TOASTY'],
        'Pasta': ['PASTA', 'LASAGNA'],
        'Appetizers': ['FRINGS', 'RING', 'CHEESE', 'APPETIZER'],
        'Soup & Salad': ['SOUP', 'SALAD']
    };
    const beverageSubCats = {
        'Coffee Based': ['COFFEE', 'LATTE', 'CAPPUCCINO', 'ESPRESSO', 'MOCHA', 'MACCHIATO', 'AMERICANO', 'SPIRAL', 'MATCHA', 'ESPALA'],
        'Ice Blended': ['FRAPPE', 'SHAKE', 'ICE'],
        'Keto & Low-Carb Drinks': ['KETO'],
        'Others': ['COKE', 'SPRITE', 'WATER', 'SODA']
    };
    const cakeSubCats = {
        'Cakes': ['CAKE', 'CREME', 'VELVET', 'MACAPPUNO', 'UBI'],
        'Pastries': ['CROISSANT', 'PASTRY', 'COOKIE', 'ROLL', 'MUFF', 'TART'],
        'Breads': ['BREAD', 'LOAF', 'TOAST', 'MUFFIN', 'BAGUI', 'RAI']
    };

    if (mainCategory === 'Kitchen') {
        for (const [subCat, keywords] of Object.entries(kitchenSubCats)) {
            if (keywords.some(k => nameUpper.includes(k))) return subCat;
        }
        return 'Rice Meals';
    }
    if (mainCategory === 'Beverage') {
        for (const [subCat, keywords] of Object.entries(beverageSubCats)) {
            if (keywords.some(k => nameUpper.includes(k))) return subCat;
        }
        return 'Others';
    }
    if (mainCategory === 'Cake & Pastry') {
        for (const [subCat, keywords] of Object.entries(cakeSubCats)) {
            if (keywords.some(k => nameUpper.includes(k))) return subCat;
        }
        return 'Pastries';
    }
    return mainCategory;
}

function mapInventoryRow(item, fallbackMainCat) {
    const mainCat = resolveMainCategory(item) || fallbackMainCat;
    const savedSub = (item.sub_category || '').trim();
    return {
        id: item.inventory_id || item.item_id,
        item_id: item.item_id,
        name: item.item_name,
        itemCategory: mainCat,
        category: item.category_name || mainCat,
        umo: item.unit || item.stock_unit || 'pcs',
        beginning: parseFloat(item.stock_quantity || item.quantity || 0),
        transferIn: parseFloat(item.transferIn || 0),
        transferOut: parseFloat(item.transferOut || 0),
        rejects: parseFloat(item.rejects || 0),
        usage: parseFloat(item.usage || 0),
        minimum: parseFloat(item.min_stock || item.reorder_level || 0),
        ending: parseFloat(item.stock_quantity || item.quantity || 0),
        difference: 0,
        // ira removed
        date: item.date || new Date().toISOString().split('T')[0],
        subCategory: savedSub || getSubCategoryForItem(item.item_name, mainCat)
    };
}

async function reloadAllInventories() {
    const result = await api.getInventoryItems({ per_page: 500 });
    if (result.ok && result.data?.items) {
        const all = result.data.items;
        adminState.kitchenItems = all
            .filter(item => resolveMainCategory(item) === 'Kitchen')
            .map(item => mapInventoryRow(item, 'Kitchen'));
        adminState.beverageItems = all
            .filter(item => resolveMainCategory(item) === 'Beverage')
            .map(item => mapInventoryRow(item, 'Beverage'));
        adminState.cakeItems = all
            .filter(item => resolveMainCategory(item) === 'Cake & Pastry')
            .map(item => mapInventoryRow(item, 'Cake & Pastry'));
    }
    // Trigger stock alerts sync now that inventory is updated
    if (window.StockAlerts && typeof window.StockAlerts.refresh === 'function') {
        window.StockAlerts.refresh();
    }
}

async function loadKitchenInventory() {
    try {
        await reloadAllInventories();
    } catch (error) {
        console.error('Failed to load kitchen inventory:', error);
    }
}

async function loadBeverageInventory() {
    try {
        await reloadAllInventories();
    } catch (error) {
        console.error('Failed to load beverage inventory:', error);
    }
}

async function loadCakeInventory() {
    try {
        await reloadAllInventories();
    } catch (error) {
        console.error('Failed to load cake inventory:', error);
    }
}

// ==========================================
// INVENTORY CRUD API
// ==========================================
async function createInventoryItem(itemData) {
    try {
        const result = await api.createInventoryItem({
            item_name: itemData.name,
            inventory_category_id: itemData.categoryId || 1,
            sub_category: itemData.subCategory || itemData.sub_category || '',
            unit: itemData.umo || 'pcs',
            stock_quantity: itemData.beginning || 0,
            min_stock: itemData.minimum || 0,
            is_active: 1
        });
        if (result.ok) {
            const newItem = result.data;
            const inventoryId = newItem.inventory_id || newItem.item_id;
            const stock = Number(newItem.stock_quantity || 0);

            // Rule 3: Auto-remove stale pending rows on manual restock
            if (stock > 0) {
                await removeStalePendingDeliveries(inventoryId);
            }

            await reloadAllInventories();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to create inventory item:', error);
        return false;
    }
}

async function updateInventoryItem(id, itemData) {
    try {
        const result = await api.updateInventoryItem(id, {
            item_name: itemData.name,
            inventory_category_id: itemData.categoryId || 1,
            sub_category: itemData.subCategory || itemData.sub_category || '',
            unit: itemData.umo || 'pcs',
            stock_quantity: itemData.beginning ?? itemData.ending ?? 0,
            min_stock: itemData.minimum || 0,
            is_active: 1
        });
        if (result.ok) {
            const updatedItem = result.data;
            const inventoryId = updatedItem.inventory_id || updatedItem.item_id;
            const stock = Number(updatedItem.stock_quantity || 0);

            // Rule 3: Auto-remove stale pending rows on manual restock
            if (stock > 0) {
                await removeStalePendingDeliveries(inventoryId);
            }

            await reloadAllInventories();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to update inventory item:', error);
        return false;
    }
}

// Helper for Rule 3: Remove stale pending deliveries
async function removeStalePendingDeliveries(inventoryId) {
    try {
        const deliveryResult = await api.getDeliveryRecords({ inventory_id: inventoryId, per_page: 50 });
        if (deliveryResult.ok && deliveryResult.data?.deliveries) {
            for (const d of deliveryResult.data.deliveries) {
                // stale = Not Delivered/Partial AND untouched (transfer_in=0, rejects=0)
                const isPending = d.status === 'Not Delivered' || d.status === 'Partial';
                const isUntouched = Number(d.transfer_in || 0) === 0 && Number(d.rejects || 0) === 0;

                if (isPending && isUntouched) {
                    await api.deleteDeliveryRecord(d.delivery_id);
                    console.debug(`Auto-removed stale pending delivery for inventory_id ${inventoryId}`);
                }
            }
            // Refresh Delivery Orders UI
            if (window.loadDeliveryRecords) await window.loadDeliveryRecords();
            if (typeof renderDeliveryTable === 'function') renderDeliveryTable();
        }
    } catch (error) {
        console.error('Failed to remove stale deliveries:', error);
    }
}

async function deleteInventoryItem(id, categoryId) {
    try {
        const result = await api.deleteInventoryItem(id);
        if (result.ok) {
            await reloadAllInventories();
            // Re-render every inventory table + stock alerts so the deleted
            // row disappears immediately (soft-deleted rows are now excluded
            // server-side, but state must reach the screen without a reload).
            if (window.renderInventory) window.renderInventory();
            if (window.renderBeverageInventory) window.renderBeverageInventory();
            if (window.renderCakeInventory) window.renderCakeInventory();
            if (window.adminAPI && window.adminAPI.loadStockAlerts) {
                await window.adminAPI.loadStockAlerts();
            }
            if (typeof renderTable === 'function') renderTable();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to delete inventory item:', error);
        return false;
    }
}

        // Load all items - kitchen tab will filter client-side
//        const result = await api.getInventoryItems({ per_page: 500 });
//        if (result.ok && result.data?.items) {
//            adminState.kitchenItems = result.data.items.map(item => {
//                // Store both category_name (for display) and sub_category info
//                const mainCat = item.category_name || 'Kitchen';
//                return {
//                    id: item.inventory_id || item.item_id,
//                    item_id: item.item_id,
//                    name: item.item_name,
//                    itemCategory: mainCat, // Store original category for filtering
//                    category: mainCat === 'Kitchen' ? 'Kitchen' : mainCat,
//                    umo: item.unit || item.stock_unit || 'pcs',
//                    beginning: parseFloat(item.stock_quantity || item.quantity || 0),
//                    transferIn: 0,
//                    transferOut: 0,
//                    rejects: 0,
//                    usage: 0,
//                    minimum: parseFloat(item.min_stock || item.reorder_level || 0),
//                    ending: parseFloat(item.stock_quantity || item.quantity || 0),
//                    difference: 0,
//                    ira: 'Pending',
//                    date: new Date().toISOString().split('T')[0],
//                    subCategory: getSubCategoryForItem(item.item_name, mainCat)
//                };
//            });
//        }
//    } catch (error) {
//        console.error('Failed to load kitchen inventory:', error);
//    }
//}
//
//async function loadBeverageInventory() {
//    try {
//        // Load all items - beverage tab will filter client-side
//        const result = await api.getInventoryItems({ per_page: 500 });
//        if (result.ok && result.data?.items) {
//            adminState.beverageItems = result.data.items.map(item => {
//                const mainCat = item.category_name || 'Beverage';
//                return {
//                    id: item.inventory_id || item.item_id,
//                    item_id: item.item_id,
//                    name: item.item_name,
//                    itemCategory: mainCat,
//                    category: mainCat === 'Beverage' ? 'Beverage' : mainCat,
//                    umo: item.unit || item.stock_unit || 'pcs',
//                    beginning: parseFloat(item.stock_quantity || item.quantity || 0),
//                    transferIn: 0,
//                    transferOut: 0,
//                    rejects: 0,
//                    usage: 0,
//                    minimum: parseFloat(item.min_stock || item.reorder_level || 0),
//                    ending: parseFloat(item.stock_quantity || item.quantity || 0),
//                    difference: 0,
//                    ira: 'Pending',
//                    date: new Date().toISOString().split('T')[0],
//                    subCategory: getSubCategoryForItem(item.item_name, mainCat)
//                };
//            });
//        }
//    } catch (error) {
//        console.error('Failed to load beverage inventory:', error);
//    }
//}
//
//async function loadCakeInventory() {
//    try {
//        // Load all items - cake tab will filter client-side
//        const result = await api.getInventoryItems({ per_page: 500 });
//        if (result.ok && result.data?.items) {
//            adminState.cakeItems = result.data.items.map(item => {
//                const mainCat = item.category_name || 'Cake & Pastry';
//                return {
//                    id: item.inventory_id || item.item_id,
//                    item_id: item.item_id,
//                    name: item.item_name,
//                    itemCategory: mainCat,
//                    category: mainCat === 'Cake & Pastry' ? 'Cake & Pastry' : mainCat,
//                    umo: item.unit || item.stock_unit || 'pcs',
//                    beginning: parseFloat(item.stock_quantity || item.quantity || 0),
//                    transferIn: 0,
//                    transferOut: 0,
//                    rejects: 0,
//                    usage: 0,
//                    minimum: parseFloat(item.min_stock || item.reorder_level || 0),
//                    ending: parseFloat(item.stock_quantity || item.quantity || 0),
//                    difference: 0,
//                    ira: 'Pending',
//                    date: new Date().toISOString().split('T')[0],
//                    subCategory: getSubCategoryForItem(item.item_name, mainCat)
//                };
//            });
//        }
//    } catch (error) {
//        console.error('Failed to load cake inventory:', error);
//    }
//}
//
//// Helper function to determine sub-category based on item name patterns
//function getSubCategoryForItem(itemName, mainCategory) {
//    if (!itemName) return mainCategory;
//
//    const nameUpper = itemName.toUpperCase();
//
//    // Kitchen sub-categories
//    const kitchenSubCats = {
//        'Rice Meals': ['ADOB', 'BANGUS', 'CHICKEN', 'TAPA', 'PASTA', 'LASAGNA', 'SOUP', 'SALAD', 'OMELETTE'],
//        'Burgers & Sandwiches': ['BURGER', 'SANDWICH', 'TOASTY'],
//        'Pasta': ['PASTA'],
//        'Appetizers': ['FRINGS', 'RING', 'CHEESE', 'APPETIZER'],
//        'Soup & Salad': ['SOUP', 'SALAD']
//    };
//
//    // Beverage sub-categories
//    const beverageSubCats = {
//        'Coffee Based': ['COFFEE', 'LATTE', 'CAPPUCCINO', 'ESPRESSO', 'MOCHA', 'MACCHIATO', 'AMERICANO', 'SPIRAL', 'MATCHA', 'ESPALA'],
//        'Ice Blended': ['FRAPPE', 'SHAKE', 'ICE'],
//        'Keto & Low-Carb Drinks': ['KETO'],
//        'Others': ['COKE', 'SPRITE', 'WATER', 'SODA']
//    };
//
//    // Cake & Pastry sub-categories
//    const cakeSubCats = {
//        'Cakes': ['CAKE', 'CREME', 'VELVET', 'MACAPPUNO', 'UBI'],
//        'Pastries': ['CROISSANT', 'PASTRY', 'COOKIE', 'BREAD', 'ROLL', 'Muff', 'TART', 'PASTRY'],
//        'Breads': ['BREAD', 'LOAF', 'TOAST', 'Muffin', 'BAGUI', 'RAI']
//    };
//
//    if (mainCategory === 'Kitchen') {
//        for (const [subCat, keywords] of Object.entries(kitchenSubCats)) {
//            if (keywords.some(k => nameUpper.includes(k))) return subCat;
//        }
//        return 'Rice Meals'; // Default for Kitchen
//    }
//
//    if (mainCategory === 'Beverage') {
//        for (const [subCat, keywords] of Object.entries(beverageSubCats)) {
//            if (keywords.some(k => nameUpper.includes(k))) return subCat;
//        }
//        return 'Others'; // Default for Beverage
//    }
//
//    if (mainCategory === 'Cake & Pastry') {
//        for (const [subCat, keywords] of Object.entries(cakeSubCats)) {
//            if (keywords.some(k => nameUpper.includes(k))) return subCat;
//        }
//        return 'Pastries'; // Default for Cake & Pastry
//    }
//
//    return mainCategory;
//}
//
//// ==========================================
//// INVENTORY CRUD API
//// ==========================================
//async function createInventoryItem(itemData) {
//    try {
//        const result = await api.createInventoryItem({
//            item_name: itemData.name,
//            inventory_category_id: itemData.categoryId || 1,
//            unit: itemData.umo || 'pcs',
//            stock_quantity: itemData.beginning || 0,
//            min_stock: itemData.minimum || 0,
//            is_active: 1
//        });
//        if (result.ok) {
//            // Reload the appropriate inventory list based on category
//            if (itemData.categoryId === 1) await loadCakeInventory();
//            else if (itemData.categoryId === 2) await loadBeverageInventory();
//            else if (itemData.categoryId === 3) await loadKitchenInventory();
//            return true;
//        }
//        return false;
//    } catch (error) {
//        console.error('Failed to create inventory item:', error);
//        return false;
//    }
//}
//
//async function updateInventoryItem(id, itemData) {
//    try {
//        const result = await api.updateInventoryItem(id, {
//            item_name: itemData.name,
//            inventory_category_id: itemData.categoryId || 1,
//            unit: itemData.umo || 'pcs',
//            stock_quantity: itemData.beginning || 0,
//            min_stock: itemData.minimum || 0,
//            is_active: 1
//        });
//        if (result.ok) {
//            // Reload the appropriate inventory list based on category
//            if (itemData.categoryId === 1) await loadCakeInventory();
//            else if (itemData.categoryId === 2) await loadBeverageInventory();
//            else if (itemData.categoryId === 3) await loadKitchenInventory();
//            return true;
//        }
//        return false;
//    } catch (error) {
//        console.error('Failed to update inventory item:', error);
//        return false;
//    }
//}
//
//async function deleteInventoryItem(id, categoryId) {
//    try {
//        const result = await api.deleteInventoryItem(id);
//        if (result.ok) {
//            // Reload the appropriate inventory list based on category
//            if (categoryId === 1) await loadCakeInventory();
//            else if (categoryId === 2) await loadBeverageInventory();
//            else if (categoryId === 3) await loadKitchenInventory();
//            return true;
//        }
//        return false;
//    } catch (error) {
//        console.error('Failed to delete inventory item:', error);
//        return false;
//    }
//}

// ==========================================
// WASTE RECORDS API
// ==========================================
async function loadWasteRecords() {
    try {
        const result = await api.getWasteRecords({ per_page: 100 });
        if (result.ok && result.data?.waste) {
            adminState.wasteRecords = result.data.waste.map(record => {
                const recordedByName = record.recorded_by_first || record.recorded_by_last
                    ? trim(`${record.recorded_by_first} ${record.recorded_by_last}`)
                    : (record.recorded_by_username || 'Unknown');
                return {
                    id: record.waste_id,
                    date: record.recorded_at ? record.recorded_at.split(' ')[0] : new Date().toISOString().split('T')[0],
                    name: record.item_name,
                    inventoryId: record.inventory_id,
                    category: record.category_name || 'Uncategorized',
                    qty: parseInt(record.quantity),
                    reason: record.reason,
                    cost: parseFloat(record.unit_cost ?? 0) || 0,
                    recordedBy: recordedByName,
                    recordedByUserId: record.recorded_by
                };
            });
            localStorage.setItem('cafe_agapita_waste_records', JSON.stringify(adminState.wasteRecords));
        }
    } catch (error) {
        console.error('Failed to load waste records:', error);
        const cached = localStorage.getItem('cafe_agapita_waste_records');
        if (cached) adminState.wasteRecords = JSON.parse(cached);
    }
}

async function saveWasteRecord(recordData) {
    try {
        const result = await api.createWasteRecord({
            inventory_id: recordData.inventoryItemId,
            item_name: recordData.itemName || null,
            quantity: recordData.qty,
            reason: recordData.reason,
            unit_cost: recordData.cost ?? 0
            // recorded_by is auto-assigned from session on backend
        });
        if (result.ok) {
            // Return the created record with its ID for immediate frontend updates
            await loadWasteRecords();
            // Recording waste deducts stock on the backend - refresh inventory state too
            await reloadAllInventories();
            // Waste Log -> Daily Inventory: refresh Daily Inventory state so its
            // WASTE / ENDING INV / DIFFERENCE columns reflect the new record
            document.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
            return { ok: true, record: result.data };
        }
        return { ok: false, error: result.error };
    } catch (error) {
        console.error('Failed to save waste record:', error);
        return { ok: false, error: error.message };
    }
}

// ==========================================
// WASTE/BREAKAGE USERS API
// ==========================================
async function loadWasteUsers() {
    try {
        const result = await api.getWasteUsers();
        if (result.ok && result.data?.users) {
            return result.data.users.map(u => ({
                id: u.user_id,
                display_name: u.display_name,
                username: u.username
            }));
        }
        return [];
    } catch (error) {
        console.error('Failed to load waste users:', error);
        return [];
    }
}

async function loadBreakageUsers() {
    try {
        const result = await api.getBreakageUsers();
        if (result.ok && result.data?.users) {
            return result.data.users.map(u => ({
                id: u.user_id,
                display_name: u.display_name,
                username: u.username
            }));
        }
        return [];
    } catch (error) {
        console.error('Failed to load breakage users:', error);
        return [];
    }
}

async function loadWasteInventoryItems() {
    try {
        const result = await api.getWasteInventoryItems();
        if (result.ok && result.data?.items) {
            return result.data.items.map(item => ({
                id: item.inventory_id,
                name: item.item_name,
                unit: item.unit,
                stock: item.stock_quantity
            }));
        }
        return [];
    } catch (error) {
        console.error('Failed to load inventory items for waste:', error);
        return [];
    }
}

// ==========================================
// BREAKAGE RECORDS API
// ==========================================
async function loadBreakageRecords() {
    try {
        const result = await api.getBreakageRecords({ per_page: 100 });
        if (result.ok && result.data?.breakage) {
            adminState.breakageRecords = result.data.breakage.map(record => {
                const recordedByName = record.recorded_by_first || record.recorded_by_last
                    ? trim(`${record.recorded_by_first} ${record.recorded_by_last}`)
                    : (record.recorded_by_username || 'Unknown');
                const staffName = record.staff_first || record.staff_last
                    ? trim(`${record.staff_first} ${record.staff_last}`)
                    : (record.staff_username || 'Unknown');
                return {
                    id: record.breakage_id,
                    date: record.reported_at ? record.reported_at.split(' ')[0] : new Date().toISOString().split('T')[0],
                    name: record.item_name,
                    staffName: staffName,
                    staffId: record.staff_id,
                    assigned: 'Staff',
                    qty: parseInt(record.quantity),
                    description: record.description,
                    unitCost: record.unit_cost !== null ? parseFloat(record.unit_cost) : 0,
                    recordedBy: recordedByName,
                    recordedByUserId: record.recorded_by
                };
            });
            localStorage.setItem('cafe_agapita_breakage_records', JSON.stringify(adminState.breakageRecords));
        }
    } catch (error) {
        console.error('Failed to load breakage records:', error);
        const cached = localStorage.getItem('cafe_agapita_breakage_records');
        if (cached) adminState.breakageRecords = JSON.parse(cached);
    }
}

async function saveBreakageRecord(recordData) {
    try {
        // Free-text item: send item_name; only send inventory_id when explicitly provided
        const payload = {
            item_name: recordData.itemTyped || recordData.itemName || null,
            quantity: recordData.qty,
            description: recordData.description,
            staff_id: recordData.staffId || null,
            unit_cost: recordData.unitCost ?? 0
            // recorded_by is auto-assigned from session on backend
        };
        if (recordData.inventoryItemId) {
            payload.inventory_id = recordData.inventoryItemId;
        }
        const result = await api.createBreakageRecord(payload);
        if (result.ok) {
            // Return the created record with its ID for immediate frontend updates
            await loadBreakageRecords();
            return { ok: true, record: result.data };
        }
        return { ok: false };
    } catch (error) {
        console.error('Failed to save breakage record:', error);
        return { ok: false };
    }
}

async function updateBreakageRecord(id, recordData) {
    try {
        const payload = {
            item_name: recordData.itemTyped || recordData.itemName || null,
            quantity: recordData.qty,
            description: recordData.description,
            staff_id: recordData.staffId || null,
            unit_cost: recordData.unitCost ?? 0
            // recorded_by is not updated from client - it stays as originally recorded
        };
        if (recordData.inventoryItemId) {
            payload.inventory_id = recordData.inventoryItemId;
        }
        const result = await api.updateBreakageRecord(id, payload);
        if (result.ok) {
            await loadBreakageRecords();
            return { ok: true };
        }
        return { ok: false };
    } catch (error) {
        console.error('Failed to update breakage record:', error);
        return { ok: false };
    }
}

async function updateWasteRecord(id, recordData) {
    try {
        const result = await api.updateWasteRecord(id, {
            inventory_id: recordData.inventoryItemId,
            quantity: recordData.qty,
            reason: recordData.reason,
            unit_cost: recordData.cost ?? 0
            // recorded_by is not updated from client - it stays as originally recorded
        });
        if (result.ok) {
            await loadWasteRecords();
            // Quantity changes adjust stock on the backend - refresh inventory state too
            await reloadAllInventories();
            // Waste Log -> Daily Inventory: refresh Daily Inventory state
            document.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
            return { ok: true };
        }
        return { ok: false, error: result.error };
    } catch (error) {
        console.error('Failed to update waste record:', error);
        return { ok: false, error: error.message };
    }
}

async function deleteWasteRecord(id) {
    try {
        const result = await api.deleteWasteRecord(id);
        if (result.ok) {
            await loadWasteRecords();
            // Deletion restores stock on the backend - refresh inventory state too
            await reloadAllInventories();
            // Waste Log -> Daily Inventory: refresh Daily Inventory state so
            // the deleted waste no longer counts in the report
            document.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
            // Re-render waste table + summary from fresh state
            if (window.renderWasteTable) window.renderWasteTable();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to delete waste record:', error);
        return false;
    }
}

async function deleteBreakageRecord(id) {
    try {
        const result = await api.deleteBreakageRecord(id);
        if (result.ok) {
            await loadBreakageRecords();
            // Deletion restores stock on the backend - refresh inventory state too
            await reloadAllInventories();
            // Re-render breakage table from fresh state
            if (window.renderBreakageTable) window.renderBreakageTable();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to delete breakage record:', error);
        return false;
    }
}

// ==========================================
// DELIVERY RECORDS API
// ==========================================
async function loadDeliveryRecords() {
    try {
        const result = await api.getDeliveryRecords({ per_page: 100 });
        if (result.ok && result.data?.deliveries) {
            adminState.deliveryRecords = result.data.deliveries.map(record => {
                const transferIn = parseFloat(record.transfer_in || 0);
                const rejects = parseFloat(record.rejects || 0);
                const ending = transferIn - rejects;
                return {
                    id: record.delivery_id,
                    name: record.item_name,
                    umo: record.stock_unit || 'pcs',
                    beginning: parseFloat(record.beginning_inv || 0),
                    transferIn: transferIn,
                    transferOut: 0,
                    rejects: rejects,
                    minStock: 0,
                    ending: ending,
                    difference: 0,
                    status: record.status,
                    date: record.delivery_date
                };
            });
        }
    } catch (error) {
        console.error('Failed to load delivery records:', error);
        adminState.deliveryRecords = [];
    }
}

// Stock status thresholds matching backend (api/inventory.php stock_alerts)
function getStockStatusForDelivery(stock, minStock) {
    const s = Number(stock);
    const m = Number(minStock);
    if (s <= 0) return 'out_of_stock';           // Red - URGENT
    if (s <= m) return 'low_stock';              // Orange - At/Below Min
    if (s <= m * 1.25) return 'near_min_stock';  // Yellow - Near Min
    return 'good';                                // Green - Good stock level
}

// Auto-create delivery records for Out-of-Stock items (deduplicate by inventory_id)
async function autoCreateOutOfStockDeliveryRecords() {
    try {
        // Get stock alerts to find out-of-stock items
        const stockAlertsResult = await api.getStockAlerts();
        if (!stockAlertsResult.ok || !stockAlertsResult.data?.stock_alerts) return;

        // API returns 'out_of_stock' (snake_case), also check for current_qty <= 0 as fallback
        const outOfStockItems = stockAlertsResult.data.stock_alerts.filter(alert =>
            alert.status === 'out_of_stock' || Number(alert.current_qty) <= 0
        );
        if (outOfStockItems.length === 0) return;

        // Get current delivery records to check for duplicates
        const deliveryResult = await api.getDeliveryRecords({ per_page: 200 });
        if (!deliveryResult.ok || !deliveryResult.data?.deliveries) return;

        const existingDeliveries = deliveryResult.data.deliveries;

        for (const item of outOfStockItems) {
            const inventoryId = item.inventory_id;
            if (!inventoryId) continue;

            // Check if there's already an active Not Delivered or Partial record for this inventory_id
            const hasActiveRecord = existingDeliveries.some(delivery =>
                Number(delivery.inventory_id) === Number(inventoryId) &&
                (delivery.status === 'Not Delivered' || delivery.status === 'Partial')
            );

            if (!hasActiveRecord) {
                // Create a Not Delivered record with transfer_in = 0
                // Out-of-stock deliveries use Beginning Inventory mode
                await api.createDeliveryRecord({
                    inventory_id: inventoryId,
                    beginning_inv: 0,
                    transfer_in: 0,
                    rejects: 0,
                    status: 'Not Delivered',
                    is_beginning_inventory: 1
                });
                console.debug(`Auto-created delivery record for Out-of-Stock item: ${item.item_name} (inventory_id: ${inventoryId})`);
            }
        }

        // Reload delivery records after auto-creation
        if (window.loadDeliveryRecords) await window.loadDeliveryRecords();
        if (typeof renderDeliveryTable === 'function') renderDeliveryTable();
    } catch (error) {
        console.error('Failed to auto-create out-of-stock delivery records:', error);
    }
}

async function saveDeliveryRecord(recordData) {
    try {
        // Callers may pass camelCase (inventoryId/beginning) or snake_case - accept both
        const result = await api.createDeliveryRecord({
            inventory_id: recordData.inventory_id || recordData.inventoryId || 1,
            beginning_inv: recordData.beginning_inv ?? recordData.beginning ?? 0,
            transfer_in: recordData.transfer_in ?? recordData.transferIn ?? 0,
            rejects: recordData.rejects ?? 0,
            status: recordData.status || 'Not Delivered',
            // Beginning Inventory mode for out-of-stock deliveries
            delivery_date: recordData.delivery_date,
            is_beginning_inventory: recordData.is_beginning_inventory ? 1 : 0
        });
        if (result.ok) {
            // Use admin.js loadDeliveryRecords to keep both in sync
            if (window.loadDeliveryRecords) await window.loadDeliveryRecords();
            // Refresh inventory and stock alerts to keep synced
            await reloadAllInventories();
            return result;
        }
        return result;
    } catch (error) {
        console.error('Failed to save delivery record:', error);
        return { ok: false, error: error.message };
    }
}

async function updateDeliveryRecord(id, recordData) {
    try {
        // Callers may pass camelCase (transferIn) or snake_case (transfer_in) - accept both
        const payload = {
            status: recordData.status,
            transfer_in: recordData.transfer_in ?? recordData.transferIn,
            rejects: recordData.rejects
        };
        // beginning_inv passes through for Beginning Inventory (out-of-stock) confirmations
        if (recordData.beginning_inv !== undefined) {
            payload.beginning_inv = recordData.beginning_inv;
        }
        // Extra fields (e.g. inventory_id) are ignored by the PUT endpoint; only
        // send what it validates so unknown fields can't break the request
        const result = await api.updateDeliveryRecord(id, payload);
        if (result.ok) {
            // Use admin.js loadDeliveryRecords to keep both in sync
            if (window.loadDeliveryRecords) await window.loadDeliveryRecords();
            // Refresh inventory and stock alerts to keep synced
            await reloadAllInventories();
            return result;
        }
        return result;
    } catch (error) {
        console.error('Failed to update delivery record:', error);
        return { ok: false, error: error.message };
    }
}

async function deleteDeliveryRecord(id) {
    try {
        const result = await api.deleteDeliveryRecord(id);
        if (result.ok) {
            // Use admin.js loadDeliveryRecords to keep both in sync
            if (window.loadDeliveryRecords) await window.loadDeliveryRecords();
            // Refresh inventory and stock alerts to keep synced
            await reloadAllInventories();
            // Re-render delivery table from fresh state
            if (window.renderDeliveryTable) window.renderDeliveryTable();
            return result;
        }
        return result;
    } catch (error) {
        console.error('Failed to delete delivery record:', error);
        return { ok: false, error: error.message };
    }
}

// ==========================================
// MENU ITEMS API
// ==========================================
async function loadMenuItems() {
    try {
        // active=all loads both available and unavailable items so the
        // admin Menu page can fill its "Unavailable" grid as well.
        const result = await api.getMenuItems({ per_page: 1000, active: 'all' });
        if (result.ok && result.data?.items) {
            adminState.menuItems = result.data.items.map(item => ({
                id: item.item_id || item.menu_item_id,
                name: item.item_name,
                price: parseFloat(item.price),
                // Normalize: DB has "Cake & Pastries", frontend section is "Cake & Pastry"
                category: (item.category_name || 'Kitchen').replace(/^Cake & Pastries$/i, 'Cake & Pastry'),
                type: item.description || 'Standard',  // description holds the sub-category
                available: item.is_active === 1 || item.is_active === '1' || item.available === true,
                description: item.description || ''
            }));
        }
    } catch (error) {
        console.error('Failed to load menu items:', error);
    }
}

async function createMenuItem(itemData) {
    try {
        const result = await api.createMenuItem({
            item_name: itemData.name,
            category_id: itemData.categoryId || 1,
            price: itemData.price,
            description: itemData.description || '',
            is_active: itemData.available ? 1 : 0
        });
        if (result.ok) {
            await loadMenuItems();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to create menu item:', error);
        return false;
    }
}

async function updateMenuItem(id, itemData) {
    try {
        const result = await api.updateMenuItem(id, {
            item_name: itemData.name,
            category_id: itemData.categoryId || 1,
            price: itemData.price,
            description: itemData.description || '',
            is_active: itemData.available ? 1 : 0
        });
        if (result.ok) {
            await loadMenuItems();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to update menu item:', error);
        return false;
    }
}

async function deleteMenuItem(id) {
    try {
        const result = await api.deleteMenuItem(id);
        if (result.ok) {
            await loadMenuItems();
            // Re-render menu grids so the card disappears immediately
            if (window.renderMenuCards) window.renderMenuCards();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to delete menu item:', error);
        return false;
    }
}

// ==========================================
// STOCK ALERTS API
// ==========================================
async function loadStockAlerts() {
    try {
        const result = await api.getStockAlerts();
        if (result.ok && result.data?.stock_alerts) {
            adminState.stockAlerts = result.data.stock_alerts.map(alert => ({
                item_name: alert.item_name,
                unit: alert.unit,
                min_stock: alert.min_stock,
                current_qty: alert.current_qty,
                status: alert.status,
                action: alert.action,
                category: alert.category
            }));
        }
    } catch (error) {
        console.error('Failed to load stock alerts:', error);
    }
}

// ==========================================
// DASHBOARD API
// ==========================================
async function loadDashboardData() {
    try {
        const result = await api.getDashboardReport();
        if (result.ok && result.data) {
            adminState.dashboard = result.data;
        }
        return result;
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        return { ok: false, error: error.message };
    }
}

// ==========================================
// REPORTS API
// ==========================================
async function loadTransactionHistory(filter = {}) {
    try {
        const params = new URLSearchParams();
        if (filter.date_from) params.append('date_from', filter.date_from);
        if (filter.date_to) params.append('date_to', filter.date_to);
        if (filter.payment_method) params.append('payment_method', filter.payment_method);
        if (filter.status) params.append('status', filter.status);
        if (filter.search) params.append('search', filter.search);
        if (filter.page) params.append('page', filter.page);
        if (filter.per_page) params.append('per_page', filter.per_page);

        const result = await api.getTransactionHistory(params.toString());
        if (result.ok && result.data) {
            return result.data;
        }
        return { transactions: [], summary: {}, pagination: {} };
    } catch (error) {
        console.error('Failed to load transaction history:', error);
        return { transactions: [], summary: {}, pagination: {} };
    }
}

async function loadCashierDuty(filter = {}) {
    try {
        const params = new URLSearchParams();
        if (filter.date_from) params.append('date_from', filter.date_from);
        if (filter.date_to) params.append('date_to', filter.date_to);
        if (filter.cashier_id) params.append('cashier_id', filter.cashier_id);
        if (filter.page) params.append('page', filter.page);
        if (filter.per_page) params.append('per_page', filter.per_page);

        const result = await api.getCashierDutyReport(params.toString());
        if (result.ok && result.data) {
            return result.data;
        }
        return { shifts: [], cashiers: [], summary: {}, pagination: {} };
    } catch (error) {
        console.error('Failed to load cashier duty:', error);
        return { shifts: [], cashiers: [], summary: {}, pagination: {} };
    }
}

async function loadCompletedOrders(filter = null) {
    try {
        const today = new Date().toISOString().split('T')[0];
        let params = {
            status: 'completed',
            per_page: 100
        };
        if (filter === null || filter === 'today') {
            params.date = today;
        } else if (typeof filter === 'string') {
            params.date = filter;
        } else if (filter.from && filter.to) {
            params.date_from = filter.from;
            params.date_to = filter.to;
        } else {
            params.date = today;
        }
        const result = await api.getOrders(params);

        if (result.ok && result.data?.orders) {
            adminState.completedOrders = result.data.orders.map(order => {
                const firstPayment = order.payments?.[0];
                const receipt = order.receipt || {};
                return {
                    cashier: order.cashier_name || order.username || order.opened_by_name || 'Unknown',
                    dateTime: formatDateTime(order.closed_at || order.created_at),
                    orderType: order.order_type,
                    table: order.table_code || 'N/A',
                    customers: 1,
                    txnId: order.order_number || order.order_id,
                    receiptNumber: receipt.receipt_number || order.order_number || ('RCP-' + today + '-' + String(order.order_id).padStart(5, '0')),
                    paymentMethod: firstPayment?.payment_method === 'cash' ? 'Cash'
                        : firstPayment?.payment_method === 'card' ? 'Card'
                        : firstPayment?.payment_method === 'e_wallet' ? 'E-Wallet'
                        : (order.payment_method === 'cash' ? 'Cash' : order.payment_method || 'Cash'),
                    items: order.items?.map(item => ({
                        id: item.item_id,
                        name: item.item_name_snapshot || item.item_name,
                        price: parseFloat(item.price_snapshot || item.price || 0),
                        qty: item.quantity,
                        type: 'DINE IN',
                        note: ''
                    })) || [],
                    subtotal: parseFloat(order.subtotal ?? 0),
                    total: parseFloat(order.total_amount ?? 0),
                    amountReceived: parseFloat(receipt.amount_tendered ?? firstPayment?.amount_paid ?? 0),
                    change: parseFloat(receipt.change_amount ?? 0)
                };
            });
            localStorage.setItem('completedOrdersList', JSON.stringify(adminState.completedOrders));
        }
    } catch (error) {
        console.error('Failed to load completed orders:', error);
        const cached = localStorage.getItem('completedOrdersList');
        if (cached) adminState.completedOrders = JSON.parse(cached);
    }
}

async function loadCashierDuties() {
    try {
        const today = new Date().toISOString().split('T')[0];
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const result = await api.getCashierDuties({
            from: weekAgo,
            to: today,
            per_page: 100
        });

        if (result.ok && result.data?.cashier_duties) {
            adminState.cashierDuties = result.data.cashier_duties;
        }
    } catch (error) {
        console.error('Failed to load cashier duties:', error);
    }
}

async function loadDailyInventory() {
    try {
        const result = await api.getInventoryItems({ per_page: 100 });
        if (result.ok && result.data?.items) {
            adminState.dailyInventory = result.data.items;
        }
    } catch (error) {
        console.error('Failed to load daily inventory:', error);
    }
}

// ==========================================
// SETTINGS / USERS API
// ==========================================
async function loadSettings() {
    try {
        const [usersResult, rolesResult, permissionsResult] = await Promise.all([
            api.getUsers(),
            api.getRoles(),
            api.getPermissions()
        ]);

        if (usersResult.ok) adminState.settings.users = usersResult.data.users;
        if (rolesResult.ok) adminState.settings.roles = rolesResult.data.roles;
        if (permissionsResult.ok) adminState.settings.permissions = permissionsResult.data.permissions;
    } catch (error) {
        console.error('Failed to load settings:', error);
    }
}

async function saveUser(userData) {
    try {
        let result;
        if (userData.id) {
            result = await api.updateUser(userData.id, userData);
        } else {
            result = await api.createUser(userData);
        }
        if (result.ok) {
            await loadSettings();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to save user:', error);
        return false;
    }
}

async function deleteUser(userId) {
    try {
        const result = await api.deleteUser(userId);
        if (result.ok) {
            await loadSettings();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Failed to delete user:', error);
        return false;
    }
}

async function changePassword(userId, currentPassword, newPassword) {
    try {
        const result = await api.changePassword(userId, {
            current_password: currentPassword,
            new_password: newPassword
        });
        return result.ok;
    } catch (error) {
        console.error('Failed to change password:', error);
        return false;
    }
}

// Admin reset of another user's password (Settings > Reset User Password).
// Uses PUT /users/{id} with a password field — allowed for admins only.
async function resetUserPassword(userId, newPassword) {
    try {
        const result = await api.updateUser(userId, { password: newPassword });
        return result.ok;
    } catch (error) {
        console.error('Failed to reset user password:', error);
        return false;
    }
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================
function formatDateTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }) + ' Â· ' + date.toLocaleTimeString('en-PH', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

// Periodic sync with server
let adminSyncInterval = null;
let isAdminSyncing = false;
function startPeriodicSync() {
    if (adminSyncInterval) clearInterval(adminSyncInterval);
    adminSyncInterval = setInterval(async () => {
        if (isAdminSyncing) return;
        isAdminSyncing = true;
        try {
            await Promise.all([
                loadKitchenInventory(),
                loadBeverageInventory(),
                loadCakeInventory(),
                loadWasteRecords(),
                loadBreakageRecords(),
                loadCompletedOrders(),
                loadStockAlerts()
            ]);
            // Use admin.js loadDeliveryRecords (which updates its local deliveryRecords) instead of local one
            if (window.loadDeliveryRecords) {
                await window.loadDeliveryRecords();
            }
            // Auto-create delivery records for Out-of-Stock items on periodic sync
            await autoCreateOutOfStockDeliveryRecords();
            if (window.loadDeliveryRecords) {
                await window.loadDeliveryRecords();
            }

            // Refresh UI if functions exist
            if (typeof renderInventory === 'function') renderInventory();
            if (typeof renderBeverageInventory === 'function') renderBeverageInventory();
            if (typeof renderCakeInventory === 'function') renderCakeInventory();
            if (typeof renderWasteTable === 'function') renderWasteTable();
            if (typeof renderBreakageTable === 'function') renderBreakageTable();
            if (typeof renderDeliveryTable === 'function') renderDeliveryTable();
            if (typeof renderMenuCards === 'function') renderMenuCards();
            if (typeof renderTable === 'function') renderTable();
            if (typeof renderCashierTable === 'function') renderCashierTable();
            if (typeof renderDashboard === 'function') renderDashboard();

            // Trigger stock alerts sync after periodic inventory load
            if (window.StockAlerts && typeof window.StockAlerts.refresh === 'function') {
                window.StockAlerts.refresh();
            }
        } catch (error) {
            console.warn("Admin periodic sync failed:", error);
        } finally {
            isAdminSyncing = false;
        }
    }, 60000); // Every 60 seconds
}

function stopPeriodicSync() {
    if (adminSyncInterval) clearInterval(adminSyncInterval);
}

// Helper function
function trim(str) {
    return (str || '').trim();
}

// Export for global access
window.adminAPI = {
    initAdminAPI,
    loadCategoryMappings,
    loadKitchenInventory,
    loadBeverageInventory,
    loadCakeInventory,
    loadWasteRecords,
    loadBreakageRecords,
    loadDeliveryRecords,
    loadMenuItems,
    loadStockAlerts,
    loadCompletedOrders,
    loadCashierDuties,
    loadDailyInventory,
    loadSettings,
    loadDashboardData,
    loadTransactionHistory,
    loadCashierDuty,
    saveWasteRecord,
    saveBreakageRecord,
    updateBreakageRecord,
    updateWasteRecord,
    deleteWasteRecord,
    deleteBreakageRecord,
    saveDeliveryRecord,
    updateDeliveryRecord,
    deleteDeliveryRecord,
    saveUser,
    deleteUser,
    changePassword,
    resetUserPassword,
    startPeriodicSync,
    stopPeriodicSync,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    loadWasteUsers,
    loadBreakageUsers,
    loadWasteInventoryItems,
    autoCreateOutOfStockDeliveryRecords,
    getState: () => adminState,
    setState: (key, value) => { adminState[key] = value; }
};

// Backward compatibility - create global references that mirror adminAPI state
window.adminState = adminState;
window.kitchenItems = adminState.kitchenItems;
window.beverageItems = adminState.beverageItems;
window.cakeItems = adminState.cakeItems;
window.wasteRecords = adminState.wasteRecords;
window.breakageRecords = adminState.breakageRecords;
window.deliveryRecords = adminState.deliveryRecords;
window.MASTER_MENU_ITEMS = adminState.menuItems;
window.completedOrdersList = adminState.completedOrders;
window.stockAlerts = adminState.stockAlerts;

// Proxy objects to keep globals in sync
Object.defineProperty(window, 'kitchenItems', {
    get: () => adminState.kitchenItems,
    set: (val) => { adminState.kitchenItems = val; localStorage.setItem('kitchenInventory', JSON.stringify(val)); }
});
Object.defineProperty(window, 'beverageItems', {
    get: () => adminState.beverageItems,
    set: (val) => { adminState.beverageItems = val; localStorage.setItem('beverageInventory', JSON.stringify(val)); }
});
Object.defineProperty(window, 'cakeItems', {
    get: () => adminState.cakeItems,
    set: (val) => { adminState.cakeItems = val; localStorage.setItem('cakePastryInventory', JSON.stringify(val)); }
});
Object.defineProperty(window, 'wasteRecords', {
    get: () => adminState.wasteRecords,
    set: (val) => { adminState.wasteRecords = val; localStorage.setItem('cafe_agapita_waste_records', JSON.stringify(val)); }
});
Object.defineProperty(window, 'breakageRecords', {
    get: () => adminState.breakageRecords,
    set: (val) => { adminState.breakageRecords = val; localStorage.setItem('cafe_agapita_breakage_records', JSON.stringify(val)); }
});
Object.defineProperty(window, 'deliveryRecords', {
    get: () => adminState.deliveryRecords,
    set: (val) => { adminState.deliveryRecords = val; localStorage.setItem('deliveryRecords', JSON.stringify(val)); }
});
Object.defineProperty(window, 'MASTER_MENU_ITEMS', {
    get: () => adminState.menuItems,
    set: (val) => { adminState.menuItems = val; localStorage.setItem('masterMenuItems', JSON.stringify(val)); }
});
Object.defineProperty(window, 'completedOrdersList', {
    get: () => adminState.completedOrders,
    set: (val) => { adminState.completedOrders = val; localStorage.setItem('completedOrdersList', JSON.stringify(val)); }
});

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.api) {
            initAdminAPI();
            startPeriodicSync();
        } else {
            console.error('API client not loaded');
        }
    }, 100);
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    stopPeriodicSync();
});

// ==========================================
// LOGIN STOCK ALERT NOTIFICATION
// Shows once per browser session after stock alerts are loaded
// ==========================================
(function setupLoginStockAlert() {
    const SHOWN_KEY = "cafe_agapita_stock_alert_shown";
    // admin-api.js loads in <head>, so the DOM may not exist yet. Wait for it.
    function init() {
        const modal = document.getElementById("loginStockAlertModal");
        const body = document.getElementById("loginStockAlertBody");
        const closeXBtn = document.getElementById("closeLoginStockAlertX");
        const acknowledgeBtn = document.getElementById("acknowledgeLoginStockAlertBtn");
        const viewPageBtn = document.getElementById("viewStockAlertsPageBtn");

        if (!modal || !body) return;

        // Wire close buttons so the popup can always be dismissed.
        function closeLoginStockAlert() {
            modal.classList.add("hidden");
        }
        if (closeXBtn) closeXBtn.addEventListener("click", closeLoginStockAlert);
        if (acknowledgeBtn) acknowledgeBtn.addEventListener("click", closeLoginStockAlert);
        if (viewPageBtn) viewPageBtn.addEventListener("click", () => {
            closeLoginStockAlert();
            // Reuse admin.js navigation (showPage is module-scoped, so trigger its nav link)
            const link = document.querySelector('.navigation .nav-link[data-page="stock-alerts"]');
            if (link) link.click();
        });

        function esc(value) {
            return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[ch]);
        }

        async function showStockAlert() {
            // Load stock alerts first
            await loadStockAlerts();
            const alerts = window.adminState?.stockAlerts || [];
            // API stores snake_case status values (see loadStockAlerts mapping)
            const outOfStock = alerts.filter(a => a.status === "out_of_stock");
            const lowStock = alerts.filter(a => a.status === "low_stock");

            // Only show modal if there are alerts
            if (outOfStock.length === 0 && lowStock.length === 0) return;

            body.innerHTML = `
                ${outOfStock.length > 0 ? `<div>
                    <div class="stock-alert-section-title out-of-stock">
                        <span>Out of Stock</span>
                        <span class="stock-alert-count-pill">${outOfStock.length}</span>
                    </div>
                    <ul class="stock-alert-list">
                        ${outOfStock.map(i => `
                            <li class="stock-alert-item is-out">
                                <div>
                                    <div class="stock-alert-item-name">${esc(i.item_name)}</div>
                                    <div class="stock-alert-item-meta">${esc(i.category)} • Min: ${i.min_stock} ${esc(i.unit)}</div>
                                </div>
                                <span class="stock-alert-qty-tag">${Math.max(0, i.current_qty)} ${esc(i.unit)} left</span>
                            </li>
                        `).join("")}
                    </ul>
                </div>` : ""}
                ${lowStock.length > 0 ? `<div>
                    <div class="stock-alert-section-title low-stock">
                        <span>Low Stock</span>
                        <span class="stock-alert-count-pill">${lowStock.length}</span>
                    </div>
                    <ul class="stock-alert-list">
                        ${lowStock.map(i => `
                            <li class="stock-alert-item is-low">
                                <div>
                                    <div class="stock-alert-item-name">${esc(i.item_name)}</div>
                                    <div class="stock-alert-item-meta">${esc(i.category)} • Min: ${i.min_stock} ${esc(i.unit)}</div>
                                </div>
                                <span class="stock-alert-qty-tag">${Math.max(0, i.current_qty)} ${esc(i.unit)} left</span>
                            </li>
                        `).join("")}
                    </ul>
                </div>` : ""}
            `;
            modal.classList.remove("hidden");
        }

        // Only show once per login session
        if (sessionStorage.getItem(SHOWN_KEY) !== "true") {
            sessionStorage.setItem(SHOWN_KEY, "true");
            // Ensure alerts are loaded before showing
            setTimeout(showStockAlert, 300);
        }

        // Expose for testing
        window.showLoginStockAlert = showStockAlert;
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();

// ==========================================
// STOCK ALERTS BRIDGE (same contract as Reference)
// window.StockAlerts.getItems() -> { outOfStock, lowStock, counts }
// consumed by admin-api's init/periodic-sync hooks via refresh();
// the Stock Alerts page table itself is rendered by admin.js renderTable.
// ==========================================
window.StockAlerts = {
    getItems() {
        const alerts = window.adminState?.stockAlerts || [];
        const outOfStock = [];
        const lowStock = [];

        alerts.forEach(a => {
            if (a.status === 'out_of_stock') {
                outOfStock.push({
                    key: 'api|' + a.item_name,
                    name: a.item_name,
                    section: a.category || '',
                    category: '',
                    unit: a.unit || 'pcs',
                    stock: Number(a.current_qty) || 0,
                    minimum: Number(a.min_stock) || 0,
                    status: 'Out of Stock'
                });
            } else if (a.status === 'low_stock') {
                lowStock.push({
                    key: 'api|' + a.item_name,
                    name: a.item_name,
                    section: a.category || '',
                    category: '',
                    unit: a.unit || 'pcs',
                    stock: Number(a.current_qty) || 0,
                    minimum: Number(a.min_stock) || 0,
                    status: 'Low Stock'
                });
            }
        });

        const counts = {
            out: outOfStock.length,
            low: lowStock.length,
            well: alerts.filter(a => a.status === 'good' || a.status === 'near_min_stock').length,
            total: alerts.length
        };

        return { outOfStock, lowStock, counts };
    },
    refresh() {
        // Re-pull from the API, then re-render the Stock Alerts table
        if (window.adminAPI && window.adminAPI.loadStockAlerts) {
            window.adminAPI.loadStockAlerts().then(() => {
                if (typeof renderTable === 'function') renderTable();
            });
        }
    }
};

// ==========================================
// STOCK ALERTS UI FUNCTIONS
// ==========================================
// window.renderStockAlerts (legacy 5-column table renderer) was removed:
// it clobbered the real Stock Alerts table (admin.js renderTable) with a
// mismatched 5-column row set. admin.js renderTable is the single renderer
// for #stockTableBody; adminState.stockAlerts stays available for the
// bell + login popup.
// ==========================================
// STOCK ALERTS DELETE MODAL & EDIT MODAL
// ==========================================
let pendingStockDeleteId = null;
let pendingStockEditId = null;

// DOM elements - will be initialized inside DOMContentLoaded
let stockDeleteModal = null;
let deleteMessageEl = null;
let deleteCancelBtn = null;
let deleteConfirmBtn = null;
let stockEditModal = null;
let stockEditForm = null;
let editNameInput = null;
let editCancelBtn = null;

// Initialize DOM elements and event listeners when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    stockDeleteModal = document.getElementById('stockDeleteModal');
    deleteMessageEl = document.getElementById('deleteMessage');
    deleteCancelBtn = document.getElementById('deleteCancel');
    deleteConfirmBtn = document.getElementById('deleteConfirm');
    stockEditModal = document.getElementById('stockEditModal');
    stockEditForm = document.getElementById('stockEditForm');
    editNameInput = document.getElementById('editName');
    editCancelBtn = document.getElementById('editCancel');

    // Delete Modal event listeners
    if (deleteCancelBtn) {
        deleteCancelBtn.addEventListener('click', closeStockDeleteModal);
    }
    if (deleteConfirmBtn) {
        deleteConfirmBtn.addEventListener('click', async () => {
            if (pendingStockDeleteId !== null) {
                try {
                    const success = await window.adminAPI.deleteInventoryItem(pendingStockDeleteId);
                    if (success) {
                        if (typeof renderTable === 'function') renderTable();
                        if (window.adminAPI && window.adminAPI.loadStockAlerts) {
                            await window.adminAPI.loadStockAlerts();
                        }
                        showToast('Item deleted');
                    } else {
                        showToast('Failed to delete item');
                    }
                } catch (error) {
                    console.error('Failed to delete item:', error);
                    showToast('Failed to delete item');
                }
                closeStockDeleteModal();
            }
        });
    }
    if (stockDeleteModal) {
        stockDeleteModal.addEventListener('click', (e) => {
            if (e.target === stockDeleteModal) closeStockDeleteModal();
        });
    }

    // NOTE: Stock Edit Modal event handlers (submit, cancel, backdrop click) are now
    // centralized in admin.js to avoid duplicate/conflicting listeners.
    // admin.js exports window.openStockEditModal and window.closeStockEditModal.
    // This file's openStockEditModal converts Stock Alerts item format and delegates.
});

// ==========================================
// DASHBOARD "VIEW ALL" BUTTON FOR STOCK ALERTS
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    // NOTE: #stockSearch input is handled by admin.js (module-scoped renderTable).
    // A duplicate listener here would double-fire renders.

    // FIX: Dashboard "View all" button for Stock Alerts
    // Ensures click navigates to Stock Alerts page
    const viewAlertsButton = document.querySelector('.attention-section .view-items-button[data-go-page="stock-alerts"]');
    if (viewAlertsButton) {
        viewAlertsButton.addEventListener('click', function(e) {
            e.preventDefault();
            const stockAlertsPage = document.getElementById('stockAlertsPage');
            if (stockAlertsPage) {
                // Hide all other pages
                const allPages = document.querySelectorAll('.page-section');
                allPages.forEach(function(page) {
                    page.classList.add('hidden');
                });
                // Show stock alerts page
                stockAlertsPage.classList.remove('hidden');
                // Update page title
                const pageTitleEl = document.getElementById('pageTitle');
                if (pageTitleEl) {
                    pageTitleEl.textContent = 'Stock Alerts';
                }
                // Activate sidebar nav
                const allLinks = document.querySelectorAll('.navigation .nav-link');
                allLinks.forEach(function(link) {
                    link.classList.remove('active', 'parent-active');
                });
                const stockAlertsLink = document.querySelector('.nav-link[data-page="stock-alerts"]');
                if (stockAlertsLink) {
                    stockAlertsLink.classList.add('active');
                }
                // Load stock alerts data (admin.js renderTable renders the table
                // via its admin:page-shown listener - no legacy renderer here)
                if (window.adminAPI && window.adminAPI.loadStockAlerts) {
                    window.adminAPI.loadStockAlerts();
                }
            }
        });
    }
});

// ==========================================
// STOCK ALERTS DELETE MODAL & EDIT MODAL
// (declarations above; DOM lookup + listeners happen inside DOMContentLoaded)
// ==========================================
function openStockDeleteModal(item) {
    if (!item) return;
    pendingStockDeleteId = item.inventory_id;
    if (deleteMessageEl) {
        deleteMessageEl.textContent = `Are you sure?`;
    }
    if (stockDeleteModal) {
        stockDeleteModal.classList.remove('hidden');
    }
}

function closeStockDeleteModal() {
    pendingStockDeleteId = null;
    if (stockDeleteModal) {
        stockDeleteModal.classList.add('hidden');
    }
}

function openStockEditModal(item) {
    if (!item) return;
    // Convert Stock Alerts item format (from adminState.stockAlerts) to inventory item format
    // expected by admin.js's openStockEditModal (which uses item.id, item.name, item.itemCategory, etc.)
    const convertedItem = {
        id: item.inventory_id ?? item.id,
        name: item.item_name ?? item.name,
        itemCategory: item.category, // main_category like 'Kitchen', 'Beverage', 'Cake & Pastry'
        subCategory: item.sub_category || '', // not typically in stock alerts
        uom: item.unit,
        stock_quantity: item.current_qty,
        min_stock: item.min_stock,
        ending: item.current_qty,
        minimum: item.min_stock
    };
    // Never open the modal with an empty name field
    if (!convertedItem.id || !convertedItem.name) return;
    // Delegate to admin.js's centralized handler
    if (window.openStockEditModal) {
        window.openStockEditModal(convertedItem);
    } else {
        // Fallback: direct modal open if admin.js not loaded yet
        pendingStockEditId = item.inventory_id;
        if (editNameInput) {
            editNameInput.value = item.item_name;
        }
        if (stockEditModal) {
            stockEditModal.classList.remove('hidden');
        }
    }
}

function closeStockEditModal() {
    pendingStockEditId = null;
    if (stockEditForm) {
        stockEditForm.reset();
    }
    if (stockEditModal) {
        stockEditModal.classList.add('hidden');
    }
}

// NOTE: Stock Edit Modal event handlers (submit, cancel, backdrop click) are now
// centralized in admin.js to avoid duplicate/conflicting listeners.
// admin.js exports window.openStockEditModal and window.closeStockEditModal.
// This file's openStockEditModal converts Stock Alerts item format and delegates.
// Delete Modal event listeners are set up inside DOMContentLoaded above.
