/**
 * Cashier API - Live Data Operations
 * Manages real-time communication between POS and MySQL backend
 * Handles orders, inventory, and cashflow data synchronization
 */
// ==========================================
// STATE MANAGEMENT - Single ownership
// ==========================================
let MASTER_MENU_ITEMS = [];
let tablesData = [];
let cashFlowData = {
    openingCash: 0,
    cashSales: 0,
    cashIn: 0,
    cashOut: 0,
    refunds: 0,
    history: []
};
let completedOrdersList = [];
let currentActiveTable = null;
let currentCart = [];
let shiftStarted = false;
let currentShiftId = null;
let selectedPaymentMethod = "Card";
let activeDiscountType = "None";
let activeDiscountPct = 0;
let activeDiscountDetails = null;

// Per-table saved item memory: { tableId: { menu_item_id: saved_qty } }
// Used to compute delta stock deductions when updating saved orders
let savedTableItems = {};

// ==========================================
// INITIALIZATION
// ==========================================
async function initCashierAPI() {
    // Load all initial data with Promise.allSettled for resilient initialization
    // Even if some requests fail, we still render what we can
    const results = await Promise.allSettled([
        loadMenuItems(),
        loadTables(),
        loadCashflow(),
        loadCompletedOrders(),
        loadDashboardData()
    ]);

    // Log any failures but continue
    results.forEach((result, index) => {
        const names = ['loadMenuItems', 'loadTables', 'loadCashflow', 'loadCompletedOrders', 'loadDashboardData'];
        if (result.status === 'rejected') {
            console.warn(`Failed to load ${names[index]}:`, result.reason);
            showToast(`Warning: Failed to load ${names[index]}`);
        }
    });

    // Initialize UI with whatever data loaded successfully
    renderTablesGrid();
    updateDisplayOpeningCash();

    // Show welcome toast for post-login (check sessionStorage flag)
    const justLoggedIn = sessionStorage.getItem('justLoggedIn');
    if (justLoggedIn) {
        sessionStorage.removeItem('justLoggedIn');
        const userName = sessionStorage.getItem('userName') || 'Cashier';
        showToast('Welcome back, ' + userName + '!');
    }

    // Set up periodic sync
    startPeriodicSync();
}

// Check MySQL for today's shift; if none exists for today (any user), prompt for Beginning Cash
// Uses ?scope=shop to check any open shift today regardless of user
async function checkTodayShiftAndPrompt() {
    try {
        const result = await api.getCurrentShift('shop');
        const shift = result?.data?.shift || null;

        if (shift) {
            // An open shift exists for today (any user) — do not prompt
            shiftStarted = true;
            currentShiftId = shift.shift_id;
            if (shift.opening_cash != null) {
                cashFlowData.openingCash = parseFloat(shift.opening_cash) || 0;
                updateDisplayOpeningCash();
            }
            return;
        }

        // No Beginning Cash for today yet — prompt once (session flag prevents
        // repeated prompts within this page load)
        if (!window.__beginningCashPrompted) {
            window.__beginningCashPrompted = true;
            if (startCashModal) startCashModal.classList.add("show");
        }
    } catch (e) {
        console.warn('Today-shift check failed:', e.message);
    }
}

// ==========================================
// MENU ITEMS API
// ==========================================
async function loadMenuItems() {
    const result = await api.getMenuItems({ per_page: 1000 });
    if (!result.ok) {
        throw new Error(result.error || 'Failed to load menu items');
    }

    if (result.data?.items) {
        MASTER_MENU_ITEMS = result.data.items.map(item => {
            // Normalize the three DB categories to the frontend tab names
            let cat = item.category_name || String(item.category_id || "");
            if (cat === "Cake & Pastries") cat = "Cake & Pastry";

            // Stock handling (API stock_quantity is an integer, or null if untracked):
            // - Recipe items: available_servings = how many servings tracked
            //   ingredients can make
            // - Non-recipe items: the menu item's own stock count
            // - null = untracked → treat as unlimited (999) and never block the cart
            let stockQty;
            let untracked = false;
            const rawStock = (item.available_servings !== null && item.available_servings !== undefined)
                ? item.available_servings
                : item.stock_quantity;
            if (rawStock === null || rawStock === undefined || rawStock === '') {
                stockQty = 999;
                untracked = true;
            } else {
                stockQty = parseInt(rawStock) || 0;
            }

            return {
                id: item.item_id,
                name: item.item_name,
                price: parseFloat(item.price),
                category: cat,
                // description holds the sub-category (Burgers & Sandwiches, Cakes, Coffee-Based, ...)
                subCategory: item.description || "",
                initialStock: stockQty,
                untracked,
                description: item.description || ''
            };
        });

        updateCategoryFilters();
    }
}

// Map a raw sub-category label from the DB to the canonical pill label
function canonicalSubCategory(raw) {
    const s = (raw || "").trim();
    const map = {
        "Burger & Sandwiches": "Burgers & Sandwiches",
        "Soup and Salad": "Soup & Salad",
        "Soup & Salad": "Soup & Salad",
        "Coffee-Based": "Coffee Based",
        "Coffee Based": "Coffee Based",
        "Ice blended drink": "Ice Blended",
        "Blended shake": "Ice Blended",
        "Keto & Low-Carb Drinks": "Keto & Low-Carb Drinks",
        "Keto & Low-Carb Bread & Pastries": "Breads",
        "Add-Ons and Extras": "Add-Ons & Extras"
    };
    return map[s] || s;
}

// Static sub-category lists per top-level tab (matching the DB descriptions)
const SUBCATEGORY_SETS = {
    "Kitchen": ["All", "Burgers & Sandwiches", "Rice Meals", "Pasta", "Appetizers", "Soup & Salad", "Add-Ons & Extras"],
    "Cake & Pastry": ["All", "Cakes", "Pastries", "Breads"],
    "Beverage": ["All", "Coffee Based", "Ice Blended", "Keto & Low-Carb Drinks", "Others"]
};

// Which top-level tab a canonical sub-category belongs to
function subCategoryParent(sub) {
    for (const [parent, subs] of Object.entries(SUBCATEGORY_SETS)) {
        if (subs.includes(sub)) return parent;
    }
    return null;
}

function updateCategoryFilters() {
    // Top-level tabs: All | Kitchen | Cake & Pastry | Beverage — clicking switches
    // the sub-category pills AND filters the product grid
    const topCatContainer = document.querySelector('.pos-top-categories');
    if (topCatContainer) {
        const activeBtn = topCatContainer.querySelector('.top-cat-btn.active');
        const activeCategory = activeBtn?.dataset.cat || 'All';

        topCatContainer.innerHTML = '';
        ['All', 'Kitchen', 'Cake & Pastry', 'Beverage'].forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `top-cat-btn ${cat === activeCategory ? 'active' : ''}`;
            btn.textContent = cat;
            btn.dataset.cat = cat;
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pos-top-categories .top-cat-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderSubCategoryPills(cat);
                renderProducts("All", document.getElementById('menuSearchInput')?.value || "");
            });
            topCatContainer.appendChild(btn);
        });

        renderSubCategoryPills(activeCategory);
    }
}

function renderSubCategoryPills(topCategory) {
    const subCatContainer = document.querySelector('#posOrderView .pos-sub-categories');
    if (!subCatContainer) return;

    // "All" top tab: show a single All pill (no sub-category filtering)
    if (topCategory === "All") {
        subCatContainer.innerHTML = '';
        const btn = document.createElement('button');
        btn.className = 'sub-cat-btn active';
        btn.dataset.cat = "All";
        btn.textContent = "All";
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#posOrderView .sub-cat-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            renderProducts("All", document.getElementById('menuSearchInput')?.value || "");
        });
        subCatContainer.appendChild(btn);
        return;
    }

    // Build pills from the static canonical set, but only keep ones that
    // actually have items in the current menu data
    const basePills = SUBCATEGORY_SETS[topCategory] || ["All"];
    const usedSubs = new Set(
        MASTER_MENU_ITEMS
            .filter(i => i.category === topCategory)
            .map(i => canonicalSubCategory(i.subCategory))
    );
    const pills = basePills.filter(p => p === "All" || usedSubs.has(p));
    // Any canonical sub in data that isn't in the static set (data drift safety)
    usedSubs.forEach(s => { if (!pills.includes(s) && subCategoryParent(s) === topCategory) pills.push(s); });

    subCatContainer.innerHTML = '';
    pills.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `sub-cat-btn ${cat === "All" ? 'active' : ''}`;
        btn.dataset.cat = cat;
        btn.textContent = cat;
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#posOrderView .sub-cat-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            renderProducts(e.currentTarget.dataset.cat, document.getElementById('menuSearchInput')?.value || "");
        });
        subCatContainer.appendChild(btn);
    });
}

// ==========================================
// TABLES API
// ==========================================
async function loadTables() {
    const result = await api.getTables();
    if (!result.ok) {
        throw new Error(result.error || 'Failed to load tables');
    }

    if (result.data?.tables) {
        // Get all occupied/pending tables and sort by order_created_at for FIFO ranking
        const occupiedTables = result.data.tables.filter(t =>
            t.status === 'occupied' || t.status === 'pending' || t.status === 'in_progress' || t.status === 'open'
        );

        // Sort by order_created_at (earliest first), then by order_id as tiebreaker
        occupiedTables.sort((a, b) => {
            const timeA = a.order_created_at ? new Date(a.order_created_at).getTime() : Infinity;
            const timeB = b.order_created_at ? new Date(b.order_created_at).getTime() : Infinity;
            if (timeA !== timeB) return timeA - timeB;
            return (a.active_order_id || 0) - (b.active_order_id || 0);
        });

        // Create a map of table_id -> FIFO rank (1-based)
        const fifoRankMap = {};
        occupiedTables.forEach((table, index) => {
            fifoRankMap[table.table_id] = index + 1;
        });

        tablesData = result.data.tables.map(table => ({
            id: table.table_code,
            status: table.status,
            customers: table.current_customers || 1,
            cart: [],
            dining_table_id: table.table_id,
            active_order_id: table.active_order_id || null,
            order_created_at: table.order_created_at || null,
            fifoRank: fifoRankMap[table.table_id] || null
        }));
    }
}

// ==========================================
// DASHBOARD API (live MySQL via /reports/cashier_summary)
// ==========================================
async function loadDashboardData() {
    const result = await api.getCashierSummary();
    if (!result.ok) {
        throw new Error(result.error || 'Failed to load dashboard data');
    }
    renderDashboardUI(result.data || {});
    return result;
}

function renderDashboardUI(data) {
    const summary = data.summary || {};

    // KPI card 1: Today sales
    const dashCards = document.querySelectorAll("#dashboardContainer .dash-card");
    if (dashCards.length >= 4) {
        // Card 1 — Today sales: main value, sub-label, yesterday + month
        const todayVal = dashCards[0].querySelector(".val");
        const todaySub = dashCards[0].querySelector(".sub-lbl");
        const yesterdayVal = dashCards[0].querySelector(".dash-card-split div:nth-child(1) strong");
        const monthVal = dashCards[0].querySelector(".dash-card-split div:nth-child(2) strong");
        if (todayVal) todayVal.textContent = "₱" + (summary.today_sales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (todaySub) {
            const txns = summary.today_transactions || 0;
            todaySub.textContent = txns > 0 ? (txns + " completed transaction" + (txns === 1 ? "" : "s") + " today") : "No sales data yet";
        }
        if (yesterdayVal) yesterdayVal.textContent = "₱" + (summary.yesterday_sales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (monthVal) monthVal.textContent = "₱" + (summary.month_sales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        // Card 2 — Transactions
        const txnVal = dashCards[1].querySelector(".val");
        const txnSub = dashCards[1].querySelector(".sub-lbl");
        if (txnVal) txnVal.textContent = String(summary.today_transactions || 0);
        if (txnSub) txnSub.textContent = (summary.today_transactions || 0) > 0 ? "Transactions today" : "No transactions yet";

        // Card 3 — Total Discount
        const discVal = dashCards[2].querySelector(".val");
        const discSub = dashCards[2].querySelector(".sub-lbl");
        if (discVal) discVal.textContent = "₱" + (summary.total_discount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (discSub) discSub.textContent = (summary.total_discount || 0) > 0 ? "Discounts given today" : "No discount records yet";

        // Card 4 — Total Customers
        const custVal = dashCards[3].querySelector(".val");
        const custSub = dashCards[3].querySelector(".sub-lbl");
        if (custVal) custVal.textContent = String(summary.total_customers || 0);
        if (custSub) custSub.textContent = (summary.total_customers || 0) > 0 ? "Tables served today" : "No customer records yet";
    }

    // Sales by day bar chart (last 7 days)
    renderDashboardSalesChart(data.sales_by_day || []);

    // Payment method breakdown pie
    renderDashboardPaymentPie(data.payment_breakdown || []);

    // Recent transactions table
    renderDashboardRecentTransactions(data.recent_transactions || []);
}

function renderDashboardSalesChart(salesByDay) {
    const panel = document.querySelector("#dashboardContainer .dash-chart-panel");
    if (!panel) return;

    const maxRevenue = Math.max(0, ...salesByDay.map(d => d.revenue || 0));
    const hasData = maxRevenue > 0;

    // Y axis: round up to a clean ₱1k step so the scale matches the bars
    const yMax = Math.ceil(maxRevenue / 1000) * 1000 || 8000;
    const steps = 5;
    let yAxis = "";
    for (let s = steps; s >= 1; s--) {
        yAxis += "<span>₱" + Math.round(yMax * s / steps / 100) / 10 + "k</span>";
    }
    yAxis += "<span>₱0</span>";

    // Bars: percentage height of the fixed-height canvas (flex-end alignment
    // in CSS makes them grow upward from the bottom axis)
    let bars = "";
    if (hasData) {
        salesByDay.forEach(d => {
            const pct = Math.max(2, Math.round(((d.revenue || 0) / yMax) * 100));
            bars += '<span style="height:' + pct + '%;" title="' + d.day_name + ': ₱' + (d.revenue || 0).toFixed(2) + '"></span>';
        });
    } else {
        bars = salesByDay.map(() => "<span></span>").join("");
    }

    panel.innerHTML =
        '<h3>Sales by day</h3><p>Last 7 days</p>' +
        '<div class="mock-chart-area">' +
        '<div class="y-axis">' + yAxis + '</div>' +
        '<div class="chart-canvas">' + bars +
        (hasData ? '' : '<div class="chart-empty-msg">No sales data available yet</div>') +
        '</div></div>';
}

function renderDashboardPaymentPie(breakdown) {
    const panel = document.querySelector("#dashboardContainer .dash-pie-panel");
    if (!panel) return;

    const total = breakdown.reduce((s, p) => s + (Number(p.total) || 0), 0);

    if (total <= 0) {
        panel.innerHTML =
            '<h3>Payment Method Breakdown</h3>' +
            '<div class="pie-empty-content"><i class="fa-solid fa-chart-pie"></i><span>No payment records yet</span></div>';
        return;
    }

    // Split payment methods into pie slices via conic-gradient
    const colors = { cash: "#2a6341", card: "#c93b2b", e_wallet: "#d99527" };
    const methodLabels = { cash: "Cash", card: "Card", e_wallet: "E-Wallet" };
    let gradient = "";
    let acc = 0;
    const legendRows = breakdown.map(p => {
        const method = (p.payment_method || "cash").toLowerCase();
        const amt = Number(p.total) || 0;
        const pct = Math.round((amt / total) * 100);
        const from = (acc / total) * 360;
        acc += amt;
        const to = (acc / total) * 360;
        const color = colors[method] || "#6d7870";
        gradient += color + " " + from + "deg " + to + "deg, ";
        return '<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:6px;">'
            + '<span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + color + ';margin-right:6px;"></span>'
            + (methodLabels[method] || method) + '</span>'
            + '<span style="font-weight:700;">' + pct + '% · ₱' + amt.toFixed(2) + '</span></div>';
    }).join("");

    panel.innerHTML =
        '<h3>Payment Method Breakdown</h3>' +
        '<div style="display:flex;flex-direction:column;align-items:center;padding:12px;">' +
        '<div style="width:130px;height:130px;border-radius:50%;background:conic-gradient(' + gradient.slice(0, -2) + ');margin-bottom:10px;"></div>' +
        '<div style="width:100%;">' + legendRows + '</div>' +
        '</div>';
}

function renderDashboardRecentTransactions(transactions) {
    const panel = document.querySelector("#dashboardContainer .dash-table-panel");
    if (!panel) return;

    let rows = "";
    if (transactions.length === 0) {
        rows = '<tr><td colspan="7" class="empty-td"><i class="fa-solid fa-receipt" style="margin-right:6px;"></i>No transactions available yet</td></tr>';
    } else {
        transactions.forEach(t => {
            const time = t.created_at ? new Date(t.created_at.replace(" ", "T")).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", hour12: true }) : "";
            const receiptNo = t.receipt_number || ("ORD-" + String(t.order_id).padStart(5, "0"));
            const method = (t.payment_method || "cash").toLowerCase();
            const methodLabel = method === "cash" ? "Cash" : method === "card" ? "Card" : "E-Wallet";
            rows += "<tr>"
                + "<td>" + time + "</td>"
                + "<td>" + receiptNo + "</td>"
                + "<td>" + (t.order_type === "Dine-in" ? "Dine-in Customer" : "Takeout Customer") + "</td>"
                + "<td>" + (t.items_text || "-") + "</td>"
                + "<td>₱" + (Number(t.total_amount) || 0).toFixed(2) + "</td>"
                + "<td>" + methodLabel + "</td>"
                + "<td>" + (t.cashier_name || "Cashier") + "</td>"
                + "</tr>";
        });
    }

    panel.innerHTML =
        '<h3>Recent transactions</h3>' +
        '<table class="dash-table"><thead><tr>'
        + "<th>Date</th><th>Receipt No.</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment Method</th><th>Cashier</th>"
        + "</tr></thead><tbody>" + rows + "</tbody></table>";
}

// ==========================================
// CASHFLOW API
// ==========================================
async function loadCashflow() {
    const result = await api.getCashflow({ per_page: 1 });
    if (!result.ok) {
        throw new Error(result.error || 'Failed to load cashflow');
    }

    if (result.data?.summary) {
        const s = result.data.summary;
        // Opening cash: today's BEGINNING CASH entries from MySQL
        cashFlowData.openingCash = s.opening_cash ?? 0;
        // Cash sales: today's completed CASH payments straight from the DB
        cashFlowData.cashSales = s.cash_sales ?? 0;
        // Cash In: PETTY CASH / BANK DEPOSIT / CHANGE FUND / AR (excluding BEGINNING CASH)
        // Expected Cash = Opening Cash + Cash Sales + Cash In - Cash Out - Refunds
        cashFlowData.cashIn = s.cash_in ?? 0;
        cashFlowData.cashOut = s.outflows ?? 0;
        cashFlowData.refunds = 0;

        // Load history
        const historyResult = await api.getCashflow({ per_page: 50 });
        if (historyResult.ok && historyResult.data?.transactions) {
            cashFlowData.history = historyResult.data.transactions;
        }
    }

    // Restore the shift from MySQL so a hard refresh doesn't lose it
    await restoreShiftState();
}

async function restoreShiftState() {
    try {
        const result = await api.getCurrentShift();
        if (result.ok && result.data?.shift_started && result.data.shift) {
            const shift = result.data.shift;
            shiftStarted = true;
            currentShiftId = shift.shift_id;
            if (shift.opening_cash != null) {
                cashFlowData.openingCash = parseFloat(shift.opening_cash) || 0;
                updateDisplayOpeningCash();
            }
        } else {
            shiftStarted = false;
            currentShiftId = null;
        }
    } catch (e) {
        console.warn('Shift state restore failed:', e.message);
    }
}

// Map frontend transaction types to backend allowed values
// Backend enum: BEGINNING CASH | PETTY CASH | AR | BANK DEPOSIT | EXPENSES |
//               WITHDRAWAL | CHANGE FUND | OTHER
function mapCashflowType(frontendType) {
    const mapping = {
        'BEGINNING CASH': 'BEGINNING CASH',
        'Cash In': 'PETTY CASH',
        'Cash Out': 'EXPENSES',
        'Cash Refund': 'WITHDRAWAL',
        'END SHIFT': 'OTHER'
    };
    return mapping[frontendType] || 'OTHER';
}

async function saveCashflowRecord(type, amount, reason) {
    const backendType = mapCashflowType(type);
    const numericAmount = Math.round((parseFloat(amount) || 0) * 100) / 100;

    if (numericAmount <= 0) {
        throw new Error('Amount must be greater than zero');
    }

    // Backend contract (api/cashflow.php POST /cashflow):
    //   { transaction_type: <enum value>, amount: number > 0, remarks?: string <=255 chars }
    const result = await api.createCashflowTransaction({
        transaction_type: backendType,
        amount: numericAmount,
        remarks: (reason || '').toString().slice(0, 255) || null
    });

    if (!result.ok) {
        // Surface validation details when present
        const detail = result.details
            ? Object.values(result.details).join('; ')
            : '';
        throw new Error((result.error || 'Failed to save cashflow record') + (detail ? `: ${detail}` : ''));
    }

    // Reload cashflow data
    await loadCashflow();
    return true;
}

// ==========================================
// ORDERS API
// ==========================================
// Current filter for order reports (null = today, or YYYY-MM-DD string, or {from, to})
let currentOrdersDateFilter = null;

async function loadCompletedOrders(filter = null) {
    // Determine date(s) for the query
    let dateFrom, dateTo;
    const today = new Date().toISOString().split('T')[0];

    if (filter === null || filter === 'today') {
        // No filter or explicit 'today' - load today's orders
        dateFrom = today;
        dateTo = today;
        currentOrdersDateFilter = null;
    } else if (typeof filter === 'string') {
        // Single date string (YYYY-MM-DD)
        dateFrom = filter;
        dateTo = filter;
        currentOrdersDateFilter = filter;
    } else if (typeof filter === 'object' && filter.from && filter.to) {
        // Date range object
        dateFrom = filter.from;
        dateTo = filter.to;
        currentOrdersDateFilter = filter;
    } else {
        // Fallback to today
        dateFrom = today;
        dateTo = today;
        currentOrdersDateFilter = null;
    }

    // Use 'date' parameter for single-day queries (cleaner API)
    const params = {
        status: 'completed',
        per_page: 100
    };
    if (dateFrom && dateTo && dateFrom === dateTo) {
        // Single day - use the 'date' parameter
        params.date = dateFrom;
    } else {
        // Date range - use date_from and date_to
        params.date_from = dateFrom;
        params.date_to = dateTo;
    }

    const result = await api.getOrders(params);

    if (!result.ok) {
        throw new Error(result.error || 'Failed to load completed orders');
    }

    // Always reset the list first, then populate if we have data
    completedOrdersList = [];

    if (result.data?.orders && result.data.orders.length > 0) {
        completedOrdersList = result.data.orders.map(order => {
            const firstPayment = order.payments?.[0];
            const receipt = order.receipt || {};
            const orderId = order.order_id;
            return {
                order_id: orderId,  // Store for later receipt lookup
                cashier: order.cashier_name || order.username || order.opened_by_name || 'Unknown',
                dateTime: formatDateTime(order.closed_at || order.created_at),
                orderType: order.order_type,
                table: order.table_code || 'N/A',
                customers: 1,
                txnId: order.order_number || orderId,
                orderId: orderId,
                receiptNumber: receipt.receipt_number || order.order_number || ('RCP-' + new Date().toISOString().split('T')[0] + '-' + String(orderId).padStart(5, '0')),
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
    }
}

// Map a frontend payment label to the API enum (cash | card | e_wallet)
function mapPaymentMethod(method) {
    const normalized = (method || '').toString().trim().toLowerCase();
    if (normalized === 'cash') return 'cash';
    if (normalized === 'card') return 'card';
    if (normalized === 'e-wallet' || normalized === 'e_wallet' || normalized === 'ewallet') return 'e_wallet';
    return 'cash';
}

// Create order and process payment
// Backend contract (api/orders.php POST /orders):
//   { order_type: "Dine-in"|"Takeout", table_id: int|null,
//     items: [{ menu_item_id, qty, note? }],
//     pay?: { method: "cash"|"card"|"e_wallet", amount, reference? } }
// The `pay` block records the payment in the same request and marks the
// order completed; receipt_number comes back in data.
async function processOrderAndPayment(cart, tableId, paymentMethod, tendered, reference, discountPct, discountType, discountDetails) {
    try {
        // Prepare order items
        const items = cart.map(item => ({
            menu_item_id: item.id,
            qty: item.qty,
            note: item.note || null
        }));

        // Use new tax & service charge calculation
        const totals = calculateTotals(cart, discountPct);
        const { subtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;

        const apiMethod = mapPaymentMethod(paymentMethod);

        // Create order + payment in one call
        // Backend needs to know the actual totalDue including service charge
        const orderResult = await api.createOrder({
            order_type: tableId ? 'Dine-in' : 'Takeout',
            table_id: tableId || null,
            items: items,
            // Pass the new tax/service charge fields to backend
            subtotal: subtotal,
            discount_amount: discountAmount,
            net_amount: netTax,
            vat_amount: vatAmount,
            service_charge: serviceCharge,
            total_amount: totalDue,
            pay: {
                method: apiMethod,
                amount: paymentMethod === 'Cash' ? Math.round(tendered * 100) / 100 : totalDue,
                reference: reference || null
            }
        });

        if (!orderResult.ok) {
            throw new Error(orderResult.error || 'Failed to create order');
        }

        const orderId = orderResult.data.order_id;
        const receiptNumber = orderResult.data.receipt_number;

        // Safety net: if the inline payment did not complete (paid=false),
        // process it through the dedicated pay endpoint
        if (!orderResult.data.paid) {
            const payResult = await api.processPayment(orderId, {
                method: apiMethod,
                amount: totalDue,
                reference: reference || null
            });
            if (payResult.ok && payResult.data) {
                return {
                    orderId,
                    receiptNumber: payResult.data.receipt_number || receiptNumber,
                    order_number: orderResult.data.order_number,
                    subtotal,
                    discountAmount,
                    netTax,
                    vatAmount,
                    serviceCharge,
                    total: totalDue,
                    change: paymentMethod === 'Cash' ? calculateChange(tendered, totalDue) : 0
                };
            }
        }

        // Return order data for UI
        return {
            orderId,
            receiptNumber,
            order_number: orderResult.data.order_number,
            subtotal,
            discountAmount,
            netTax,
            vatAmount,
            serviceCharge,
            total: totalDue,
            change: orderResult.data.change != null
                ? parseFloat(orderResult.data.change)
                : (paymentMethod === 'Cash' ? calculateChange(tendered, totalDue) : 0)
        };

    } catch (error) {
        console.error('Order processing failed:', error);
        throw error;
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
    }) + ' · ' + date.toLocaleTimeString('en-PH', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

// Ordinal suffix helper: 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th", etc.
function ordinalSuffix(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function updateDisplayOpeningCash() {
    const el = document.getElementById('displayOpeningCash');
    if (el) {
        el.textContent = '₱' + cashFlowData.openingCash.toLocaleString();
    }
}

// ==========================================
// UI RENDERING FUNCTIONS
// ==========================================

// Main page navigation
const mainPage = document.getElementById("mainPage");
const dashboardContainer = document.getElementById("dashboardContainer");
const posContainer = document.getElementById("posContainer");
const cashFlowContainer = document.getElementById("cashFlowContainer");
const menuMgmtContainer = document.getElementById("menuMgmtContainer");
const reportContainer = document.getElementById("reportContainer");
const ordersReportSubContainer = document.getElementById("ordersReportSubContainer");
const posTablesView = document.getElementById("posTablesView");
const posOrderView = document.getElementById("posOrderView");

const startCashModal = document.getElementById("startCashModal");
const custCountModal = document.getElementById("custCountModal");
// addTableModal removed — tables are managed in the Admin panel
const occupiedTableModal = document.getElementById("occupiedTableModal");
const paymentMethodModal = document.getElementById("paymentMethodModal");
const paymentDetailsModal = document.getElementById("paymentDetailsModal");
const discountTypeSelectionModal = document.getElementById("discountTypeSelectionModal");
const discountFormModal = document.getElementById("discountFormModal");
const endShiftReconcileModal = document.getElementById("endShiftReconcileModal");
const reviewShiftReportModal = document.getElementById("reviewShiftReportModal");
const detailedReceiptModal = document.getElementById("detailedReceiptModal");
const discountReportModal = document.getElementById("discountReportModal");

function triggerPageAnimation(el) {
    el.classList.remove("page-view-animated");
    void el.offsetWidth;
    el.classList.add("page-view-animated");
}

function showMainPage() {
    mainPage.hidden = false;
    dashboardContainer.hidden = true;
    posContainer.hidden = true;
    cashFlowContainer.hidden = true;
    menuMgmtContainer.hidden = true;
    reportContainer.hidden = true;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = false;
    triggerPageAnimation(mainPage);
}

function openDashboard() {
    mainPage.hidden = true;
    dashboardContainer.hidden = false;
    posContainer.hidden = true;
    cashFlowContainer.hidden = true;
    menuMgmtContainer.hidden = true;
    reportContainer.hidden = true;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = true;
    triggerPageAnimation(dashboardContainer);
    // Refresh dashboard KPIs from live MySQL each time it opens
    loadDashboardData().catch(err => console.warn('Dashboard refresh failed:', err.message));
    window.scrollTo({ top: 0, behavior: "instant" });
}

async function openPOS() {
    mainPage.hidden = true;
    dashboardContainer.hidden = true;
    posContainer.hidden = false;
    cashFlowContainer.hidden = true;
    menuMgmtContainer.hidden = true;
    reportContainer.hidden = true;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = true;
    triggerPageAnimation(posContainer);

    if (!shiftStarted) {
        await checkTodayShiftAndPrompt();
        if (!shiftStarted) startCashModal.classList.add("show");
        else showTablesView();
    } else {
        showTablesView();
    }
}

function openCashFlow() {
    mainPage.hidden = true;
    dashboardContainer.hidden = true;
    posContainer.hidden = true;
    cashFlowContainer.hidden = false;
    menuMgmtContainer.hidden = true;
    reportContainer.hidden = true;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = true;
    renderCashFlowUI();
    // Shift history lives in MySQL — reload it every time the page opens
    renderShiftHistory();
    triggerPageAnimation(cashFlowContainer);
    window.scrollTo({ top: 0, behavior: "instant" });
}

function openMenuMgmt() {
    mainPage.hidden = true;
    dashboardContainer.hidden = true;
    posContainer.hidden = true;
    cashFlowContainer.hidden = true;
    menuMgmtContainer.hidden = false;
    reportContainer.hidden = true;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = true;
    renderMenuMgmtProducts("All", "");
    triggerPageAnimation(menuMgmtContainer);
    window.scrollTo({ top: 0, behavior: "instant" });
}

function openReport() {
    mainPage.hidden = true;
    dashboardContainer.hidden = true;
    posContainer.hidden = true;
    cashFlowContainer.hidden = true;
    menuMgmtContainer.hidden = true;
    reportContainer.hidden = false;
    ordersReportSubContainer.hidden = true;
    document.getElementById("mainTopbar").hidden = true;
    triggerPageAnimation(reportContainer);
    window.scrollTo({ top: 0, behavior: "instant" });
}

// ==========================================
// UI RENDERING - PRODUCTS & CART
// ==========================================

function getItemRemainingStock(productId) {
    const masterItem = MASTER_MENU_ITEMS.find(i => i.id === productId);
    if (!masterItem) return 0;
    let takenInCart = 0;
    currentCart.forEach(item => { if (item.id === productId) takenInCart += item.qty; });
    return Math.max(0, masterItem.initialStock - takenInCart);
}

function getItemCartQuantity(productId) {
    let count = 0;
    currentCart.forEach(item => { if (item.id === productId) count += item.qty; });
    return count;
}

function renderProducts(catFilter = "All", searchQuery = "") {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;

    grid.innerHTML = "";

    // Active top tab restricts the pool first ("All" shows every main category)
    const activeTop = document.querySelector('.pos-top-categories .top-cat-btn.active')?.dataset.cat || "All";

    let items = MASTER_MENU_ITEMS.slice();

    if (activeTop !== "All") {
        // Main tab filter: every item under this main category is shown,
        // including items in any of its child sub-categories (they share the
        // same main category — sub-category only lives in the description).
        items = items.filter(i => i.category === activeTop);
    }

    // Sub-category filter (when a specific sub-category pill is selected)
    // "All" shows all items in the current main category
    if (catFilter !== "All") {
        const canonicalFilter = canonicalSubCategory(catFilter);
        items = items.filter(i => canonicalSubCategory(i.subCategory) === canonicalFilter);
    }

    if (searchQuery.trim() !== "") {
        items = items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (items.length === 0) {
        grid.innerHTML = `
            <div class="empty-menu-state" style="grid-column: 1/-1;">
                <i class="fa-solid fa-basket-shopping"></i>
                <p>No menu items found</p>
                <small>Try selecting another category or search term.</small>
            </div>
        `;
        return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((prod, index) => {
        const remainingStock = getItemRemainingStock(prod.id);
        const inCartQty = getItemCartQuantity(prod.id);
        const isOut = remainingStock <= 0;

        // Stock display: badge states — untracked items never show Out/Low
        let stockLabel, stockBadgeClass;
        if (prod.untracked) {
            stockLabel = 'Stock: ∞';
            stockBadgeClass = 'in-stock';
        } else if (isOut) {
            stockLabel = 'Out of Stock (0)';
            stockBadgeClass = 'out-of-stock';
        } else if (remainingStock <= 5) {
            stockLabel = `Low Stock: ${remainingStock}`;
            stockBadgeClass = 'low-stock';
        } else {
            stockLabel = `Stock: ${remainingStock}`;
            stockBadgeClass = 'in-stock';
        }

        const card = document.createElement("div");
        card.className = `product-card ${isOut ? 'disabled' : ''}`;
        card.style.animationDelay = `${index * 0.05}s`;
        card.innerHTML = `
            <span class="stock-tag ${stockBadgeClass}">${stockLabel}</span>
            ${inCartQty > 0 ? `<div class="cart-qty-badge">${inCartQty}</div>` : ''}
            <div class="product-info-area">
                <h4>${prod.name}</h4>
                <div class="price">₱${prod.price}</div>
            </div>
            <button class="btn-add-item" ${isOut ? 'disabled' : ''}><i class="fa-solid ${isOut ? 'fa-ban' : 'fa-plus'}"></i></button>
        `;

        if (!isOut) card.addEventListener("click", () => addToCart(prod));
        frag.appendChild(card);
    });
    grid.appendChild(frag); // single DOM insertion (batched rendering)
}

function addToCart(prod) {
    const remainingStock = getItemRemainingStock(prod.id);
    if (remainingStock <= 0) return showToast("Item is out of stock!");

    const existing = currentCart.find(c => c.id === prod.id && c.type === 'DINE IN');
    if (existing) existing.qty++;
    else currentCart.push({ id: prod.id, name: prod.name, price: prod.price, qty: 1, type: "DINE IN", note: "" });
    // No triggerPageAnimation here - this is a cart action, not a page switch
    renderCart();
    const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
    const currentSearch = document.getElementById("menuSearchInput")?.value || "";
    renderProducts(activeSubCat, currentSearch);
}

function renderCart() {
    const container = document.getElementById("cartCardsContainer");
    if (!container) return;

    container.innerHTML = "";
    let subtotal = 0;

    const cartFrag = document.createDocumentFragment();
    currentCart.forEach((item, idx) => {
        subtotal += item.price * item.qty;
        const card = document.createElement("div");
        card.className = "cart-item-card";
        card.innerHTML = `
            <div class="cart-item-row1">
                <div class="cart-item-title">
                    <strong>${item.name}</strong>
                    <small>₱${item.price} each</small>
                </div>
                <div class="cart-item-controls">
                    <button class="btn-qty" onclick="changeQty(${idx}, -1)">-</button>
                    <span style="font-size:12px; font-weight:bold;">${item.qty}</span>
                    <button class="btn-qty" onclick="changeQty(${idx}, 1)">+</button>
                    <button class="btn-del-item" onclick="deleteCartItem(${idx})"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
            <div class="cart-item-row2">
                <input type="text" class="cart-item-note" placeholder="Add item note" value="${item.note}" onchange="updateNote(${idx}, this.value)">
                <button class="btn-dine-tag" onclick="toggleType(${idx})">${item.type} ></button>
            </div>
            <div class="item-total-price">₱${Number((item.price * item.qty).toFixed(2))}</div>
        `;
        cartFrag.appendChild(card);
    });
    container.appendChild(cartFrag); // single DOM insertion (batched rendering)

    // Update tax & service charge breakdown using calculateTotals
    const totals = calculateTotals(currentCart, activeDiscountPct || 0);
    const {
        subtotal: sub,
        gross,
        netTax,
        vatAmount,
        serviceCharge,
        totalDue
    } = totals;

    document.getElementById("cartSubtotalVal").textContent = `₱${sub.toFixed(2)}`;
    document.getElementById("cartNetSalesVal").textContent = `₱${netTax.toFixed(2)}`;
    document.getElementById("cartVatVal").textContent = `₱${vatAmount.toFixed(2)}`;
    document.getElementById("cartServiceChargeVal").textContent = `₱${serviceCharge.toFixed(2)}`;
    document.getElementById("cartTotalDueVal").textContent = `₱${totalDue.toFixed(2)}`;
}

function refreshProductsAndCart() {
    // Called from cart actions - do NOT trigger page animation
    renderCart();
    const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
    const currentSearch = document.getElementById("menuSearchInput")?.value || "";
    renderProducts(activeSubCat, currentSearch);
}

function changeQty(idx, delta) {
    const item = currentCart[idx];
    if (delta > 0 && getItemRemainingStock(item.id) <= 0) return showToast("No more stock available!");
    item.qty += delta;
    if (item.qty <= 0) currentCart.splice(idx, 1);
    // No triggerPageAnimation here - this is a cart action, not a page switch
    renderCart();
    const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
    const currentSearch = document.getElementById("menuSearchInput")?.value || "";
    renderProducts(activeSubCat, currentSearch);
}

function deleteCartItem(idx) {
    currentCart.splice(idx, 1);
    // No triggerPageAnimation here - this is a cart action, not a page switch
    renderCart();
    const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
    const currentSearch = document.getElementById("menuSearchInput")?.value || "";
    renderProducts(activeSubCat, currentSearch);
}
function toggleType(idx) {
    currentCart[idx].type = currentCart[idx].type === "DINE IN" ? "TAKE OUT" : "DINE IN";
    // No triggerPageAnimation here - this is a cart action, not a page switch
    renderCart();
}
function updateNote(idx, val) { currentCart[idx].note = val; }

// ==========================================
// TABLES VIEW
// ==========================================

function showTablesView() {
    posTablesView.hidden = false;
    posOrderView.hidden = true;
    triggerPageAnimation(posTablesView);
    renderTablesGrid();
}

function renderTablesGrid() {
    const container = document.getElementById("tablesContainer");
    if (!container) return;

    container.innerHTML = "";
    let avail = 0;
    let pending = 0;
    let occ = 0;

    tablesData.forEach(t => {
        const statusVal = t.status || 'available';

        // Count by status
        if (statusVal === 'occupied') occ++;
        else if (statusVal === 'pending' || statusVal === 'in_progress' || statusVal === 'open') pending++;
        else avail++;

        // Determine CSS class for status color
        // GREEN = Available, YELLOW = Pending/Ongoing Order, RED = Occupied/In Use
        let statusClass = '';
        if (statusVal === 'occupied') {
            statusClass = 'occupied';
        } else if (statusVal === 'pending' || statusVal === 'in_progress' || statusVal === 'open') {
            statusClass = 'pending';
        } else {
            statusClass = 'available';
        }

        const btn = document.createElement("button");
        btn.className = `table-btn ${statusClass}`;
        btn.style.position = 'relative'; // For FIFO badge positioning

        let fifoBadgeHtml = '';
        // Show FIFO badge only for occupied/pending tables (not available)
        // Use ordinal suffix: #1st in queue, #2nd in queue, etc.
        if (t.fifoRank && (statusVal === 'occupied' || statusVal === 'pending' || statusVal === 'in_progress' || statusVal === 'open')) {
            fifoBadgeHtml = `<span class="fifo-badge">${t.fifoRank}</span>`;
        }

        btn.innerHTML = `
            ${fifoBadgeHtml}
            <span class="table-dot"></span>
            <strong>${t.id}</strong>
            <small><i class="fa-solid fa-users"></i> ${t.customers}</small>
        `;
        btn.addEventListener("click", () => onSelectTable(t));
        container.appendChild(btn);
    });

    const availText = document.getElementById("availCountText");
    const pendingText = document.getElementById("pendingCountText");

    if (availText) availText.textContent = `Available ${avail}`;
    if (pendingText) pendingText.textContent = `Pending ${pending}`;
}

function onSelectTable(tableObj) {
    currentActiveTable = tableObj;

    // YELLOW = Pending: show the pending order modal (Process Payment / Add More Items)
    if (tableObj.status === "pending" || tableObj.status === "in_progress" || tableObj.status === "open") {
        // Load the order for this table and show it
        loadTableOrder(tableObj).then(orderData => {
            currentCart = JSON.parse(JSON.stringify(orderData.cart || []));
            currentActiveTable.order_id = orderData.order_id;
            if (tableObj.cart) tableObj.cart = currentCart;
            openOccupiedTableModal(tableObj);
        }).catch(() => {
            // If no order found, allow creating new one
            showToast("No active order found for this table.");
        });
    }
    // GREEN = Available: allow customer count selection for new order
    else {
        const custTitle = document.getElementById("custModalTableTitle");
        const custInput = document.getElementById("custCountInput");
        if (custTitle) custTitle.textContent = tableObj.id;
        if (custInput) custInput.value = tableObj.customers;
        custCountModal.classList.add("show");
    }
}

async function loadTableOrder(tableObj) {
    try {
        const result = await api.getOrders({
            table_id: tableObj.dining_table_id,
            status: 'pending'
        });
        if (result.ok && result.data?.orders?.length > 0) {
            const order = result.data.orders[0];
            const cart = order.items?.map(i => ({
                id: i.item_id,
                name: i.item_name,
                price: parseFloat(i.price_snapshot || i.price || 0),
                qty: i.quantity,
                type: 'DINE IN',
                note: ''
            })) || [];

            // Populate per-table saved item memory for delta stock tracking
            // { menu_item_id: saved_qty }
            const savedItems = {};
            order.items?.forEach(item => {
                if (item.item_id && item.quantity) {
                    savedItems[item.item_id] = item.quantity;
                }
            });
            savedTableItems[tableObj.dining_table_id] = savedItems;

            // IMPORTANT: Sync guest_count from the order (persisted in orders.guest_count)
            // This ensures the modal and table card show the exact saved guest count
            if (order.guest_count) {
                tableObj.customers = order.guest_count;
            }

            order.cart = cart;
            return order;
        }
        // No existing order - clear any saved memory
        delete savedTableItems[tableObj.dining_table_id];
        return { cart: [] };
    } catch (e) {
        return { cart: [] };
    }
}

function openOccupiedTableModal(tableObj) {
    const occTitle = document.getElementById("occModalTableName");
    const occGuests = document.getElementById("occModalGuests");
    const occQueueBadge = document.querySelector("#occupiedTableModal .queue-badge");
    if (occTitle) occTitle.textContent = tableObj.id;
    if (occGuests) occGuests.textContent = `${tableObj.customers} guests`;

    // Render dynamic FIFO badge (e.g., "#1st in queue", "#2nd in queue")
    if (occQueueBadge && tableObj.fifoRank) {
        occQueueBadge.textContent = `#${ordinalSuffix(tableObj.fifoRank)} in queue`;
    } else if (occQueueBadge) {
        occQueueBadge.textContent = '';
    }

    const container = document.getElementById("occItemsContainer");
    if (!container) return;

    container.innerHTML = "";
    let subtotal = 0;

    tableObj.cart.forEach(item => {
        subtotal += item.price * item.qty;
        const div = document.createElement("div");
        div.className = "occ-item-line";
        div.innerHTML = `<span>${item.name} ×${item.qty}</span><strong>₱${item.price * item.qty}</strong>`;
        container.appendChild(div);
    });

    // Calculate totals using the same formula as POS Order Summary (no discount for saved orders)
    const totals = calculateTotals(tableObj.cart, 0);
    const { subtotal: calcSubtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;

    // Build breakdown HTML matching POS Order Summary styling
    const breakdownHtml = `
        <div class="occ-summary-row">
            <span>Subtotal</span>
            <strong>₱${calcSubtotal.toFixed(2)}</strong>
        </div>
        ${discountAmount > 0 ? `
        <div class="occ-summary-row" style="color:#2e633d;">
            <span>Less: Discount</span>
            <strong>-₱${discountAmount.toFixed(2)}</strong>
        </div>` : ''}
        <div class="occ-summary-divider"></div>
        <div class="occ-summary-row">
            <span>Net Sales</span>
            <strong>₱${netTax.toFixed(2)}</strong>
        </div>
        <div class="occ-summary-row">
            <span>12% VAT</span>
            <strong>₱${vatAmount.toFixed(2)}</strong>
        </div>
        <div class="occ-summary-row">
            <span>Service Charge (6%)</span>
            <strong>₱${serviceCharge.toFixed(2)}</strong>
        </div>
        <div class="occ-summary-divider"></div>
        <div class="occ-subtotal-line">
            <strong>Total Amount Due</strong>
            <span class="val">₱${totalDue.toFixed(2)}</span>
        </div>
    `;

    // Insert breakdown after the items container, before actions
    const orderBox = container.parentElement;
    if (orderBox) {
        // Remove any existing breakdown
        const existingBreakdown = orderBox.querySelector('.occ-breakdown');
        if (existingBreakdown) existingBreakdown.remove();

        // Create breakdown container
        const breakdownDiv = document.createElement('div');
        breakdownDiv.className = 'occ-breakdown';
        breakdownDiv.innerHTML = breakdownHtml;
        // Insert after occ-order-box content, before ordered-by-text and actions
        const orderedByText = orderBox.querySelector('.ordered-by-text');
        if (orderedByText) {
            orderBox.insertBefore(breakdownDiv, orderedByText);
        } else {
            orderBox.appendChild(breakdownDiv);
        }
    }

    occupiedTableModal.classList.add("show");
}

// ==========================================
// CASH FLOW UI
// ==========================================

// Render shift history rows from MySQL into the Cash Flow history table
async function renderShiftHistory() {
    const tbody = document.getElementById("cfHistoryTbody");
    if (!tbody) return;

    try {
        const result = await api.getShiftHistory(20);
        if (!result.ok || !result.data?.shifts) return;

        const shifts = result.data.shifts;
        if (shifts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="12" class="empty-td">No completed shifts yet.</td></tr>';
            return;
        }

        tbody.innerHTML = shifts.map(s => {
            const opened = s.opened_at ? new Date(s.opened_at.replace(" ", "T")) : null;
            const closed = s.closed_at ? new Date(s.closed_at.replace(" ", "T")) : null;
            const dateStr = opened ? opened.toISOString().split("T")[0] : "";
            const timeRange = (opened && closed)
                ? `${String(opened.getHours()).padStart(2, "0")}:${String(opened.getMinutes()).padStart(2, "0")}-${String(closed.getHours()).padStart(2, "0")}:${String(closed.getMinutes()).padStart(2, "0")}`
                : (opened ? `${String(opened.getHours()).padStart(2, "0")}:${String(opened.getMinutes()).padStart(2, "0")} - open` : "");
            const cashier = s.username || [s.first_name, s.last_name].filter(Boolean).join(" ") || "Cashier";
            const variance = parseFloat(s.variance) || 0;
            const varianceColor = variance < 0 ? "#a83232" : (variance > 0 ? "#1a73e8" : "#2a6341");
            const resultText = variance === 0 ? "Balanced"
                : variance > 0 ? `Over (+₱${variance.toLocaleString()})`
                : `Short (-₱${Math.abs(variance).toLocaleString()})`;
            return `<tr>
                <td>${dateStr}</td>
                <td>${cashier}</td>
                <td>${timeRange}</td>
                <td>₱${(parseFloat(s.opening_cash) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.cash_sales) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.cash_in) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.cash_out) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.refunds) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.expected_cash) || 0).toLocaleString()}</td>
                <td>₱${(parseFloat(s.actual_cash) || 0).toLocaleString()}</td>
                <td style="color:${varianceColor}; font-weight:700;">${variance > 0 ? "+" : ""}₱${variance.toLocaleString()}</td>
                <td><strong style="color:${varianceColor}">${resultText}</strong></td>
            </tr>`;
        }).join("");
    } catch (e) {
        console.warn('Shift history load failed:', e.message);
    }
}

function renderCashFlowUI() {
    // Expected Cash = Opening Cash + Cash Sales + Other Cash In - Cash Out - Refunds
    // Opening/Beginning Cash is NEVER subtracted — it is the base of the formula.
    // Floor the result at 0 only for display of components; the raw sum is kept.
    const expected = Math.round((cashFlowData.openingCash + cashFlowData.cashSales + cashFlowData.cashIn - (cashFlowData.cashOut + cashFlowData.refunds)) * 100) / 100;
    const cfOpening = document.getElementById("cfOpeningVal");
    const cfSales = document.getElementById("cfSalesVal");
    const cfCashIn = document.getElementById("cfCashInVal");
    const cfCashOut = document.getElementById("cfCashOutVal");
    const cfExpected = document.getElementById("cfExpectedVal");

    if (cfOpening) cfOpening.textContent = `₱${cashFlowData.openingCash.toLocaleString()}`;
    if (cfSales) cfSales.textContent = `₱${cashFlowData.cashSales.toLocaleString()}`;
    if (cfCashIn) cfCashIn.textContent = `₱${cashFlowData.cashIn.toLocaleString()}`;
    if (cfCashOut) cfCashOut.textContent = `₱${(cashFlowData.cashOut + cashFlowData.refunds).toLocaleString()}`;
    if (cfExpected) cfExpected.textContent = `₱${expected.toLocaleString()}`;
}

// ==========================================
// MENU MANAGEMENT RENDERING
// ==========================================

function renderMenuMgmtProducts(catFilter = "All", searchQuery = "") {
    const grid = document.getElementById("menuMgmtProductsGrid");
    if (!grid) return;
    grid.innerHTML = "";

    // Get active top category (All | Kitchen | Cake & Pastry | Beverage)
    const activeTopCat = document.querySelector("#menuMgmtContainer .pos-top-categories .top-cat-btn.active")?.dataset.cat || "All";

    let items = MASTER_MENU_ITEMS;
    // First filter by top category
    if (activeTopCat !== "All") items = items.filter(i => i.category === activeTopCat);
    // Then filter by sub-category
    if (catFilter !== "All") items = items.filter(i => canonicalSubCategory(i.subCategory) === catFilter);
    if (searchQuery.trim() !== "") {
        items = items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (items.length === 0) {
        grid.innerHTML = `
            <div class="empty-menu-state" style="grid-column: 1/-1;">
                <i class="fa-solid fa-basket-shopping"></i>
                <p>No menu items found</p>
                <small>Try selecting another category or search term.</small>
            </div>
        `;
        return;
    }

    items.forEach((prod, index) => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.style.cursor = "default";
        card.style.animationDelay = `${index * 0.05}s`;
        card.innerHTML = `
            <span class="stock-tag">Available</span>
            <div class="product-info-area">
                <h4>${prod.name}</h4>
                <div class="price">₱${prod.price}</div>
            </div>
            <button class="btn-add-item" style="visibility:hidden;"><i class="fa-solid fa-plus"></i></button>
        `;
        grid.appendChild(card);
    });
}

// ==========================================
// ORDERS REPORT RENDERING
// ==========================================

// Currently selected receipt in Order Reports (order object reference)
let selectedReportOrder = null;

function renderOrdersReportGrid() {
    const grid = document.getElementById("ordersReportGrid");
    if (!grid) return;
    grid.innerHTML = "";

    // Reset selection when the list is (re)rendered
    selectedReportOrder = null;
    hideReceiptPreview();

    if (completedOrdersList.length === 0) {
        grid.style.gridTemplateColumns = "1fr";
        grid.innerHTML = `
            <div class="empty-menu-state" style="padding: 100px 0;">
                <i class="fa-solid fa-receipt" style="font-size: 48px; color: #a4b0a6; margin-bottom: 14px;"></i>
                <p style="font-size:16px; font-weight:700; color:#354a40;">No orders recorded for this date yet.</p>
                <small style="color:#7f8981; margin-top:4px;">Completed sales from the Point of Sale will automatically appear here.</small>
            </div>
        `;
        return;
    }

    grid.style.gridTemplateColumns = "repeat(5, 1fr)";
    completedOrdersList.forEach((order) => {
        const card = document.createElement("div");
        card.className = "mini-receipt-card";
        card.dataset.txnId = order.txnId;
        card.innerHTML = `
            <button class="mini-receipt-close"><i class="fa-solid fa-xmark"></i></button>
            <div class="mini-receipt-header">
                <span><i class="fa-solid fa-money-bill-wave"></i> ${order.paymentMethod} Payment</span>
                <span>₱${order.total.toFixed(2)}</span>
            </div>
            <div class="mini-receipt-body">
                <div class="brand-title">Café Agapita</div>
                <div class="brand-sub">KM 48 Emilio Aguinaldo Highway Corner Balubad Road, Lalaan I, Silang, Cavite</div>
                <div class="mini-receipt-row"><span>Cashier: ${order.cashier}</span><span>${order.dateTime}</span></div>
                <div class="mini-receipt-row"><span>Order Type: ${order.orderType}</span><span>Table: ${order.table}</span></div>
                <div class="mini-receipt-row" style="margin-bottom:6px;"><span>Customers: ${order.customers}</span><span>ID: ${order.txnId}</span></div>
                <div style="border-top:1px dashed #ddd; padding-top:4px; margin-top:4px;">
                    <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:9px;"><span>Item</span><span>Subtotal</span></div>
                    ${order.items.map(i => `<div style="display:flex; justify-content:space-between;"><span>${i.name} (${i.qty})</span><span>₱${(i.price * i.qty).toFixed(2)}</span></div>`).join('')}
                </div>
                <div style="border-top:1px solid #ddd; margin-top:6px; padding-top:4px;">
                    <div style="display:flex; justify-content:space-between;"><span>Subtotal</span><span>₱${order.subtotal.toFixed(2)}</span></div>
                    <div style="display:flex; justify-content:space-between; font-weight:800; color:#2b1d16; font-size:11px;"><span>Total</span><span>₱${order.total.toFixed(2)}</span></div>
                </div>
                ${order.paymentMethod === 'Cash' ? `
                <div style="background:#e2ede6; border-radius:4px; padding:4px; margin-top:6px;">
                    <div style="display:flex; justify-content:space-between; color:#2e633d;"><span>Amount Received</span><span>₱${(order.amountReceived || 0).toFixed(2)}</span></div>
                    <div style="display:flex; justify-content:space-between; color:#2e633d; font-weight:bold;"><span>Change</span><span>₱${(order.change || 0).toFixed(2)}</span></div>
                </div>` : ''}
            </div>
        `;
        card.addEventListener("click", () => selectReportReceipt(order, card));
        // Double-click (or the panel's View Details button) opens the full
        // Detailed Receipt modal — parity with the reference POS behavior
        card.addEventListener("dblclick", () => openDetailedReceiptModal(order));
        grid.appendChild(card);
    });
}

// Clicking a receipt selects it (highlight) and shows its full receipt
// preview underneath the grid.
async function selectReportReceipt(order, card) {
    // Highlight the clicked card, clear the rest
    document.querySelectorAll("#ordersReportGrid .mini-receipt-card.selected")
        .forEach(el => el.classList.remove("selected"));
    if (card) card.classList.add("selected");

    // For past orders, we need to fetch the complete receipt data
    // Use the order_id we stored for lookup
    let orderWithReceipt = order;
    const orderId = order.order_id;

    // If we don't have receipt data or items from the initial load, fetch it
    if (orderId && (!order.receipt || (order.items && order.items.length === 0 && order.amountReceived === undefined))) {
        try {
            const receiptResult = await api.getReceipt(orderId);
            if (receiptResult.ok && receiptResult.data) {
                orderWithReceipt = {
                    ...order,
                    order_id: orderId,
                    receipt: receiptResult.data.receipt || {},
                    items: receiptResult.data.items?.map(item => ({
                        id: item.item_id,
                        name: item.item_name_snapshot || '',
                        price: parseFloat(item.price_snapshot || 0),
                        qty: item.quantity,
                        type: 'DINE IN',
                        note: ''
                    })) || [],
                    amountReceived: parseFloat(receiptResult.data.amount_tendered ?? order.amountReceived ?? 0),
                    change: parseFloat(receiptResult.data.change_amount ?? 0)
                };
            }
        } catch (e) {
            console.warn('Failed to fetch receipt details:', e);
            // Fall back to the order we have
        }
    }

    selectedReportOrder = orderWithReceipt;

    const panel = document.getElementById("receiptPreviewPanel");
    const sub = document.getElementById("receiptPreviewSub");
    const paper = document.getElementById("receiptPreviewPaper");
    if (!panel || !paper) return;

    panel.hidden = false;
    if (sub) sub.textContent = `Receipt ${orderWithReceipt.txnId} · ${orderWithReceipt.dateTime}`;

    paper.innerHTML = buildReceiptPaperHTML(orderWithReceipt);
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });

    // (Re)bind the View Details button for this order
    const viewDetailsBtn = document.getElementById("btnViewReceiptDetails");
    if (viewDetailsBtn) {
        viewDetailsBtn.onclick = () => openDetailedReceiptModal(orderWithReceipt);
    }
}

function hideReceiptPreview() {
    const panel = document.getElementById("receiptPreviewPanel");
    if (panel) panel.hidden = true;
}

// Receipt Preview Modal (shown immediately after Complete Sale succeeds)
function showReceiptPreviewModal(order) {
    const modal = document.getElementById("receiptPreviewModal");
    const paper = document.getElementById("receiptPreviewModalPaper");
    if (!modal || !paper) return;

    paper.innerHTML = buildReceiptPaperHTML(order);
    modal.classList.add("show");

    // Bind print and close buttons
    const printBtn = document.getElementById("btnPrintReceiptPreview");
    const closeBtn = document.getElementById("btnCloseReceiptPreviewModal");
    const doneBtn = document.getElementById("btnCloseReceiptPreviewDone");

    if (printBtn) {
        printBtn.onclick = () => printSelectedReceipt(order);
    }
    const closeModal = () => modal.classList.remove("show");
    if (closeBtn) closeBtn.onclick = closeModal;
    if (doneBtn) doneBtn.onclick = closeModal;

    // Close on backdrop click
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
    // Close on Escape
    const escHandler = (e) => { if (e.key === "Escape" && modal.classList.contains("show")) { closeModal(); document.removeEventListener("keydown", escHandler); } };
    document.addEventListener("keydown", escHandler);
}

// Shared receipt markup used by BOTH the on-page preview and the print window,
// so what you see is exactly what prints.
function buildReceiptPaperHTML(order) {
    const esc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const rows = (order.items || []).map(i =>
        `<div class="rp-row"><span>${esc(i.name)} (${i.qty})</span><span>₱${(i.price * i.qty).toFixed(2)}</span></div>`
    ).join("");

    const cashBox = order.paymentMethod === 'Cash' ? `
        <div class="rp-cashbox">
            <div class="rp-row"><span>Amount Received</span><span>₱${(order.amountReceived || 0).toFixed(2)}</span></div>
            <div class="rp-row" style="font-weight:bold;"><span>Change</span><span>₱${(order.change || 0).toFixed(2)}</span></div>
        </div>` : '';

    // Use tax/service charge breakdown if available, otherwise fall back to legacy format
    const subtotal = order.subtotal || 0;
    const discountAmount = order.discountAmount || 0;
    const netTax = order.netTax || 0;
    const vatAmount = order.vatAmount || 0;
    const serviceCharge = order.serviceCharge || 0;
    const total = order.total || 0;

    const hasBreakdown = netTax > 0 || vatAmount > 0 || serviceCharge > 0;

    // Build discount detail lines for Senior/PWD
    let discountDetailHtml = '';
    if (discountAmount > 0 && order.discountType && (order.discountType === 'Senior Citizen' || order.discountType === 'PWD')) {
        const d = order.activeDiscountDetails || order.discountDetails;
        if (d && (d.name || d.card)) {
            discountDetailHtml = `
                <div class="rp-row" style="font-size:10px; color:#555; margin-top:2px;"><span>${esc(order.discountType)} ID:</span><span>${esc(d.card)}</span></div>
                <div class="rp-row" style="font-size:10px; color:#555;"><span>Name:</span><span>${esc(d.name)}</span></div>
            `;
        }
    }

    let totalsHtml = '';
    if (hasBreakdown) {
        totalsHtml = `
            <div class="rp-row"><span>Subtotal</span><span>₱${subtotal.toFixed(2)}</span></div>
            ${discountAmount > 0 ? `<div class="rp-row" style="color:#2e633d;"><span>Discount (${esc(order.discountType || 'Custom')} ${(order.activeDiscountPct || 0)}%)</span><span>-₱${discountAmount.toFixed(2)}</span></div>` : ''}
            ${discountDetailHtml}
            <div class="rp-row" style="border-top:1px dashed #ddd; margin-top:4px; padding-top:4px;"><span>Net Sales (Net of VAT)</span><span>₱${netTax.toFixed(2)}</span></div>
            <div class="rp-row"><span>12% VAT</span><span>₱${vatAmount.toFixed(2)}</span></div>
            <div class="rp-row"><span>Service Charge (6%)</span><span>₱${serviceCharge.toFixed(2)}</span></div>
            <div class="rp-row" style="border-top:1px solid #ddd; margin-top:4px; padding-top:4px; font-weight:800; font-size:14px;"><span>Total Amount Due</span><span>₱${total.toFixed(2)}</span></div>
        `;
    } else {
        totalsHtml = `
            <div class="rp-row"><span>Subtotal</span><span>₱${subtotal.toFixed(2)}</span></div>
            <div class="rp-row" style="font-weight:800; font-size:14px;"><span>Total</span><span>₱${total.toFixed(2)}</span></div>
        `;
    }

    return `
        <div class="rp-brand">Café Agapita</div>
        <div class="rp-brand-sub">KM 48 Emilio Aguinaldo Highway Corner Balubad Road,<br>Lalaan I, Silang, Cavite</div>
        <div class="rp-row"><span>Cashier: ${esc(order.cashier)}</span><span>${esc(order.dateTime)}</span></div>
        <div class="rp-row"><span>Order Type: ${esc(order.orderType)}</span><span>Table: ${esc(order.table)}</span></div>
        <div class="rp-row" style="margin-bottom:6px;"><span>Customers: ${esc(order.customers)}</span><span>ID: ${esc(order.txnId)}</span></div>
        <div class="rp-items">
            <div class="rp-row" style="font-weight:bold;"><span>Item</span><span>Subtotal</span></div>
            ${rows}
        </div>
        <div class="rp-totals">
            ${totalsHtml}
        </div>
        ${cashBox}
    `;
}

// Print ONLY the selected receipt via an isolated print window containing
// just that receipt's markup — window.print() on the main page is never used
// for receipts.
function printSelectedReceipt(order) {
    if (!order) {
        showToast("Select a receipt first, then press Print.");
        return;
    }

    const printWindow = window.open("", "_blank", "width=420,height=640");
    if (!printWindow) {
        showToast("Popup blocked — allow popups to print receipts.");
        return;
    }

    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Receipt ${order.txnId}</title>
    <style>
        @page { margin: 10mm; }
        body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #222; margin: 0; padding: 0; }
        .rp-brand { text-align: center; font-family: Georgia, 'Times New Roman', serif; font-weight: bold; font-size: 18px; color: #2b1d16; }
        .rp-brand-sub { text-align: center; font-size: 10px; color: #555; margin-bottom: 12px; }
        .rp-row { display: flex; justify-content: space-between; margin-bottom: 2px; }
        .rp-items { border-top: 1px dashed #999; margin-top: 10px; padding-top: 8px; }
        .rp-totals { border-top: 1px solid #999; margin-top: 10px; padding-top: 8px; }
        .rp-cashbox { background: #f0f0f0; border-radius: 4px; padding: 8px 10px; margin-top: 10px; }
    </style>
</head>
<body>
    ${buildReceiptPaperHTML(order)}
</body>
</html>`);
    printWindow.document.close();

    // Wait for the document to finish writing/rendering before printing
    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };
    // Fallback for browsers where onload may have fired before assignment
    setTimeout(() => {
        try {
            printWindow.focus();
            printWindow.print();
        } catch (e) { /* window already printed or closed */ }
    }, 400);
}

function openDetailedReceiptModal(order) {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    set("detModalPayMethod", `${order.paymentMethod} Payment`);
    set("detModalTopTotal", `₱${order.total.toFixed(2)}`);
    set("detModalCashier", order.cashier);
    set("detModalDateTime", order.dateTime);
    set("detModalOrderType", order.orderType);
    set("detModalTable", order.table);
    set("detModalCustomers", order.customers);
    set("detModalTxnId", order.txnId);

    const listContainer = document.getElementById("detModalItemsList");
    if (listContainer) {
        listContainer.innerHTML = "";
        order.items.forEach(i => {
            const row = document.createElement("div");
            row.style.cssText = "display:flex; justify-content:space-between; margin-bottom:6px; align-items:center;";
            row.innerHTML = `<span>${i.name}</span><div style="display:flex; gap:22px;"><span>${i.qty}</span><span>₱${i.price.toFixed(2)}</span><span>₱${(i.price * i.qty).toFixed(2)}</span></div>`;
            listContainer.appendChild(row);
        });
    }

    // Use tax/service charge breakdown if available
    const subtotal = order.subtotal || 0;
    const discountAmount = order.discountAmount || 0;
    const netTax = order.netTax || 0;
    const vatAmount = order.vatAmount || 0;
    const serviceCharge = order.serviceCharge || 0;
    const total = order.total || 0;

    const hasBreakdown = netTax > 0 || vatAmount > 0 || serviceCharge > 0;

    if (hasBreakdown) {
        // Update the modal to show breakdown
        const subEl = document.getElementById("detModalSubtotal");
        if (subEl) subEl.textContent = `₱${subtotal.toFixed(2)}`;

        // Add discount row if needed
        let discRow = document.getElementById("detModalDiscountRow");
        if (discountAmount > 0) {
            if (!discRow) {
                discRow = document.createElement("div");
                discRow.id = "detModalDiscountRow";
                discRow.style.cssText = "display:flex; justify-content:space-between; margin-bottom:4px; color:#2e633d;";
                discRow.innerHTML = `<span>Discount (${order.discountType || 'Custom'} ${order.activeDiscountPct || 0}%)</span><strong>-₱${discountAmount.toFixed(2)}</strong>`;
                subEl.parentElement.insertBefore(discRow, subEl.nextSibling);
            } else {
                discRow.innerHTML = `<span>Discount (${order.discountType || 'Custom'} ${order.activeDiscountPct || 0}%)</span><strong>-₱${discountAmount.toFixed(2)}</strong>`;
                discRow.style.display = "flex";
            }
        } else if (discRow) {
            discRow.style.display = "none";
        }

        // Add Net Sales row
        let netTaxRow = document.getElementById("detModalNetTaxRow");
        if (!netTaxRow) {
            netTaxRow = document.createElement("div");
            netTaxRow.id = "detModalNetTaxRow";
            netTaxRow.style.cssText = "display:flex; justify-content:space-between; margin-bottom:4px; border-top:1px dashed #ddd; padding-top:4px;";
            netTaxRow.innerHTML = `<span>Net Sales (Net of VAT)</span><strong>₱${netTax.toFixed(2)}</strong>`;
            const insertAfter = discRow && discountAmount > 0 ? discRow : subEl;
            insertAfter.parentElement.insertBefore(netTaxRow, insertAfter.nextSibling);
        } else {
            netTaxRow.innerHTML = `<span>Net Sales (Net of VAT)</span><strong>₱${netTax.toFixed(2)}</strong>`;
        }

        // Add VAT row
        let vatRow = document.getElementById("detModalVatRow");
        if (!vatRow) {
            vatRow = document.createElement("div");
            vatRow.id = "detModalVatRow";
            vatRow.style.cssText = "display:flex; justify-content:space-between; margin-bottom:4px;";
            vatRow.innerHTML = `<span>12% VAT</span><strong>₱${vatAmount.toFixed(2)}</strong>`;
            netTaxRow.parentElement.insertBefore(vatRow, netTaxRow.nextSibling);
        } else {
            vatRow.innerHTML = `<span>12% VAT</span><strong>₱${vatAmount.toFixed(2)}</strong>`;
        }

        // Add Service Charge row
        let scRow = document.getElementById("detModalServiceChargeRow");
        if (!scRow) {
            scRow = document.createElement("div");
            scRow.id = "detModalServiceChargeRow";
            scRow.style.cssText = "display:flex; justify-content:space-between; margin-bottom:4px;";
            scRow.innerHTML = `<span>Service Charge (6%)</span><strong>₱${serviceCharge.toFixed(2)}</strong>`;
            vatRow.parentElement.insertBefore(scRow, vatRow.nextSibling);
        } else {
            scRow.innerHTML = `<span>Service Charge (6%)</span><strong>₱${serviceCharge.toFixed(2)}</strong>`;
        }

        // Update total
        const totalEl = document.getElementById("detModalTotal");
        if (totalEl) totalEl.textContent = `₱${total.toFixed(2)}`;
    } else {
        // Legacy format
        set("detModalSubtotal", `₱${subtotal.toFixed(2)}`);
        set("detModalTotal", `₱${total.toFixed(2)}`);

        // Hide breakdown rows if they exist
        ['detModalDiscountRow', 'detModalNetTaxRow', 'detModalVatRow', 'detModalServiceChargeRow'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    }

    const cashBox = document.getElementById("detModalCashBox");
    if (cashBox) {
        if (order.paymentMethod === 'Cash') {
            cashBox.style.display = "block";
            set("detModalReceived", `₱${(order.amountReceived || 0).toFixed(2)}`);
            set("detModalChange", `₱${(order.change || 0).toFixed(2)}`);
        } else {
            cashBox.style.display = "none";
        }
    }

    if (detailedReceiptModal) detailedReceiptModal.classList.add("show");
}

// ==========================================
// DISCOUNT REPORT (live MySQL: discounts table + receipts)
// ==========================================
async function showDiscountReport() {
    const content = document.getElementById("discountReportContent");
    if (!content || !discountReportModal) return;

    content.innerHTML = '<div style="text-align:center; padding:30px; color:#616c64;">Loading discount data...</div>';
    discountReportModal.classList.add("show");

    // Load configured discounts and today's discounted receipts from MySQL
    const today = new Date().toISOString().split('T')[0];
    const [discResult, ordersResult] = await Promise.allSettled([
        api.getDiscounts(),
        api.getOrders({ status: 'completed', date: today, per_page: 100 })
    ]);

    const discounts = (discResult.status === 'fulfilled' && discResult.value.ok && discResult.value.data?.discounts)
        ? discResult.value.data.discounts : [];

    // Discounted order totals: receipts carry discount_amount per order
    const discountedOrders = [];
    let totalDiscounts = 0;
    if (ordersResult.status === 'fulfilled' && ordersResult.value.ok && ordersResult.value.data?.orders) {
        for (const order of ordersResult.value.data.orders) {
            try {
                const receiptResult = await api.getReceipt(order.order_id);
                const disc = receiptResult.ok && receiptResult.data ? (Number(receiptResult.data.discount_amount) || 0) : 0;
                if (disc > 0) {
                    discountedOrders.push({
                        receipt: receiptResult.data.receipt_number || order.order_number,
                        time: order.closed_at || order.created_at,
                        subtotal: Number(order.subtotal) || 0,
                        discount: disc,
                        total: Number(order.total_amount) || 0
                    });
                    totalDiscounts += disc;
                }
            } catch (e) {
                // Receipt fetch is optional — skip orders without one
            }
        }
    }

    const pctLabel = d => (Number(d.discount_percentage) || 0).toFixed(0) + "%";

    let html = `
        <div style="font-family:'Playfair Display', serif; font-size:18px; font-weight:700; color:#2d1c13; margin-bottom:15px;">Today's Discount Summary</div>
        <div style="display:flex; gap:15px; justify-content:center; margin-bottom:15px;">
            <div style="text-align:center;">
                <div style="font-size:14px; color:#616c64;">Total Discounts Given Today</div>
                <div style="font-size:22px; font-weight:700; color:#2b1d16;">₱${totalDiscounts.toFixed(2)}</div>
                <div style="font-size:11px; color:#7f8981;">${discountedOrders.length} discounted transaction${discountedOrders.length === 1 ? "" : "s"}</div>
            </div>
        </div>
        <div style="font-size:13px; color:#555; margin-bottom:6px;">Configured Discount Types (MySQL: discounts):</div>
        <div style="display:flex; flex-direction:column; gap:8px;">
            ${discounts.length === 0 ? '<div style="font-size:12px; color:#7f8981;">No discount types configured.</div>' :
            discounts.map(d => `
            <div style="display:flex; justify-content:space-between; font-size:12px; background:#f7f3ed; border-radius:6px; padding:6px 10px;">
                <span><i class="fa-solid fa-percent" style="color:#c93b2b; margin-right:6px;"></i>${d.discount_name}</span>
                <span style="font-weight:700;">${pctLabel(d)} off · ${Number(d.is_active) === 1 ? "Active" : "Inactive"}</span>
            </div>`).join("")}
        </div>
        <div style="font-size:13px; color:#555; margin:14px 0 6px;">Discounted Orders Today (MySQL: receipts.discount_amount):</div>
        <div style="max-height:180px; overflow-y:auto;">
            ${discountedOrders.length === 0 ? '<div style="font-size:12px; color:#7f8981;">No discounted orders recorded today.</div>' :
            discountedOrders.map(o => `
            <div style="display:flex; justify-content:space-between; font-size:12px; border-bottom:1px dashed #ddd; padding:5px 2px;">
                <span>${o.receipt} · ${o.time ? new Date(o.time.replace(" ", "T")).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", hour12: true }) : ""}</span>
                <span>Sub ₱${o.subtotal.toFixed(2)} − <strong style="color:#2a6341;">₱${o.discount.toFixed(2)}</strong> = ₱${o.total.toFixed(2)}</span>
            </div>`).join("")}
        </div>
        <div style="margin-top:20px; text-align:center;">
            <button class="btn-cancel-discount" id="btnCloseDiscountReport" style="padding:8px 24px; font-size:13px;">Close</button>
        </div>
    `;
    content.innerHTML = html;

    // Add close handler
    setTimeout(() => {
        const closeBtn = document.getElementById("btnCloseDiscountReport");
        if (closeBtn) {
            closeBtn.onclick = () => {
                discountReportModal.classList.remove("show");
            };
        }
        discountReportModal.onclick = (e) => {
            if (e.target === discountReportModal) {
                discountReportModal.classList.remove("show");
            }
        };
    }, 100);
}

// ==========================================
// MODAL HANDLERS
// ==========================================

async function openOrderSection() {
    posTablesView.hidden = true;
    posOrderView.hidden = false;
    triggerPageAnimation(posOrderView);

    const tableTitle = document.getElementById("currentSelectedTableTitle");
    const custCount = document.getElementById("cartCustCount");
    if (tableTitle && currentActiveTable) tableTitle.textContent = `${currentActiveTable.id} - Order`;
    if (custCount && currentActiveTable) custCount.textContent = currentActiveTable.customers;

    // Force fresh menu load for live stock before rendering products
    await loadMenuItems();

    const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
    const currentSearch = document.getElementById("menuSearchInput").value;
    renderProducts(activeSubCat, currentSearch);
    renderCart();
}

// Modal open/close helpers
function openModal(modal) {
    if (modal) modal.classList.add("show");
}

function closeModal(modal) {
    if (modal) modal.classList.remove("show");
}

// ==========================================
// PAYMENT FLOW
// ==========================================

function updatePaymentDetailsUI() {
    const titleEl = document.getElementById("activeMethodTitle");
    const subEl = document.getElementById("activeMethodSub");
    const iconEl = document.getElementById("activeMethodIcon");

    const traceBox = document.getElementById("traceInputContainer");
    const cashBox = document.getElementById("cashInputContainer");
    const traceInputEl = document.getElementById("traceNumberInput");
    const hintTextEl = document.getElementById("transHintText");
    const subDetailEl = document.getElementById("transSubDetailText");

    if (titleEl) titleEl.textContent = selectedPaymentMethod;

    if (selectedPaymentMethod === "Cash") {
        if (subEl) subEl.textContent = "Cash drawer";
        if (iconEl) iconEl.className = "fa-solid fa-money-bill-wave";
        if (traceBox) traceBox.style.display = "none";
        if (cashBox) cashBox.style.display = "block";
        if (subDetailEl) subDetailEl.textContent = "Enter the cash received from the customer.";
        if (hintTextEl) hintTextEl.textContent = "Cash payment processed through cash drawer.";
    } else if (selectedPaymentMethod === "Card") {
        if (subEl) subEl.textContent = "Terminal payment";
        if (iconEl) iconEl.className = "fa-regular fa-credit-card";
        if (traceBox) traceBox.style.display = "block";
        if (cashBox) cashBox.style.display = "none";
        const traceLabel = document.getElementById("lblTraceTitle");
        if (traceLabel) traceLabel.textContent = "Trace Number *";
        if (traceInputEl) traceInputEl.placeholder = "Enter terminal trace number";
        if (subDetailEl) subDetailEl.textContent = "Record the reference from the terminal or payment app.";
        if (hintTextEl) hintTextEl.textContent = "Only the transaction reference is recorded. No card or account details are stored.";
    } else {
        if (subEl) subEl.textContent = "GCash or Maya";
        if (iconEl) iconEl.className = "fa-solid fa-wallet";
        if (traceBox) traceBox.style.display = "block";
        if (cashBox) cashBox.style.display = "none";
        const traceLabel = document.getElementById("lblTraceTitle");
        if (traceLabel) traceLabel.textContent = "Trace Number *";
        if (traceInputEl) traceInputEl.placeholder = "Enter e-wallet reference number";
        if (subDetailEl) subDetailEl.textContent = "Record the reference from the terminal or payment app.";
        if (hintTextEl) hintTextEl.textContent = "Only the transaction reference is recorded. No card or account details are stored.";
    }

    const selectTypeBtn = document.getElementById("btnOpenDiscountTypesModal");
    const defaultDiscView = document.getElementById("defaultDiscountSectionView");
    const appliedDiscBanner = document.getElementById("appliedDiscountSuccessBanner");

    if (activeDiscountType === "PWD" || activeDiscountType === "Senior Citizen") {
        if (selectTypeBtn) selectTypeBtn.textContent = "Change Type";
        if (defaultDiscView) defaultDiscView.style.display = "none";
        if (appliedDiscBanner) appliedDiscBanner.style.display = "flex";
        const discTitle = document.getElementById("appliedDiscTitle");
        const discSub = document.getElementById("appliedDiscSubtitle");
        if (discTitle) discTitle.textContent = `${activeDiscountType} Details Added`;
        if (discSub && activeDiscountDetails) discSub.textContent = `${activeDiscountDetails.name || 'dd'} · ${activeDiscountDetails.card || 'ddd'}`;
        else if (discSub) discSub.textContent = "dd · ddd";
    } else {
        if (selectTypeBtn) selectTypeBtn.textContent = "Select Type";
        if (defaultDiscView) defaultDiscView.style.display = "block";
        if (appliedDiscBanner) appliedDiscBanner.style.display = "none";
    }

    // Use the new tax & service charge calculation
    const totals = calculateTotals(currentCart, activeDiscountPct);
    const { subtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;

    const modalSubtotal = document.getElementById("modalSubtotalVal");
    const modalDiscountRow = document.getElementById("modalDiscountRow");
    const modalDiscountLabel = document.getElementById("modalDiscountLabel");
    const modalDiscountVal = document.getElementById("modalDiscountVal");
    const modalTotalDue = document.getElementById("modalTotalDueVal");
    const btnCompleteSaleText = document.getElementById("btnCompleteSaleText");
    const orderItemsBreakdown = document.getElementById("orderItemsBreakdown");
    const changeDueBox = document.getElementById("changeDueBox");
    const changeDueAmount = document.getElementById("changeDueAmount");

    // Build itemized breakdown
    if (orderItemsBreakdown && currentCart.length > 0) {
        let itemsHtml = '';
        let totalItems = 0;
        currentCart.forEach(item => {
            const itemTotal = item.price * item.qty;
            totalItems += item.qty;
            let details = '';
            if (item.size) details += item.size;
            if (item.addons && item.addons.length > 0) {
                if (details) details += ' + ';
                details += item.addons.map(a => a.name).join(', ');
            }
            itemsHtml += `
                <div class="order-item-line">
                    <div class="order-item-info">
                        <span class="order-item-name">${item.qty} x ${item.name}</span>
                        ${details ? `<span class="order-item-details">${details}</span>` : ''}
                    </div>
                    <span class="order-item-total">₱${itemTotal.toFixed(2)}</span>
                </div>`;
        });
        itemsHtml += `<div class="items-count-row"><span>Items (${totalItems})</span><span></span></div>`;
        orderItemsBreakdown.innerHTML = itemsHtml;
    } else if (orderItemsBreakdown) {
        orderItemsBreakdown.innerHTML = '<div style="text-align:center; color:#6E5D4F; padding:20px; font-size:12px;">No items in order</div>';
    }

    // Update summary values with tax/service charge breakdown
    if (modalSubtotal) modalSubtotal.textContent = `₱${subtotal.toFixed(2)}`;
    if (discountAmount > 0) {
        if (modalDiscountRow) modalDiscountRow.style.display = "flex";
        if (modalDiscountLabel) modalDiscountLabel.textContent = `Discount (${activeDiscountType} ${activeDiscountPct}%)`;
        if (modalDiscountVal) modalDiscountVal.textContent = `-₱${discountAmount.toFixed(2)}`;
    } else {
        if (modalDiscountRow) modalDiscountRow.style.display = "none";
    }

    // Add tax and service charge rows to the order summary
    const summaryContainer = document.querySelector('.order-summary-box');
    if (summaryContainer) {
        // Find or create the tax/service charge rows
        let netTaxRow = document.getElementById("modalNetTaxRow");
        let vatRow = document.getElementById("modalVatRow");
        let serviceChargeRow = document.getElementById("modalServiceChargeRow");

        if (!netTaxRow) {
            // Create the new rows and insert after discount row (or after subtotal if no discount)
            const insertAfter = discountAmount > 0 ? modalDiscountRow : modalSubtotal.parentElement;

            // Net Sales (Net of VAT) row
            netTaxRow = document.createElement("div");
            netTaxRow.id = "modalNetTaxRow";
            netTaxRow.className = "summary-row";
            netTaxRow.innerHTML = `<span>Net Sales (Net of VAT)</span><strong id="modalNetTaxVal">₱${netTax.toFixed(2)}</strong>`;
            insertAfter.parentElement.insertBefore(netTaxRow, insertAfter.nextSibling);

            // VAT row
            vatRow = document.createElement("div");
            vatRow.id = "modalVatRow";
            vatRow.className = "summary-row";
            vatRow.innerHTML = `<span>12% VAT</span><strong id="modalVatVal">₱${vatAmount.toFixed(2)}</strong>`;
            netTaxRow.parentElement.insertBefore(vatRow, netTaxRow.nextSibling);

            // Service Charge row
            serviceChargeRow = document.createElement("div");
            serviceChargeRow.id = "modalServiceChargeRow";
            serviceChargeRow.className = "summary-row";
            serviceChargeRow.innerHTML = `<span>Service Charge (6%)</span><strong id="modalServiceChargeVal">₱${serviceCharge.toFixed(2)}</strong>`;
            vatRow.parentElement.insertBefore(serviceChargeRow, vatRow.nextSibling);
        } else {
            // Update existing rows
            document.getElementById("modalNetTaxVal").textContent = `₱${netTax.toFixed(2)}`;
            document.getElementById("modalVatVal").textContent = `₱${vatAmount.toFixed(2)}`;
            document.getElementById("modalServiceChargeVal").textContent = `₱${serviceCharge.toFixed(2)}`;
        }
    }

    if (modalTotalDue) modalTotalDue.textContent = `₱${totalDue.toFixed(2)}`;
    if (btnCompleteSaleText) btnCompleteSaleText.textContent = `Complete Sale · ₱${totalDue.toFixed(2)}`;

    // Update Change Due pill for Cash payment (use totalDue)
    if (changeDueBox && changeDueAmount) {
        if (selectedPaymentMethod === "Cash") {
            const cashReceivedEl = document.getElementById("cashReceivedInput");
            const cashVal = parseFloat(cashReceivedEl?.value) || 0;
            if (cashVal >= totalDue && totalDue > 0) {
                changeDueBox.style.display = "flex";
                const change = calculateChange(cashVal, totalDue);
                changeDueAmount.textContent = `₱${change.toFixed(2)}`;
            } else {
                changeDueBox.style.display = "none";
            }
        } else {
            changeDueBox.style.display = "none";
        }
    }

    validatePaymentDetails(totalDue);
}

function validatePaymentDetails(totalAmount) {
    const btn = document.getElementById("btnCompleteSale");
    const traceInputEl = document.getElementById("traceNumberInput");
    const cashReceivedEl = document.getElementById("cashReceivedInput");

    if (!btn) return;

    if (selectedPaymentMethod === "Cash") {
        const cashVal = parseFloat(cashReceivedEl?.value) || 0;
        if (cashVal >= totalAmount && totalAmount > 0) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    } else {
        const traceVal = traceInputEl?.value.trim() || "";
        if (traceVal.length > 0) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    }
}

// ==========================================
// TAX & SERVICE CHARGE CALCULATION HELPERS
// ==========================================
function calculateTotals(cart, discountPct) {
    // 1. Subtotal = sum of (unit_price * qty) across ALL cart items (Dine-In + Take-Out)
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    // 2. Discount Amount = subtotal * (discountPercent / 100), rounded to 2 decimals
    const discountAmount = discountPct > 0 ? +(subtotal * (discountPct / 100)).toFixed(2) : 0;

    // 3. Gross = max(0, subtotal - discountAmount) — VAT-inclusive gross sales (ALL items)
    const gross = Math.max(0, +(subtotal - discountAmount).toFixed(2));

    // 4. Net Sales (Net of VAT) = gross / 1.12, rounded to 2 decimals
    const netTax = +(gross / 1.12).toFixed(2);

    // 5. 12% VAT = gross - netTax (ensures netTax + vatAmount === gross with zero 1-cent drift)
    const vatAmount = +(gross - netTax).toFixed(2);

    // 6. 6% Service Charge = calculated ONLY on Dine-In items
    //    - Compute Dine-In subtotal
    const dineInSubtotal = cart
        .filter(item => item.type === 'DINE IN')
        .reduce((sum, item) => sum + item.price * item.qty, 0);

    //    - Apply same discount proportion to Dine-In portion
    const dineInDiscountAmount = discountPct > 0 ? +(dineInSubtotal * (discountPct / 100)).toFixed(2) : 0;
    const dineInGross = Math.max(0, +(dineInSubtotal - dineInDiscountAmount).toFixed(2));
    const dineInNetTax = +(dineInGross / 1.12).toFixed(2);

    //    - Service Charge = 6% of Dine-In Net Sales
    const serviceCharge = +(dineInNetTax * 0.06).toFixed(2);

    // 7. Total Amount Due = gross + serviceCharge (VAT is inside gross; service charge added on top)
    const totalDue = +(gross + serviceCharge).toFixed(2);

    return {
        subtotal: +subtotal.toFixed(2),
        discountAmount,
        gross,
        netTax,
        vatAmount,
        serviceCharge,
        totalDue
    };
}

// Calculate change due for cash payments
function calculateChange(cashTendered, totalDue) {
    if (cashTendered >= totalDue) {
        return +(cashTendered - totalDue).toFixed(2);
    }
    return 0;
}

// ==========================================
// EVENT LISTENERS SETUP
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize API and load data
    setTimeout(() => {
        if (window.api) {
            initCashierAPI().catch(err => {
                console.error('Cashier init failed:', err);
                showToast('Failed to initialize cashier: ' + err.message);
            });
        } else {
            console.error('API client not loaded');
            showToast('API client failed to load');
        }
    }, 100);

    // Navigation buttons
    const dashboardCard = document.getElementById("dashboardCard");
    const posCard = document.getElementById("posCard");
    const cashFlowCard = document.getElementById("cashFlowCard");
    const menuMgmtCard = document.getElementById("menuMgmtCard");
    const reportCard = document.getElementById("reportCard");

    if (dashboardCard) dashboardCard.addEventListener("click", openDashboard);
    if (posCard) posCard.addEventListener("click", openPOS);
    if (cashFlowCard) cashFlowCard.addEventListener("click", openCashFlow);
    if (menuMgmtCard) menuMgmtCard.addEventListener("click", openMenuMgmt);
    if (reportCard) reportCard.addEventListener("click", openReport);

    const dashboardBackBtn = document.getElementById("dashboardBackBtn");
    const cashFlowBackBtn = document.getElementById("cashFlowBackBtn");
    const menuMgmtBackBtn = document.getElementById("menuMgmtBackBtn");
    const reportBackBtn = document.getElementById("reportBackBtn");

    if (dashboardBackBtn) dashboardBackBtn.addEventListener("click", showMainPage);
    if (cashFlowBackBtn) cashFlowBackBtn.addEventListener("click", showMainPage);
    if (menuMgmtBackBtn) menuMgmtBackBtn.addEventListener("click", showMainPage);
    if (reportBackBtn) reportBackBtn.addEventListener("click", showMainPage);

    const brandHome = document.getElementById("brandHome");
    if (brandHome) brandHome.addEventListener("click", (e) => { e.preventDefault(); showMainPage(); });

    const posBackBtn = document.getElementById("posBackBtn");
    if (posBackBtn) posBackBtn.addEventListener("click", () => {
        if (!posOrderView.hidden) {
            posOrderView.hidden = true;
            posTablesView.hidden = false;
            triggerPageAnimation(posTablesView);
        } else {
            showMainPage();
        }
    });

    // Table events
    // (Add Table modal removed — tables are managed in the Admin panel)

    const btnCloseStartCashModal = document.getElementById("btnCloseStartCashModal");
    if (btnCloseStartCashModal) btnCloseStartCashModal.addEventListener("click", () => {
        if (startCashModal) startCashModal.classList.remove("show");
        openDashboard();
    });

    // Customer count modal
    const btnIncCust = document.getElementById("btnIncCust");
    if (btnIncCust) btnIncCust.addEventListener("click", () => {
        const input = document.getElementById("custCountInput");
        if (input) input.value = parseInt(input.value || 0) + 1;
    });

    const btnDecCust = document.getElementById("btnDecCust");
    if (btnDecCust) btnDecCust.addEventListener("click", () => {
        const input = document.getElementById("custCountInput");
        if (input && parseInt(input.value) > 1) input.value = parseInt(input.value) - 1;
    });

    const btnCloseCustModal = document.getElementById("btnCloseCustModal");
    if (btnCloseCustModal) btnCloseCustModal.addEventListener("click", () => { if (custCountModal) custCountModal.classList.remove("show"); });

    const btnConfirmCustCount = document.getElementById("btnConfirmCustCount");
    if (btnConfirmCustCount) btnConfirmCustCount.addEventListener("click", () => {
        if (!currentActiveTable) return;
        const count = parseInt(document.getElementById("custCountInput")?.value) || 1;
        currentActiveTable.customers = count;

        // Persist guest count to the table in database
        api.updateTable(currentActiveTable.dining_table_id, {
            status: 'pending',
            guest_count: count  // Save guest_count to dining_tables
        }).catch(e => console.warn('Failed to update table guest_count:', e));

        currentCart = JSON.parse(JSON.stringify(currentActiveTable.cart));
        if (custCountModal) custCountModal.classList.remove("show");
        openOrderSection();
    });

    // Occupied table modal
    const btnCloseOccModal = document.getElementById("btnCloseOccModal");
    if (btnCloseOccModal) btnCloseOccModal.addEventListener("click", () => { if (occupiedTableModal) occupiedTableModal.classList.remove("show"); });

    const btnOccProcessPayment = document.getElementById("btnOccProcessPayment");
    if (btnOccProcessPayment) btnOccProcessPayment.addEventListener("click", () => {
        currentCart = JSON.parse(JSON.stringify(currentActiveTable.cart));
        // Mark this as a saved-order payment when the table carries a pending order,
        // so btnCompleteSale pays the existing order instead of creating a new one.
        const completeSaleBtn = document.getElementById("btnCompleteSale");
        if (completeSaleBtn) {
            if (currentActiveTable && currentActiveTable.order_id) {
                completeSaleBtn.dataset.isSavedOrder = "true";
                completeSaleBtn.dataset.savedOrderId = currentActiveTable.order_id;
                completeSaleBtn.dataset.finalTotal = currentCart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);
            } else {
                delete completeSaleBtn.dataset.isSavedOrder;
                delete completeSaleBtn.dataset.savedOrderId;
                delete completeSaleBtn.dataset.finalTotal;
            }
        }
        if (occupiedTableModal) occupiedTableModal.classList.remove("show");
        if (paymentMethodModal) paymentMethodModal.classList.add("show");
    });

    const btnOccAddItems = document.getElementById("btnOccAddItems");
    if (btnOccAddItems) btnOccAddItems.addEventListener("click", () => {
        // Load cart from table (may be empty for completed orders)
        currentCart = JSON.parse(JSON.stringify(currentActiveTable.cart || []));
        if (occupiedTableModal) occupiedTableModal.classList.remove("show");
        openOrderSection();
    });

    // (Clear Table button removed from the Occupied Table modal — tables are
    // cleared in the Admin panel; the occupied-table modal keeps Process
    // Payment and Add Items only.)

    // Payment method modal
    const btnClosePayMethodModal = document.getElementById("btnClosePayMethodModal");
    if (btnClosePayMethodModal) btnClosePayMethodModal.addEventListener("click", () => { if (paymentMethodModal) paymentMethodModal.classList.remove("show"); });

    document.querySelectorAll(".payment-option-card").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".payment-option-card").forEach(c => c.classList.remove("active"));
            card.classList.add("active");
            selectedPaymentMethod = card.dataset.method;
            if (paymentMethodModal) paymentMethodModal.classList.remove("show");
            openPaymentDetailsModal();
        });
    });

    // Payment details modal
    function openPaymentDetailsModal() {
        updatePaymentDetailsUI();
        if (paymentDetailsModal) paymentDetailsModal.classList.add("show");
    }

    const btnClosePayDetailsModal = document.getElementById("btnClosePayDetailsModal");
    if (btnClosePayDetailsModal) btnClosePayDetailsModal.addEventListener("click", () => { if (paymentDetailsModal) paymentDetailsModal.classList.remove("show"); });

    const btnBackToOrder = document.getElementById("btnBackToOrder");
    if (btnBackToOrder) btnBackToOrder.addEventListener("click", () => { if (paymentDetailsModal) paymentDetailsModal.classList.remove("show"); });

    const btnChangePaymentMethod = document.getElementById("btnChangePaymentMethod");
    if (btnChangePaymentMethod) btnChangePaymentMethod.addEventListener("click", () => {
        if (paymentDetailsModal) paymentDetailsModal.classList.remove("show");
        if (paymentMethodModal) paymentMethodModal.classList.add("show");
    });

    // Payment validation
    const traceInputEl = document.getElementById("traceNumberInput");
    const cashReceivedEl = document.getElementById("cashReceivedInput");

    if (traceInputEl) traceInputEl.addEventListener("input", () => {
        let subtotal = 0; currentCart.forEach(i => subtotal += i.price * i.qty);
        let discountAmount = activeDiscountPct > 0 ? (subtotal * activeDiscountPct) / 100 : 0;
        validatePaymentDetails(Math.max(0, subtotal - discountAmount));
        updatePaymentDetailsUI();
    });

    if (cashReceivedEl) cashReceivedEl.addEventListener("input", () => {
        let subtotal = 0; currentCart.forEach(i => subtotal += i.price * i.qty);
        let discountAmount = activeDiscountPct > 0 ? (subtotal * activeDiscountPct) / 100 : 0;
        validatePaymentDetails(Math.max(0, subtotal - discountAmount));
        updatePaymentDetailsUI();
    });

    // Complete sale - now persists to MySQL via processOrderAndPayment
    const btnCompleteSale = document.getElementById("btnCompleteSale");
    if (btnCompleteSale) btnCompleteSale.addEventListener("click", async () => {
        // Use new tax & service charge calculation
        const totals = calculateTotals(currentCart, activeDiscountPct);
        const { subtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;

        let amountReceived = 0;
        let change = 0;

        if (selectedPaymentMethod === "Cash") {
            amountReceived = parseFloat(cashReceivedEl?.value) || 0;
            if (amountReceived < totalDue) return showToast("Kulang ang ibinayad na cash!");
            change = calculateChange(amountReceived, totalDue);
            cashFlowData.cashSales += totalDue;
        } else {
            if (!traceInputEl?.value.trim()) return showToast("Pakilagay ang Trace / Reference Number!");
            cashFlowData.cashSales += totalDue;
        }

        // SAVED ORDER path: pay the existing order instead of creating a new one
        // (btnPayNow sets these flags after updating the order's items).
        if (btnCompleteSale.dataset.isSavedOrder === "true" && btnCompleteSale.dataset.savedOrderId) {
            const savedOrderId = parseInt(btnCompleteSale.dataset.savedOrderId, 10);
            const savedTotal = parseFloat(btnCompleteSale.dataset.finalTotal) || totalDue;
            const apiMethod = mapPaymentMethod(selectedPaymentMethod);
            try {
                const payResult = await api.processPayment(savedOrderId, {
                    method: apiMethod,
                    amount: selectedPaymentMethod === 'Cash'
                        ? Math.round(amountReceived * 100) / 100
                        : savedTotal,
                    reference: traceInputEl?.value?.trim() || null
                });
                if (!payResult.ok) {
                    throw new Error(payResult.error || 'Payment failed');
                }
                showToast('Successfully Completed Sale! (Recorded to Orders Report)');

                // Build receipt object for preview
                const receiptOrder = {
                    cashier: sessionStorage.getItem("userName") || "Cashier",
                    dateTime: new Date().toLocaleString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    }) + ' · ' + new Date().toLocaleTimeString('en-PH', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                    }),
                    orderType: currentActiveTable ? "Dine-in" : "Takeout",
                    table: currentActiveTable ? currentActiveTable.id : "Takeout",
                    customers: currentActiveTable ? currentActiveTable.customers : 1,
                    txnId: payResult.data.receipt_number || `TXN-${savedOrderId}`,
                    paymentMethod: selectedPaymentMethod,
                    items: JSON.parse(JSON.stringify(currentCart)),
                    subtotal: subtotal,
                    discountAmount: discountAmount,
                    netTax: netTax,
                    vatAmount: vatAmount,
                    serviceCharge: serviceCharge,
                    total: savedTotal,
                    amountReceived: amountReceived,
                    change: change,
                    discountType: activeDiscountType,
                    activeDiscountPct: activeDiscountPct,
                    activeDiscountDetails: activeDiscountDetails
                };

                // Show receipt preview modal
                showReceiptPreviewModal(receiptOrder);
            } catch (error) {
                console.error('Saved-order payment failed:', error);
                return showToast('Failed to complete payment: ' + error.message);
            }

            if (paymentDetailsModal) paymentDetailsModal.classList.remove("show");
            if (currentActiveTable) {
                currentActiveTable.cart = [];
                try {
                    await api.updateTable(currentActiveTable.dining_table_id, { status: 'available' });
                } catch (e) {
                    console.warn('Failed to update table status:', e);
                }
            }
            activeDiscountPct = 0;
            activeDiscountType = "None";
            activeDiscountDetails = null;
            if (traceInputEl) traceInputEl.value = "";
            if (cashReceivedEl) cashReceivedEl.value = "";
            currentCart = [];
            delete btnCompleteSale.dataset.isSavedOrder;
            delete btnCompleteSale.dataset.savedOrderId;
            delete btnCompleteSale.dataset.finalTotal;
            await Promise.allSettled([loadTables(), loadCashflow(), loadCompletedOrders()]);
            renderTablesGrid();
            renderCashFlowUI();
            showTablesView();
            return;
        }

        // Persist order to MySQL via API
        const tableId = currentActiveTable ? currentActiveTable.dining_table_id : null;
        let serverOrderNumber = null;
        try {
            const result = await processOrderAndPayment(
                currentCart,
                tableId,
                selectedPaymentMethod,
                selectedPaymentMethod === 'Cash' ? amountReceived : totalDue,
                traceInputEl?.value?.trim() || null,
                activeDiscountPct,
                activeDiscountType,
                activeDiscountDetails
            );

            // processOrderAndPayment returns {orderId, receiptNumber, ...} or throws
            serverOrderNumber = result.receiptNumber || null;

            // Update local state with server response
            const newOrderRecord = {
                cashier: sessionStorage.getItem("userName") || "Cashier",
                dateTime: new Date().toLocaleString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                }) + ' · ' + new Date().toLocaleTimeString('en-PH', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                }),
                orderType: currentActiveTable ? "Dine-in" : "Takeout",
                table: currentActiveTable ? currentActiveTable.id : "Takeout",
                customers: currentActiveTable ? currentActiveTable.customers : 1,
                txnId: result.order_number || result.receiptNumber || `TXN-${result.orderId}`,
                paymentMethod: selectedPaymentMethod,
                items: JSON.parse(JSON.stringify(currentCart)),
                subtotal: subtotal,
                discountAmount: discountAmount,
                netTax: netTax,
                vatAmount: vatAmount,
                serviceCharge: serviceCharge,
                total: totalDue,
                amountReceived: amountReceived,
                change: change,
                discountType: activeDiscountType,
                activeDiscountPct: activeDiscountPct,
                activeDiscountDetails: activeDiscountDetails
            };

            completedOrdersList.push(newOrderRecord);

            showToast("Successfully Completed Sale! (Recorded to Orders Report)");

            // Show receipt preview modal
            showReceiptPreviewModal(newOrderRecord);
        } catch (error) {
            console.error('Order completion failed:', error);
            return showToast("Failed to complete order: " + error.message);
        }

        if (paymentDetailsModal) paymentDetailsModal.classList.remove("show");

        if (currentActiveTable) {
            currentActiveTable.cart = [];
            // Table stays AVAILABLE after payment (2-state model: no 'occupied' status)
            // Staff manually marks table as 'occupied' when needed
            try {
                await api.updateTable(currentActiveTable.dining_table_id, { status: 'available' });
            } catch (e) {
                console.warn('Failed to update table status:', e);
            }
        }

        activeDiscountPct = 0;
        activeDiscountType = "None";
        activeDiscountDetails = null;
        if (traceInputEl) traceInputEl.value = "";
        if (cashReceivedEl) cashReceivedEl.value = "";
        currentCart = [];
        delete btnCompleteSale.dataset.isSavedOrder;
        delete btnCompleteSale.dataset.savedOrderId;
        delete btnCompleteSale.dataset.finalTotal;

        // Reload data from server to stay in sync
        await Promise.allSettled([
            loadTables(),
            loadCashflow(),
            loadCompletedOrders()
        ]);
        renderTablesGrid();
        renderCashFlowUI();

        showTablesView();
    });

    // Discount chips
    document.querySelectorAll(".chip-btn").forEach(chip => {
        chip.addEventListener("click", () => {
            document.querySelectorAll(".chip-btn").forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            activeDiscountPct = parseFloat(chip.dataset.pct) || 0;
            activeDiscountType = activeDiscountPct > 0 ? "Custom" : "None";
            activeDiscountDetails = null;
            const customInput = document.getElementById("customDiscountInputVal");
            if (customInput && customInput.value !== "") customInput.value = "";
            updatePaymentDetailsUI();
        });
    });

    // Custom discount input (percent mode only - Fixed removed)
    const customDiscountInput = document.getElementById("customDiscountInputVal");
    if (customDiscountInput) {
        customDiscountInput.addEventListener("input", () => {
            const val = parseFloat(customDiscountInput.value) || 0;
            activeDiscountPct = Math.max(0, Math.min(100, val)); // Clamp 0-100
            activeDiscountType = activeDiscountPct > 0 ? "Custom" : "None";
            activeDiscountDetails = null;
            updatePaymentDetailsUI();
        });
    }

    // Discount type selection modal
    const btnOpenDiscountTypesModal = document.getElementById("btnOpenDiscountTypesModal");
    if (btnOpenDiscountTypesModal) btnOpenDiscountTypesModal.addEventListener("click", () => {
        if (paymentDetailsModal) paymentDetailsModal.classList.remove("show");
        if (discountTypeSelectionModal) discountTypeSelectionModal.classList.add("show");
    });

    const btnEditAppliedDiscount = document.getElementById("btnEditAppliedDiscount");
    if (btnEditAppliedDiscount) btnEditAppliedDiscount.addEventListener("click", () => {
        if (paymentDetailsModal) paymentDetailsModal.classList.remove("show");
        if (discountFormModal) discountFormModal.classList.add("show");
    });

    const btnCloseDiscountTypeModal = document.getElementById("btnCloseDiscountTypeModal");
    if (btnCloseDiscountTypeModal) btnCloseDiscountTypeModal.addEventListener("click", () => {
        if (discountTypeSelectionModal) discountTypeSelectionModal.classList.remove("show");
        if (paymentDetailsModal) paymentDetailsModal.classList.add("show");
    });

    const btnContinueNoDiscount = document.getElementById("btnContinueNoDiscount");
    if (btnContinueNoDiscount) btnContinueNoDiscount.addEventListener("click", () => {
        activeDiscountType = "None";
        activeDiscountPct = 0;
        activeDiscountDetails = null;
        if (discountTypeSelectionModal) discountTypeSelectionModal.classList.remove("show");
        openPaymentDetailsModal();
    });

    let targetDiscountCategory = "PWD";
    const btnSelectPWD = document.getElementById("btnSelectPWD");
    if (btnSelectPWD) btnSelectPWD.addEventListener("click", () => {
        targetDiscountCategory = "PWD";
        openDiscountFormModal("PWD Details", "20% OFF", "PWD Card Number *");
    });

    const btnSelectSenior = document.getElementById("btnSelectSenior");
    if (btnSelectSenior) btnSelectSenior.addEventListener("click", () => {
        targetDiscountCategory = "Senior Citizen";
        openDiscountFormModal("Senior Citizen Details", "20% OFF", "Senior Citizen Card Number *");
    });

    function openDiscountFormModal(title, badge, cardLabel) {
        const discFormTitle = document.getElementById("discFormTitle");
        const discFormBadge = document.getElementById("discFormBadge");
        const lblCardNum = document.getElementById("lblCardNum");
        if (discFormTitle) discFormTitle.textContent = title;
        if (discFormBadge) discFormBadge.textContent = badge;
        if (lblCardNum) lblCardNum.textContent = cardLabel;

        if (activeDiscountDetails) {
            const cardInput = document.getElementById("discCardNumInput");
            const codeInput = document.getElementById("discCodeInput");
            const nameInput = document.getElementById("discFullNameInput");
            const addrInput = document.getElementById("discAddressInput");
            if (cardInput) cardInput.value = activeDiscountDetails.card || "";
            if (codeInput) codeInput.value = activeDiscountDetails.code || "";
            if (nameInput) nameInput.value = activeDiscountDetails.name || "";
            if (addrInput) addrInput.value = activeDiscountDetails.address || "";
        } else {
            const cardInput = document.getElementById("discCardNumInput");
            const codeInput = document.getElementById("discCodeInput");
            const nameInput = document.getElementById("discFullNameInput");
            const addrInput = document.getElementById("discAddressInput");
            if (cardInput) cardInput.value = "";
            if (codeInput) codeInput.value = "";
            if (nameInput) nameInput.value = "";
            if (addrInput) addrInput.value = "";
        }

        if (discountTypeSelectionModal) discountTypeSelectionModal.classList.remove("show");
        if (discountFormModal) discountFormModal.classList.add("show");
        checkDiscFormValidation();
    }

    ["discCardNumInput", "discCodeInput", "discFullNameInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("input", checkDiscFormValidation);
    });

    function checkDiscFormValidation() {
        const card = document.getElementById("discCardNumInput")?.value.trim() || "";
        const code = document.getElementById("discCodeInput")?.value.trim() || "";
        const name = document.getElementById("discFullNameInput")?.value.trim() || "";
        const btn = document.getElementById("btnSubmitDiscForm");
        if (btn) {
            if (card && code && name) btn.classList.add("active");
            else btn.classList.remove("active");
        }
    }

    const btnCancelDiscForm = document.getElementById("btnCancelDiscForm");
    if (btnCancelDiscForm) btnCancelDiscForm.addEventListener("click", () => {
        if (discountFormModal) discountFormModal.classList.remove("show");
        if (discountTypeSelectionModal) discountTypeSelectionModal.classList.add("show");
    });

    const btnSubmitDiscForm = document.getElementById("btnSubmitDiscForm");
    if (btnSubmitDiscForm) btnSubmitDiscForm.addEventListener("click", () => {
        const card = document.getElementById("discCardNumInput")?.value.trim() || "";
        const code = document.getElementById("discCodeInput")?.value.trim() || "";
        const name = document.getElementById("discFullNameInput")?.value.trim() || "";

        if (!card || !code || !name) return showToast("Kumpletuhin ang mga required fields (*)");

        activeDiscountType = targetDiscountCategory;
        activeDiscountPct = 20;
        activeDiscountDetails = {
            card,
            code,
            name,
            address: document.getElementById("discAddressInput")?.value.trim() || ""
        };

        if (discountFormModal) discountFormModal.classList.remove("show");
        showToast(`Na-apply ang ${activeDiscountType} Discount (20%)!`);
        openPaymentDetailsModal();
    });

    // Sub-category filter
    document.querySelectorAll("#posOrderView .sub-cat-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll("#posOrderView .sub-cat-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            renderProducts(e.target.dataset.cat, document.getElementById("menuSearchInput").value);
        });
    });

    // Search
    const menuSearchInput = document.getElementById("menuSearchInput");
    if (menuSearchInput) menuSearchInput.addEventListener("input", (e) => {
        const activeSub = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
        renderProducts(activeSub, e.target.value);
    });

    const btnCleanSearch = document.getElementById("btnCleanSearch");
    if (btnCleanSearch) btnCleanSearch.addEventListener("click", () => {
        const searchInput = document.getElementById("menuSearchInput");
        if (searchInput) searchInput.value = "";
        const activeSub = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
        renderProducts(activeSub);
    });

    // Cart actions
    const btnCleanCart = document.getElementById("btnCleanCart");
    if (btnCleanCart) btnCleanCart.addEventListener("click", () => { currentCart = []; refreshProductsAndCart(); });

    const btnCancelOrder = document.getElementById("btnCancelOrder");
    if (btnCancelOrder) btnCancelOrder.addEventListener("click", () => {
        currentCart = [];
        currentActiveTable = null;
        activeDiscountPct = 0;
        activeDiscountType = "None";
        activeDiscountDetails = null;
        showTablesView();
    });

    const btnSaveOrder = document.getElementById("btnSaveOrder");
    if (btnSaveOrder) btnSaveOrder.addEventListener("click", async () => {
        if (!currentActiveTable) return;
        if (currentCart.length === 0) return showToast("Cart is empty!");

        // Submit lock: prevent double-click / duplicate submissions
        if (btnSaveOrder.disabled) return;
        btnSaveOrder.disabled = true;
        const originalText = btnSaveOrder.textContent;
        btnSaveOrder.textContent = "Saving...";

        try {
            // Calculate tax & service charge breakdown for the cart
            const totals = calculateTotals(currentCart, activeDiscountPct || 0);
            const { subtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;

            // Prepare order items
            const items = currentCart.map(item => ({
                menu_item_id: item.id,
                qty: item.qty,
                note: item.note || null
            }));

            // Include guest_count in the order
            const guestCount = currentActiveTable.customers || 1;

            let orderResult;
            // If there's already a pending order on this table, update it (delta mode)
            if (currentActiveTable.order_id) {
                orderResult = await api.updateOrderItems(currentActiveTable.order_id, items, {
                    subtotal: subtotal,
                    discount_amount: discountAmount,
                    net_amount: netTax,
                    vat_amount: vatAmount,
                    service_charge: serviceCharge,
                    total_amount: totalDue
                });
                if (!orderResult.ok) {
                    throw new Error(orderResult.error || 'Failed to update order');
                }
                showToast(`Order updated for ${currentActiveTable.id}.`);
            } else {
                // Create new order
                orderResult = await api.createOrder({
                    order_type: 'Dine-in',
                    table_id: currentActiveTable.dining_table_id,
                    items: items,
                    subtotal: subtotal,
                    discount_amount: discountAmount,
                    net_amount: netTax,
                    vat_amount: vatAmount,
                    service_charge: serviceCharge,
                    total_amount: totalDue,
                    guest_count: guestCount  // Include guest count
                });

                if (!orderResult.ok) {
                    throw new Error(orderResult.error || 'Failed to save order');
                }
                currentActiveTable.order_id = orderResult.data.order_id;
                showToast(`Order saved to ${currentActiveTable.id}. Table is pending (YELLOW).`);
            }

            // Update local state
            currentActiveTable.cart = JSON.parse(JSON.stringify(currentCart));

            // Update per-table saved item memory with current cart
            const savedItems = {};
            currentCart.forEach(item => {
                if (item.id && item.qty) {
                    savedItems[item.id] = item.qty;
                }
            });
            savedTableItems[currentActiveTable.dining_table_id] = savedItems;

            // Also update the table's guest_count in local state
            currentActiveTable.customers = guestCount;

            showTablesView();
        } catch (error) {
            console.error('Failed to save order:', error);
            showToast('Failed to save order: ' + (error.message || 'Unknown error'));
        } finally {
            btnSaveOrder.disabled = false;
            btnSaveOrder.textContent = originalText;
        }
    });

    const btnPayNow = document.getElementById("btnPayNow");
    if (btnPayNow) btnPayNow.addEventListener("click", async () => {
        if (currentCart.length === 0) return showToast("Cart is empty!");

        // Check if this is a saved order - if so, use Process Payment path
        if (currentActiveTable && currentActiveTable.order_id) {
            // For saved orders, go directly to payment via the dedicated pay endpoint
            // First, ensure cart is saved (delta update if needed)
            try {
                const items = currentCart.map(item => ({
                    menu_item_id: item.id,
                    qty: item.qty,
                    note: item.note || null
                }));

                // Update the order items
                const totals = calculateTotals(currentCart, activeDiscountPct || 0);
                const { subtotal, discountAmount, gross, netTax, vatAmount, serviceCharge, totalDue } = totals;
                const updateResult = await api.updateOrderItems(currentActiveTable.order_id, items, {
                    subtotal: subtotal,
                    discount_amount: discountAmount,
                    net_amount: netTax,
                    vat_amount: vatAmount,
                    service_charge: serviceCharge,
                    total_amount: totalDue
                });
                if (!updateResult.ok && updateResult.error !== 'Order not found') {
                    // Order no longer exists - let user create new
                    showToast("Order no longer exists. Start a new order.");
                    return;
                }

                // Update per-table saved item memory with current cart (after successful update)
                const savedItems = {};
                currentCart.forEach(item => {
                    if (item.id && item.qty) {
                        savedItems[item.id] = item.qty;
                    }
                });
                savedTableItems[currentActiveTable.dining_table_id] = savedItems;

                // Now process payment via the pay endpoint
                const total = currentCart.reduce((sum, item) => sum + item.price * item.qty, 0);
                const finalTotal = totalDue;

                // Open payment modal and proceed directly
                selectedPaymentMethod = "Card";
                activeDiscountPct = 0;
                activeDiscountType = "None";
                activeDiscountDetails = null;

                // Set up for payment
                paymentMethodModal.classList.remove("show");
                paymentDetailsModal.classList.add("show");
                updatePaymentDetailsUI();

                // Update the button to trigger payment
                const completeSaleBtn = document.getElementById("btnCompleteSale");
                if (completeSaleBtn) {
                    completeSaleBtn.dataset.isSavedOrder = "true";
                    completeSaleBtn.dataset.savedOrderId = currentActiveTable.order_id;
                    completeSaleBtn.dataset.finalTotal = finalTotal;
                }
            } catch (e) {
                // Fall through to standard payment flow
            }
            return; // Saved order: payment details modal is already open
        }

        if (paymentMethodModal) paymentMethodModal.classList.add("show");
    });

    // Start cash shift modal
    const btnConfirmShift = document.getElementById("btnConfirmShift");
    if (btnConfirmShift) btnConfirmShift.addEventListener("click", async () => {
        const cashVal = parseFloat(document.getElementById("openingCashInput")?.value) || 0;
        const displayOpening = document.getElementById("displayOpeningCash");
        if (displayOpening) displayOpening.textContent = "₱" + cashVal.toLocaleString();
        cashFlowData.openingCash = cashVal;
        // Beginning cash for today is now recorded — never re-prompt this page load
        window.__beginningCashPrompted = true;

        // Persist the shift AND the opening cash to MySQL
        try {
            const shiftResult = await api.openShift(cashVal);
            if (shiftResult.ok && shiftResult.data) {
                currentShiftId = shiftResult.data.shift_id;
            }
            await saveCashflowRecord('BEGINNING CASH', cashVal, 'Opening cash for shift');
            await loadCashflow();
            renderCashFlowUI();
        } catch (error) {
            console.warn('Failed to persist opening cash:', error);
            showToast('Warning: Opening cash saved locally but not synced to server');
        }

        shiftStarted = true;
        if (startCashModal) startCashModal.classList.remove("show");
        showTablesView();
    });

    // Cash flow events
    let selectedMovementType = "Cash In";
    document.querySelectorAll(".cf-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".cf-tab-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            selectedMovementType = btn.dataset.type;
        });
    });

    document.querySelectorAll(".cf-chip-btn").forEach(chip => {
        chip.addEventListener("click", () => {
            const val = parseFloat(chip.dataset.val) || 0;
            const cfAmountInput = document.getElementById("cfAmountInput");
            if (cfAmountInput) {
                const current = parseFloat(cfAmountInput.value) || 0;
                cfAmountInput.value = current + val;
                checkCFRecordValidation();
            }
        });
    });

    const cfAmountInput = document.getElementById("cfAmountInput");
    const cfReasonInput = document.getElementById("cfReasonInput");
    if (cfAmountInput) cfAmountInput.addEventListener("input", checkCFRecordValidation);
    if (cfReasonInput) cfReasonInput.addEventListener("input", checkCFRecordValidation);

    function checkCFRecordValidation() {
        const amt = parseFloat(document.getElementById("cfAmountInput")?.value) || 0;
        const btn = document.getElementById("btnCFRecord");
        if (btn) {
            if (amt > 0) btn.classList.add("active");
            else btn.classList.remove("active");
        }
    }

    const btnCFRecord = document.getElementById("btnCFRecord");
    if (btnCFRecord) btnCFRecord.addEventListener("click", async () => {
        const amt = parseFloat(document.getElementById("cfAmountInput")?.value) || 0;
        if (amt <= 0) return showToast("Maglagay ng halaga ng cash!");

        try {
            await saveCashflowRecord(selectedMovementType, amt, document.getElementById("cfReasonInput")?.value || "");
            showToast(`Na-record ang ${selectedMovementType}: ₱${amt.toLocaleString()}`);
            document.getElementById("cfAmountInput").value = "0";
            document.getElementById("cfReasonInput").value = "";
            checkCFRecordValidation();
            renderCashFlowUI();
        } catch (e) {
            showToast("Failed to save: " + e.message);
        }
    });

    // End shift
    // Expected Cash = Opening Cash + Cash Sales + Cash In - (Cash Out + Refunds)
    // All figures come from MySQL via loadCashflow(); variance = actual - expected
    function computeExpectedCash() {
        return Math.round((cashFlowData.openingCash + cashFlowData.cashSales + cashFlowData.cashIn - (cashFlowData.cashOut + cashFlowData.refunds)) * 100) / 100;
    }

    const btnCFEndShift = document.getElementById("btnCFEndShift");
    if (btnCFEndShift) btnCFEndShift.addEventListener("click", () => {
        const expected = computeExpectedCash();

        const recOpening = document.getElementById("recOpeningVal");
        const recSales = document.getElementById("recSalesVal");
        const recCashIn = document.getElementById("recCashInVal");
        const recCashOut = document.getElementById("recCashOutVal");
        const recRefunds = document.getElementById("recRefundsVal");
        const recExpected = document.getElementById("recExpectedVal");
        const actualInput = document.getElementById("actualCashInputVal");

        if (recOpening) recOpening.textContent = `₱${cashFlowData.openingCash.toLocaleString()}`;
        if (recSales) recSales.textContent = `₱${cashFlowData.cashSales.toLocaleString()}`;
        if (recCashIn) recCashIn.textContent = `₱${cashFlowData.cashIn.toLocaleString()}`;
        if (recCashOut) recCashOut.textContent = `₱${cashFlowData.cashOut.toLocaleString()}`;
        if (recRefunds) recRefunds.textContent = `₱${cashFlowData.refunds.toLocaleString()}`;
        if (recExpected) recExpected.textContent = `₱${expected.toLocaleString()}`;
        // Pre-fill actual with the expected amount (never negated)
        if (actualInput) actualInput.value = expected;

        updateReconciliationCalculation(expected, expected);
        if (endShiftReconcileModal) endShiftReconcileModal.classList.add("show");
    });function updateReconciliationCalculation(expected, actual) {
        // variance = actualCash - expectedCash (a positive value means over,
        // a negative value means short — the input is NOT inverted)
        const diff = Math.round((actual - expected) * 100) / 100;
        const statusPill = document.getElementById("reconStatusPill");
        const statusLabel = document.getElementById("reconStatusLabel");
        const diffLabel = document.getElementById("reconDiffLabel");

        if (!statusPill || !statusLabel || !diffLabel) return;

        statusPill.classList.remove("short", "over");

        if (diff === 0) {
            statusLabel.textContent = "Balanced";
            diffLabel.textContent = "₱0";
        } else if (diff > 0) {
            statusPill.classList.add("over");
            statusLabel.textContent = "Cash Over";
            diffLabel.textContent = `+₱${diff.toLocaleString()}`;
        } else {
            statusPill.classList.add("short");
            statusLabel.textContent = "Cash Shortage";
            diffLabel.textContent = `-₱${Math.abs(diff).toLocaleString()}`;
        }
    }

    const actualCashInput = document.getElementById("actualCashInputVal");
    if (actualCashInput) actualCashInput.addEventListener("input", (e) => {
        const expected = computeExpectedCash();
        const actual = parseFloat(e.target.value) || 0;
        updateReconciliationCalculation(expected, actual);
    });

    const btnReviewShiftReport = document.getElementById("btnReviewShiftReport");
    if (btnReviewShiftReport) btnReviewShiftReport.addEventListener("click", () => {
        const expected = computeExpectedCash();
        const actual = parseFloat(document.getElementById("actualCashInputVal")?.value) || 0;
        const diff = Math.round((actual - expected) * 100) / 100;

        const repOpening = document.getElementById("repOpeningVal");
        const repSales = document.getElementById("repSalesVal");
        const repCashIn = document.getElementById("repCashInVal");
        const repCashOut = document.getElementById("repCashOutVal");
        const repRefunds = document.getElementById("repRefundsVal");
        const repExpected = document.getElementById("repExpectedVal");
        const repActual = document.getElementById("repActualVal");
        const repDiff = document.getElementById("repDiffVal");
        const repPill = document.getElementById("repStatusPill");
        const repStatus = document.getElementById("repStatusText");

        if (repOpening) repOpening.textContent = `₱${cashFlowData.openingCash.toLocaleString()}`;
        if (repSales) repSales.textContent = `₱${cashFlowData.cashSales.toLocaleString()}`;
        if (repCashIn) repCashIn.textContent = `₱${cashFlowData.cashIn.toLocaleString()}`;
        if (repCashOut) repCashOut.textContent = `₱${cashFlowData.cashOut.toLocaleString()}`;
        if (repRefunds) repRefunds.textContent = `₱${cashFlowData.refunds.toLocaleString()}`;
        if (repExpected) repExpected.textContent = `₱${expected.toLocaleString()}`;
        if (repActual) repActual.textContent = `₱${actual.toLocaleString()}`;
        if (repDiff) repDiff.textContent = `₱${Math.abs(diff).toLocaleString()}`;

        if (repPill) repPill.classList.remove("short", "over");

        if (diff === 0) {
            if (repStatus) repStatus.textContent = "Balanced";
            if (repDiff) repDiff.style.color = "#2a6341";
        } else if (diff > 0) {
            if (repPill) repPill.classList.add("over");
            if (repStatus) repStatus.textContent = "Cash Over";
            if (repDiff) { repDiff.textContent = `+₱${diff.toLocaleString()}`; repDiff.style.color = "#1a73e8"; }
        } else {
            if (repPill) repPill.classList.add("short");
            if (repStatus) repStatus.textContent = "Cash Shortage";
            if (repDiff) { repDiff.textContent = `-₱${Math.abs(diff).toLocaleString()}`; repDiff.style.color = "#a83232"; }
        }

        if (endShiftReconcileModal) endShiftReconcileModal.classList.remove("show");
        if (reviewShiftReportModal) reviewShiftReportModal.classList.add("show");
    });

    const btnCloseReconcileModal = document.getElementById("btnCloseReconcileModal");
    if (btnCloseReconcileModal) btnCloseReconcileModal.addEventListener("click", () => { if (endShiftReconcileModal) endShiftReconcileModal.classList.remove("show"); });

    const btnCloseReportModal = document.getElementById("btnCloseReportModal");
    if (btnCloseReportModal) btnCloseReportModal.addEventListener("click", () => { if (reviewShiftReportModal) reviewShiftReportModal.classList.remove("show"); });

    const btnReportBack = document.getElementById("btnReportBack");
    if (btnReportBack) btnReportBack.addEventListener("click", () => {
        if (reviewShiftReportModal) reviewShiftReportModal.classList.remove("show");
        if (endShiftReconcileModal) endShiftReconcileModal.classList.add("show");
    });

    const btnConfirmCloseShift = document.getElementById("btnConfirmCloseShift");
    if (btnConfirmCloseShift) btnConfirmCloseShift.addEventListener("click", async () => {
        const expected = computeExpectedCash();
        const actual = parseFloat(document.getElementById("actualCashInputVal")?.value) || 0;
        const diff = Math.round((actual - expected) * 100) / 100;

        // Persist the shift closure to MySQL (cashier_shifts) — survives refresh
        try {
            await api.closeShift({
                actual_cash: actual,
                cash_sales: cashFlowData.cashSales,
                cash_in: cashFlowData.cashIn,
                cash_out: cashFlowData.cashOut,
                refunds: cashFlowData.refunds,
                expected_cash: expected
            });
            currentShiftId = null;
        } catch (error) {
            console.warn('Failed to persist shift closure:', error);
            showToast('Warning: Shift closed locally but not synced to server');
        }

        // Also keep an END SHIFT marker in cashflow_management
        try {
            await saveCashflowRecord('END SHIFT', Math.max(1, actual), `Shift closed. Expected: ₱${expected.toLocaleString()}, Actual: ₱${actual.toLocaleString()}, Diff: ${diff >= 0 ? '+' : ''}₱${Math.abs(diff).toLocaleString()}`);
        } catch (error) {
            console.warn('END SHIFT cashflow marker failed:', error);
        }

        if (reviewShiftReportModal) reviewShiftReportModal.classList.remove("show");
        showToast("Shift Successfully Closed & Reconciled!");
        shiftStarted = false;

        // Reload shift history + cashflow from MySQL and render the table
        await renderShiftHistory();
        cashFlowData = { openingCash: 0, cashSales: 0, cashIn: 0, cashOut: 0, refunds: 0, history: [] };
        try {
            await loadCashflow();
        } catch (e) { /* refresh failed; next sync will recover */ }
        renderCashFlowUI();
        showMainPage();
    });

    // END shift persistence block (handlers above)

    // Toast
    // Orders Report wiring
    const ordersReportOptionCard = document.getElementById("ordersReportOptionCard");
    if (ordersReportOptionCard) ordersReportOptionCard.addEventListener("click", async () => {
        reportContainer.hidden = true;
        ordersReportSubContainer.hidden = false;
        // Load today's orders by default
        await loadCompletedOrders('today').then(renderOrdersReportGrid).catch(err => {
            console.warn('Failed to load orders for report:', err);
            renderOrdersReportGrid();
        });
        // Set TODAY button as active
        document.querySelectorAll('#ordersReportSubContainer .btn-today-pill').forEach(b => b.classList.remove('active'));
        const btnToday = document.getElementById('btn-today-pill');
        if (btnToday) btnToday.classList.add('active');
        triggerPageAnimation(ordersReportSubContainer);
        window.scrollTo({ top: 0, behavior: "instant" });
    });

    const ordersReportBackBtn = document.getElementById("ordersReportBackBtn");
    if (ordersReportBackBtn) ordersReportBackBtn.addEventListener("click", () => {
        ordersReportSubContainer.hidden = true;
        reportContainer.hidden = false;
        triggerPageAnimation(reportContainer);
    });

    // TODAY button in Orders Report - resets to today's date filter
    const btnTodayReport = document.getElementById("btn-today-pill");
    if (btnTodayReport) btnTodayReport.addEventListener("click", async () => {
        // Update UI to show today is selected
        document.querySelectorAll('#ordersReportSubContainer .btn-today-pill').forEach(b => b.classList.remove('active'));
        btnTodayReport.classList.add("active");
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("calendarDateFilterBtn").querySelector(".liveDateText").textContent =
            new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
        // Hide dropdown if open
        const dropdown = document.getElementById('ordersDateDropdown');
        if (dropdown) dropdown.hidden = true;
        await loadCompletedOrders('today').then(renderOrdersReportGrid);
    });

    // Calendar/Date picker for Orders Report - opens a date input and filters orders
    const calendarDateFilterBtn = document.getElementById("calendarDateFilterBtn");
    if (calendarDateFilterBtn) {
        calendarDateFilterBtn.addEventListener("click", async (e) => {
            e.stopPropagation();

            // Close any open dropdown first
            document.querySelectorAll('.date-dropdown').forEach(d => d.hidden = true);

            // Create or show date dropdown
            const existingDropdown = document.getElementById('ordersDateDropdown');
            if (existingDropdown) {
                // Toggle visibility
                existingDropdown.hidden = !existingDropdown.hidden;
                return;
            }

            const dropdown = document.createElement('div');
            dropdown.id = 'ordersDateDropdown';
            dropdown.className = 'date-dropdown';
            dropdown.style.cssText = `
                position: absolute;
                top: 100%;
                right: 15px;
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                padding: 12px;
                z-index: 1000;
                min-width: 200px;
            `;
            dropdown.innerHTML = `
                <div style="margin-bottom: 12px; font-size: 12px; color: #666;">
                    <strong>Filter Orders by Date</strong>
                </div>
                <div style="display:flex; align-items: center; gap: 8px; margin-bottom: 10px;">
                    <i class="fa-regular fa-calendar" style="color: #c93b2b;"></i>
                    <input type="date" id="datePickerInput" style="
                        flex: 1;
                        padding: 6px;
                        border: 1px solid #ddd;
                        border-radius: 4px;
                        font-size: 12px;
                    " />
                </div>
                <div style="display:flex; gap: 8px; justify-content: flex-end;">
                    <button id="btnResetDateOrders" style="
                        padding: 6px 12px;
                        border: 1px solid #666;
                        background: #f5f5f5;
                        border-radius: 4px;
                        cursor: pointer;
                        font-size: 12px;
                    ">Reset to Today</button>
                </div>
            `;
            calendarDateFilterBtn.parentElement.appendChild(dropdown);

            // Set today's date as default
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('datePickerInput').value = today;

            // When date changes, immediately fetch orders for that date
            dropdown.querySelector('#datePickerInput').addEventListener('change', async (e) => {
                const selectedDate = e.target.value;
                if (!selectedDate) return;

                const displayDate = new Intl.DateTimeFormat('en-PH', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                }).format(new Date(selectedDate));

                calendarDateFilterBtn.querySelector('.liveDateText').textContent = displayDate;
                // Deactivate TODAY button when a specific date is selected
                document.querySelectorAll('#ordersReportSubContainer .btn-today-pill').forEach(b => b.classList.remove('active'));
                dropdown.hidden = true;

                // Load orders for the selected date
                await loadCompletedOrders(selectedDate).then(renderOrdersReportGrid);
            });

            // Reset button - resets to today's view
            dropdown.querySelector('#btnResetDateOrders').addEventListener('click', async () => {
                // Update TODAY button to active state
                document.querySelectorAll('#ordersReportSubContainer .btn-today-pill').forEach(b => b.classList.remove('active'));
                const today = new Date().toISOString().split('T')[0];
                calendarDateFilterBtn.querySelector('.liveDateText').textContent =
                    new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
                dropdown.hidden = true;

                await loadCompletedOrders('today').then(renderOrdersReportGrid);
            });

            // Hide dropdown when clicking elsewhere
            setTimeout(() => {
                document.addEventListener('click', function hideHandler(e) {
                    if (!dropdown.contains(e.target) && e.target !== calendarDateFilterBtn) {
                        dropdown.hidden = true;
                        document.removeEventListener('click', hideHandler);
                    }
                });
            }, 100);
        });
    }

    const btnPrintOrdersReport = document.getElementById("btnPrintOrdersReport");
    if (btnPrintOrdersReport) btnPrintOrdersReport.addEventListener("click", () => {
        // Print the selected receipt only — never the whole page
        if (selectedReportOrder) {
            printSelectedReceipt(selectedReportOrder);
        } else {
            showToast("Select a receipt first, then press Print.");
        }
    });

    // Print Selected Receipt button under the receipt preview panel
    const btnPrintSelectedReceipt = document.getElementById("btnPrintSelectedReceipt");
    if (btnPrintSelectedReceipt) btnPrintSelectedReceipt.addEventListener("click", () => {
        if (selectedReportOrder) {
            printSelectedReceipt(selectedReportOrder);
        } else {
            showToast("Select a receipt first, then press Print.");
        }
    });

    const btnExportOrdersReport = document.getElementById("btnExportOrdersReport");
    if (btnExportOrdersReport) btnExportOrdersReport.addEventListener("click", () => {
        // Build CSV from the currently loaded completed orders (live MySQL data)
        if (!completedOrdersList || completedOrdersList.length === 0) {
            showToast("No orders to export for this date.");
            return;
        }

        const esc = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
        const header = "Date,Receipt No.,Customer,Items,Total,Payment Method,Cashier,Amount Received,Change";
        const rows = completedOrdersList.map(o => [
            o.dateTime || "",
            o.txnId || "",
            o.orderType === "Dine-in" ? "Dine-in Customer" : "Takeout Customer",
            (o.items || []).map(i => `${i.name} x${i.qty}`).join("; "),
            (o.total || 0).toFixed(2),
            o.paymentMethod || "",
            o.cashier || "",
            (o.amountReceived || 0).toFixed(2),
            (o.change || 0).toFixed(2)
        ].map(esc).join(","));

        const csv = header + "\r\n" + rows.join("\r\n") + "\r\n";
        const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);

        // Use current filter date for filename, or today if "today" view
        let downloadDate = new Date().toISOString().split("T")[0];
        if (currentOrdersDateFilter) {
            downloadDate = typeof currentOrdersDateFilter === 'string'
                ? currentOrdersDateFilter
                : new Date().toISOString().split("T")[0];
        }
        const link = document.createElement("a");
        link.href = url;
        link.download = `order_reports_${downloadDate}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        showToast("Orders Report exported successfully!");
    });

    // Menu Management top category tabs wiring (All | Kitchen | Cake & Pastry | Beverage)
    // Clicking a top tab shows all items in that category (sub-cat = All)
    document.querySelectorAll("#menuMgmtContainer .pos-top-categories .top-cat-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll("#menuMgmtContainer .pos-top-categories .top-cat-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            // Activate all sub-category pill for the selected top category
            document.querySelectorAll("#menuMgmtContainer .pos-sub-categories .sub-cat-btn").forEach(b => b.classList.remove("active"));
            const allSubCat = document.querySelector("#menuMgmtContainer .pos-sub-categories .sub-cat-btn[data-cat='All']");
            if (allSubCat) allSubCat.classList.add("active");
            // Render with the new top category (sub-cat = All)
            const searchVal = document.getElementById("menuMgmtSearchInput")?.value || "";
            renderMenuMgmtProducts("All", searchVal);
        });
    });

    // Menu Management sub-category pills wiring
    document.querySelectorAll("#menuMgmtContainer .pos-sub-categories .sub-cat-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll("#menuMgmtContainer .pos-sub-categories .sub-cat-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            renderMenuMgmtProducts(e.target.dataset.cat, document.getElementById("menuMgmtSearchInput")?.value || "");
        });
    });

    const menuMgmtSearchInput = document.getElementById("menuMgmtSearchInput");
    if (menuMgmtSearchInput) menuMgmtSearchInput.addEventListener("input", (e) => {
        const activeSub = document.querySelector("#menuMgmtContainer .sub-cat-btn.active")?.dataset.cat || "All";
        renderMenuMgmtProducts(activeSub, e.target.value);
    });

    const btnCleanMenuMgmtSearch = document.getElementById("btnCleanMenuMgmtSearch");
    if (btnCleanMenuMgmtSearch) btnCleanMenuMgmtSearch.addEventListener("click", () => {
        const searchInput = document.getElementById("menuMgmtSearchInput");
        if (searchInput) searchInput.value = "";
        const activeSub = document.querySelector("#menuMgmtContainer .sub-cat-btn.active")?.dataset.cat || "All";
        renderMenuMgmtProducts(activeSub);
    });

    // Report cards connected
    document.querySelectorAll(".report-option-card:not(#ordersReportOptionCard)").forEach(card => {
        card.addEventListener("click", () => {
            const reportName = card.dataset.report;
            if (reportName === "Cash Flow Report") {
                // Switch directly to Cash Flow view
                openCashFlow();
            } else if (reportName === "Discount") {
                // Show discount summary modal (live MySQL data)
                showDiscountReport();
            } else if (reportName === "Settings") {
                // Admin settings are restricted to manager accounts
                showToast("Admin settings are restricted to manager accounts.");
            } else {
                showToast(`${reportName} page is not connected yet.`);
            }
        });
    });

    // Profile dropdown
    const profileBtn = document.getElementById("profileBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            profileDropdown.classList.toggle("show");
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".profile-wrap")) profileDropdown.classList.remove("show");
        });

        profileDropdown.querySelectorAll("button[data-message]").forEach(btn => {
            const msg = btn.dataset.message || '';
            if (msg.includes('Log Out')) {
                btn.addEventListener("click", async () => {
                    // Pre-logout shift reconciliation guard:
                    // block logout while today's shift is still open/unreconciled
                    try {
                        const shiftResult = await api.getCurrentShift();
                        const openShift = shiftResult?.ok && shiftResult.data?.shift_started
                            ? shiftResult.data.shift : null;

                        if (openShift) {
                            showToast("Please complete End & Reconcile Shift before logging out.");
                            // Close the profile dropdown so the modal is clearly visible
                            profileDropdown.classList.remove("show");
                            // Open the End & Reconcile Shift modal directly (pre-filled)
                            const btnCFEndShift = document.getElementById("btnCFEndShift");
                            if (btnCFEndShift) {
                                btnCFEndShift.click();
                            } else if (endShiftReconcileModal) {
                                endShiftReconcileModal.classList.add("show");
                            }
                            return; // block logout
                        }
                    } catch (e) {
                        console.warn('Shift check before logout failed:', e);
                        // If the check fails, still allow logout (fail-open) so the
                        // cashier is never trapped by a network error
                    }

                    try {
                        await api.logout();
                    } catch (e) {
                        console.warn('Logout API error:', e);
                    }
                    sessionStorage.clear();
                    localStorage.clear();
                    window.location.href = 'login.html';
                });
            } else if (msg.includes('Settings')) {
                // No standalone settings.html exists — show a clean modal-style toast
                btn.addEventListener("click", () => {
                    showToast('Settings are managed in the Admin panel (admin.html).');
                });
            } else if (msg.includes('Profile') || msg.includes('My Profile')) {
                // No standalone profile.html exists — show a clean modal-style toast
                btn.addEventListener("click", () => {
                    showToast('Profile page is not yet available.');
                });
            } else {
                btn.addEventListener("click", () => showToast(msg));
            }
        });
    }

    // Notification modal
    const notificationBtn = document.getElementById("notificationBtn");
    const notificationModal = document.getElementById("notificationModal");
    const closeNotification = document.getElementById("closeNotification");
    if (notificationBtn && notificationModal) {
        notificationBtn.addEventListener("click", () => notificationModal.classList.add("show"));
    }
    if (closeNotification && notificationModal) {
        closeNotification.addEventListener("click", () => notificationModal.classList.remove("show"));
    }

    // Detailed receipt modal close
    const btnCloseDetailedReceiptModal = document.getElementById("btnCloseDetailedReceiptModal");
    if (btnCloseDetailedReceiptModal && detailedReceiptModal) {
        btnCloseDetailedReceiptModal.addEventListener("click", () => detailedReceiptModal.classList.remove("show"));
    }

    // ==========================================
    // GLOBAL MODAL CLOSE HELPERS
    // Backdrop click + Escape key close every
    // pos-modal-overlay / .modal dialog and reset
    // transient payment state cleanly.
    // ==========================================
    const allCashierOverlays = [
        startCashModal, custCountModal, occupiedTableModal,
        paymentMethodModal, paymentDetailsModal,
        discountTypeSelectionModal, discountFormModal,
        endShiftReconcileModal, reviewShiftReportModal,
        detailedReceiptModal, discountReportModal, notificationModal
    ].filter(Boolean);

    allCashierOverlays.forEach(overlay => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) overlay.classList.remove("show");
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        let closed = false;
        allCashierOverlays.forEach(overlay => {
            if (overlay.classList.contains("show")) {
                overlay.classList.remove("show");
                closed = true;
            }
        });
        // Reset transient discount state when leaving the payment-details flow
        if (closed && paymentDetailsModal && !paymentDetailsModal.classList.contains("show")) {
            // nothing persisted here — totals recompute on next open
        }
    });

    // Live dates
    updateDates();
    setInterval(updateDates, 1000);
});

// ==========================================
// GLOBAL HELPERS
// ==========================================
function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { toast.classList.remove("show"); }, 2200);
}

function updateDates() {
    const now = new Date();
    const dayStr = new Intl.DateTimeFormat("en-PH", { weekday: "long", timeZone: "Asia/Manila" }).format(now) + ",";
    const dateStr = new Intl.DateTimeFormat("en-PH", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }).format(now);

    document.querySelectorAll(".liveDayText").forEach(el => el.textContent = dayStr);
    document.querySelectorAll(".liveDateText").forEach(el => el.textContent = dateStr);
}

// Periodic sync
let syncInterval = null;
let isSyncing = false;
function startPeriodicSync() {
    if (syncInterval) clearInterval(syncInterval);
    syncInterval = setInterval(async () => {
        if (isSyncing) return; // Skip if previous sync still running
        isSyncing = true;
        try {
            await Promise.allSettled([
                loadTables(),
                loadCashflow(),
                loadMenuItems()  // Refresh menu for live stock
            ]);
            renderTablesGrid();
            renderCashFlowUI();
            // Re-render products if on POS view to show updated stock badges
            const posView = document.getElementById('posOrderView');
            if (posView && !posView.hidden) {
                const activeSubCat = document.querySelector("#posOrderView .sub-cat-btn.active")?.dataset.cat || "All";
                const currentSearch = document.getElementById("menuSearchInput")?.value || "";
                renderProducts(activeSubCat, currentSearch);
            }
        } catch (error) {
            console.warn('Periodic sync failed:', error);
            // Don't show toast for background sync failures to avoid spam
            console.warn('Background sync failed:', error.message);
        } finally {
            isSyncing = false;
        }
    }, 30000);
}

function stopPeriodicSync() {
    if (syncInterval) clearInterval(syncInterval);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    stopPeriodicSync();
});