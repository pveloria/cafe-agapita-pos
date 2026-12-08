/**
 * API Client - Core Communication Layer
 * Handles all HTTP requests with CSRF protection and session management
 * Provides consistent response handling across all API endpoints
 */
const API_BASE = './api';

class ApiClient {
    constructor() {
        this.csrfToken = null;
        this.initCsrfToken();
    }

    initCsrfToken() {
        // Try to get CSRF token from meta tag or sessionStorage
        const meta = document.querySelector('meta[name="csrf-token"]');
        if (meta) {
            this.csrfToken = meta.getAttribute('content');
        } else if (sessionStorage.getItem('csrf_token')) {
            this.csrfToken = sessionStorage.getItem('csrf_token');
        }
    }

    async fetchWithAuth(endpoint, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        // Cache-busting for GET requests: append timestamp
        const url = method === 'GET'
            ? `${API_BASE}${endpoint}${endpoint.includes('?') ? '&' : '?'}_t=${Date.now()}`
            : `${API_BASE}${endpoint}`;

        const defaultOptions = {
            credentials: 'include', // Important: sends session cookies
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            // Ensure browser never caches GET responses
            ...(method === 'GET' ? { cache: 'no-store' } : {})
        };

        // Add CSRF token for mutating requests
        if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
            if (this.csrfToken) {
                defaultOptions.headers['X-CSRF-Token'] = this.csrfToken;
            }
        }

        const mergedOptions = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        // Convert body to JSON if it's an object
        if (mergedOptions.body && typeof mergedOptions.body === 'object' && !(mergedOptions.body instanceof FormData)) {
            mergedOptions.body = JSON.stringify(mergedOptions.body);
        }

        try {
            const response = await fetch(url, mergedOptions);

            // Handle CSRF token refresh
            const newCsrfToken = response.headers.get('X-CSRF-Token');
            if (newCsrfToken) {
                this.csrfToken = newCsrfToken;
                sessionStorage.setItem('csrf_token', newCsrfToken);
            }

            const data = await response.json();

            if (!response.ok) {
                throw new ApiError(data.error || 'Request failed', response.status, data.details);
            }

            return data;
        } catch (error) {
            if (error instanceof ApiError) throw error;
            console.error('API request failed:', error);
            throw new ApiError('Network error. Please check your connection.', 0);
        }
    }

    // Auth endpoints
    async login(username, password) {
        const data = await this.fetchWithAuth('/auth/login', {
            method: 'POST',
            body: { username, password }
        });

        if (data.ok && data.data) {
            this.csrfToken = data.data.csrf_token;
            sessionStorage.setItem('csrf_token', this.csrfToken);
            sessionStorage.setItem('user', JSON.stringify(data.data));
        }

        return data;
    }

    async logout() {
        const data = await this.fetchWithAuth('/auth/logout', { method: 'POST' });
        this.csrfToken = null;
        sessionStorage.removeItem('csrf_token');
        sessionStorage.removeItem('user');
        return data;
    }

    async getCurrentUser() {
        return this.fetchWithAuth('/auth/me');
    }

    async getCsrfToken() {
        const data = await this.fetchWithAuth('/auth/csrf');
        if (data.ok && data.csrf_token) {
            this.csrfToken = data.csrf_token;
            sessionStorage.setItem('csrf_token', this.csrfToken);
        }
        return data;
    }

    // Menu endpoints
    async getCategories() {
        return this.fetchWithAuth('/menu/categories');
    }

    async getMenuItems(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/menu/items${query ? '?' + query : ''}`);
    }

    async getMenuItem(id) {
        return this.fetchWithAuth(`/menu/items/${id}`);
    }

    async getDiscounts() {
        return this.fetchWithAuth('/menu/discounts');
    }

    // Tables endpoints
    async getTables() {
        return this.fetchWithAuth('/tables');
    }

    async getTable(id) {
        return this.fetchWithAuth(`/tables/${id}`);
    }

    async updateTable(id, data) {
        return this.fetchWithAuth(`/tables/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    // Orders endpoints
    async getOrders(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/orders${query ? '?' + query : ''}`);
    }

    async getOrder(id) {
        return this.fetchWithAuth(`/orders/${id}`);
    }

    async createOrder(orderData) {
        return this.fetchWithAuth('/orders', {
            method: 'POST',
            body: orderData
        });
    }

    async updateOrderStatus(id, status) {
        return this.fetchWithAuth(`/orders/${id}/status`, {
            method: 'PUT',
            body: { status }
        });
    }

    async updateOrderItems(id, items, totals = {}) {
        return this.fetchWithAuth(`/orders/${id}/items`, {
            method: 'PUT',
            body: { items, ...totals }
        });
    }

    // Payments endpoints
    async processPayment(orderId, paymentData) {
        return this.fetchWithAuth(`/orders/${orderId}/pay`, {
            method: 'POST',
            body: paymentData
        });
    }

    async getReceipt(orderId) {
        return this.fetchWithAuth(`/receipts/${orderId}`);
    }

    // Cashflow endpoints
    async getCashflow(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/cashflow${query ? '?' + query : ''}`);
    }

    async createCashflowTransaction(data) {
        return this.fetchWithAuth('/cashflow', {
            method: 'POST',
            body: data
        });
    }

    // Cashier shift persistence endpoints (additive)
    async openShift(openingCash) {
        return this.fetchWithAuth('/cashflow/shift/open', {
            method: 'POST',
            body: { opening_cash: openingCash }
        });
    }

    async getCurrentShift(scope = null) {
        const params = scope ? `?scope=${scope}` : '';
        return this.fetchWithAuth(`/cashflow/shift/current${params}`);
    }

    async getShiftHistory(limit = 20) {
        return this.fetchWithAuth(`/cashflow/shift/history?limit=${limit}`);
    }

    async closeShift(data) {
        return this.fetchWithAuth('/cashflow/shift/close', {
            method: 'POST',
            body: data
        });
    }

    // Inventory endpoints
    async getInventoryItems(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/inventory/items${query ? '?' + query : ''}`);
    }

    async getInventoryItem(id) {
        return this.fetchWithAuth(`/inventory/items/${id}`);
    }

    async createInventoryItem(data) {
        return this.fetchWithAuth('/inventory/items', {
            method: 'POST',
            body: data
        });
    }

    async updateInventoryItem(id, data) {
        return this.fetchWithAuth(`/inventory/items/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteInventoryItem(id) {
        return this.fetchWithAuth(`/inventory/items/${id}`, {
            method: 'DELETE'
        });
    }

    async createStockMovement(data) {
        return this.fetchWithAuth('/inventory/movements', {
            method: 'POST',
            body: data
        });
    }

    async getStockAlerts() {
        return this.fetchWithAuth('/inventory/stock_alerts');
    }

    async getInventoryCategories() {
        return this.fetchWithAuth('/inventory/categories');
    }

    // Menu item CRUD endpoints
    async createMenuItem(data) {
        return this.fetchWithAuth('/menu/items', {
            method: 'POST',
            body: data
        });
    }

    async updateMenuItem(id, data) {
        return this.fetchWithAuth(`/menu/items/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteMenuItem(id) {
        return this.fetchWithAuth(`/menu/items/${id}`, {
            method: 'DELETE'
        });
    }

    // Waste endpoints
    async getWasteRecords(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/waste${query ? '?' + query : ''}`);
    }

    async createWasteRecord(data) {
        return this.fetchWithAuth('/waste', {
            method: 'POST',
            body: data
        });
    }

    async getBreakageRecords(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/breakage${query ? '?' + query : ''}`);
    }

    async createBreakageRecord(data) {
        return this.fetchWithAuth('/breakage', {
            method: 'POST',
            body: data
        });
    }

    async updateWasteRecord(id, data) {
        return this.fetchWithAuth(`/waste/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteWasteRecord(id) {
        return this.fetchWithAuth(`/waste/${id}`, {
            method: 'DELETE'
        });
    }

    async updateBreakageRecord(id, data) {
        return this.fetchWithAuth(`/breakage/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteBreakageRecord(id) {
        return this.fetchWithAuth(`/breakage/${id}`, {
            method: 'DELETE'
        });
    }

    // Delivery endpoints
    async getDeliveryRecords(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/delivery${query ? '?' + query : ''}`);
    }

    async createDeliveryRecord(data) {
        return this.fetchWithAuth('/delivery', {
            method: 'POST',
            body: data
        });
    }

    async updateDeliveryRecord(id, data) {
        return this.fetchWithAuth(`/delivery/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteDeliveryRecord(id) {
        return this.fetchWithAuth(`/delivery/${id}`, {
            method: 'DELETE'
        });
    }

    // Users endpoints
    async getUsers(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/users${query ? '?' + query : ''}`);
    }

    async getUser(id) {
        return this.fetchWithAuth(`/users/${id}`);
    }

    async createUser(data) {
        return this.fetchWithAuth('/users', {
            method: 'POST',
            body: data
        });
    }

    async updateUser(id, data) {
        return this.fetchWithAuth(`/users/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async changePassword(userId, data) {
        return this.fetchWithAuth(`/users/${userId}/password`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteUser(id) {
        return this.fetchWithAuth(`/users/${id}`, {
            method: 'DELETE'
        });
    }

    async getRoles() {
        return this.fetchWithAuth('/roles');
    }

    async getPermissions() {
        return this.fetchWithAuth('/permissions');
    }

    // Reports endpoints
    async getDailySales(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/reports/daily_sales${query ? '?' + query : ''}`);
    }

    async getTopItems(limit = 10) {
        return this.fetchWithAuth(`/reports/top_items?limit=${limit}`);
    }

    async getCashierDuties(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/reports/cashier_duties${query ? '?' + query : ''}`);
    }

    async getStockAlertsReport() {
        return this.fetchWithAuth('/reports/stock_alerts');
    }

    async getSalesByCategory(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.fetchWithAuth(`/reports/sales_by_category${query ? '?' + query : ''}`);
    }

    // Transaction History report (live orders/receipts join)
    async getTransactionHistory(query = '') {
        return this.fetchWithAuth(`/reports/transaction_history${query ? '?' + query : ''}`);
    }

    // Cashier Duty report (shift reconciliation)
    async getCashierDutyReport(query = '') {
        return this.fetchWithAuth(`/reports/cashier_duty${query ? '?' + query : ''}`);
    }

    async getDashboard() {
        return this.fetchWithAuth('/reports/dashboard');
    }

    // Cashier dashboard KPIs (login-only endpoint, additive)
    async getCashierSummary() {
        return this.fetchWithAuth('/reports/cashier_summary');
    }

    async getDashboardReport() {
        return this.fetchWithAuth('/reports/dashboard');
    }

    async getWasteUsers() {
        return this.fetchWithAuth('/waste/users');
    }

    async getBreakageUsers() {
        return this.fetchWithAuth('/breakage/users');
    }

    async getWasteInventoryItems() {
        return this.fetchWithAuth('/waste/inventory-items');
    }
}

class ApiError extends Error {
    constructor(message, status = 0, details = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.details = details;
    }
}

// Export singleton instance
window.api = new ApiClient();

// Also expose classes for direct use if needed
window.ApiClient = ApiClient;
window.ApiError = ApiError;