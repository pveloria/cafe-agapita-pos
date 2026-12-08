# Cafe Agapita — POS & Inventory Management System

A complete Point of Sale (POS) and Inventory Management system for a Philippine cafe, built with vanilla PHP/JavaScript on XAMPP.

---

## 1. Project Purpose & Features

**Cafe Agapita** is a full-stack web application for managing a small-to-medium cafe in the Philippines. It handles the complete workflow from table management through order taking, payment processing, inventory tracking, and daily reporting.

### Core Features

| Module | Capabilities |
|--------|--------------|
| **Cashier POS** | FIFO table queue, categorized menu (Kitchen/Beverage/Cake), discounts (Senior/PWD/Promo/Employee), multi-payment (Cash/GCash/Card), receipt preview with Philippine VAT (12%) + 6% Service Charge |
| **Admin Dashboard** | Inventory CRUD (3 categories), stock movements, low-stock alerts, waste & breakage logging |
| **Daily Inventory** | 11-column read-only report (Beginning → Deliveries → Transfers In → Total Available → Sales → Waste → Breakage → Transfers Out → Rejects → Ending → Final Count), auto-computed Difference, waste auto-sync from Waste Log |
| **Delivery Orders** | Inline editing, status workflow (pending → confirmed → completed/cancelled), confirmed qty edits auto-create inventory movements, rejects & minimum reorder tracking |
| **Reports** | Daily sales, top-selling items, cashier duty logs, sales by category, stock alerts |
| **User Management** | Role-based access (Admin/Manager/Cashier), granular permissions, password reset |

### Tech Stack

- **Frontend**: HTML5, CSS3 (custom properties, responsive), Vanilla ES6 JavaScript (IIFE modules)
- **Backend**: PHP 8.0+, PDO (MariaDB/MySQL), REST-style API
- **Server**: Apache (XAMPP)
- **Database**: MariaDB 10.11+ / MySQL 8.0+, `utf8mb4`, timezone `Asia/Manila` (+08:00)
- **Auth**: PHP sessions + CSRF tokens (`X-CSRF-Token` header)
- **No external dependencies** — zero npm/composer packages required for runtime

---

## 2. Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| **XAMPP** | Latest | Apache + MySQL/MariaDB |
| **PHP** | 8.0+ | `pdo_mysql`, `json`, `session` extensions enabled |
| **MariaDB/MySQL** | 10.5+ / 8.0+ | `utf8mb4` collation |
| **Browser** | Modern | Chrome 90+, Firefox 88+, Edge 90+, Safari 14+ |

> **Windows paths used in this guide assume XAMPP installed at `C:/xampp/`.** Adjust if your installation differs.

---

## 3. Environment & Config Setup

### 3.1 Copy Configuration Template

```bash
cd C:/xampp/htdocs/new_cafe_agapita
copy config\config.example.php config.php
```

### 3.2 Edit `config.php` with Your Credentials

```php
<?php
return [
    'db_host' => '127.0.0.1',        // or 'localhost'
    'db_name' => 'new_cafe_agapita_db',
    'db_user' => 'root',              // your MySQL user
    'db_pass' => '',                  // your MySQL password (empty for default XAMPP)
    'db_charset' => 'utf8mb4',
    'db_timezone' => '+08:00',
    'db_collation' => 'utf8mb4_general_ci',
    // ... rest of config
];
```

> **Security**: `config.php` is in `.gitignore` — never commit real credentials.

---

## 4. Database Setup

### Option A: phpMyAdmin (GUI)

1. Open `http://localhost/phpmyadmin`
2. Create database: `new_cafe_agapita_db` (collation: `utf8mb4_general_ci`)
3. Select the database → **Import** tab
4. Choose file: `database/new_cafe_agapita_db.sql`
5. Click **Go**

### Option B: MySQL CLI

```bash
cd C:/xampp/htdocs/new_cafe_agapita
C:/xampp/mysql/bin/mysql.exe -u root -p new_cafe_agapita_db < database/new_cafe_agapita_db.sql
```

### Verify Import

```bash
C:/xampp/mysql/bin/mysql.exe -u root -p -e "USE new_cafe_agapita_db; SHOW TABLES;"
```

Should show 20+ tables including: `users`, `menu_items`, `categories`, `tables`, `orders`, `order_items`, `payments`, `inventory_items`, `inventory_movements`, `daily_inventory_logs`, `waste_logs`, `breakage_logs`, `delivery_orders`, `roles`, `permissions`, `role_permissions`, `audit_logs`, and analytics views.

---

## 5. Run Instructions

### 5.1 Start XAMPP Services

Open **XAMPP Control Panel** → Start **Apache** and **MySQL**

### 5.2 Access the Application

Open browser: **`http://localhost/new_cafe_agapita/login.html`**

### 5.3 Demo Login Accounts

| Role | Username | Password | Redirects To |
|------|----------|----------|--------------|
| **Admin** | `admin` | `password` | `admin.html` |
| **Cashier** | `cashier` | `cashier123` | `cashier.html` |

> Additional users can be created via Admin → Users Management.

---

## 6. Test Instructions

See **[`tests/VERIFICATION_CHECKLIST.md`](tests/VERIFICATION_CHECKLIST.md)** for comprehensive manual test cases covering:

1. **Login & RBAC** — Role-based redirects, session persistence, CSRF
2. **FIFO Table Queue** — Occupied-first sorting, 30s auto-sync
3. **Stock Deduction & Receipt Preview** — Cart, discounts, VAT/SC computation, payment flows, inventory deduction
4. **Daily Inventory** — 11-column report, Difference auto-compute, waste auto-sync, Final Count editing
5. **Inline Delivery Orders** — Status workflow, confirmed qty edits → inventory movements, rejects/minimum columns

Run through each section and mark Pass/Fail. All tests should pass before considering the system production-ready.

---

## 7. Known Limitations

| Limitation | Impact | Workaround |
|------------|--------|------------|
| **Local XAMPP deployment only** | No Docker/production container config | Deploy manually to LAMP/LEMP stack |
| **Simulated receipt print** | Browser `window.print()` preview only | Connect thermal printer via browser print dialog |
| **No modifier/options on menu items** | Can't add "less sugar", "extra rice" | Add as separate menu items |
| **Inventory categories table missing** | Uses hardcoded `'Uncategorized'` | Create `inventory_categories` table if needed |
| **Legacy orders may have `total_amount = 0`** | Reports use `/1.12` fallback for VAT-exclusive | Run data migration script |
| **Analytics views are placeholder** | `analytics_daily_sales`, `analytics_top_items` return NULLs | Create materialized views or fix `reports.php` queries |
| **`daily_inventory_logs` missing columns** | `transfer_out`, `rejects`, `minimum` not in schema | Run `ALTER TABLE` to add columns |
| **Payments table lacks `received_by`** | Joins via `orders.cashier_id` instead | Add column if direct tracking needed |
| **No API pagination on some endpoints** | Large datasets load fully | Add `page`/`per_page` params where needed |
| **Single-threaded PHP** | No concurrent request handling | Use PHP-FPM + Nginx for production |

---

## Project Structure

```
new_cafe_agapita/
├── api/                    # REST API endpoints
│   ├── index.php           # Router
│   ├── auth.php            # Login, logout, me, csrf
│   ├── menu.php            # Categories, items, discounts
│   ├── tables.php          # Dining tables (FIFO)
│   ├── orders.php          # Orders CRUD, status
│   ├── payments.php        # Payment processing, receipts
│   ├── cashflow.php        # Cash in/out
│   ├── inventory.php       # Items, movements, stock alerts, daily inventory
│   ├── waste.php           # Waste & breakage
│   ├── delivery.php        # Delivery orders (inline edit)
│   ├── users.php           # Users, roles, permissions
│   └── reports.php         # Analytics endpoints
├── includes/               # PHP helpers
│   ├── bootstrap.php       # App init, config, DB
│   ├── database.php        # PDO wrapper
│   ├── auth.php            # Session, password, permissions
│   ├── security.php        # CSRF, CORS, headers
│   ├── validation.php      # Input validation
│   └── helpers.php         # Formatting, display
├── assets/                 # Images, icons
├── config/                 # Configuration templates
│   └── config.example.php  # Copy to config.php
├── database/
│   └── new_cafe_agapita_db.sql  # Schema + seed data
├── docs/
│   └── SYSTEM_OVERVIEW.md  # Architecture deep-dive
├── tests/
│   └── VERIFICATION_CHECKLIST.md  # Manual test cases
├── screenshots/            # UI screenshots (see screenshots/README.md)
├── .htaccess               # URL rewriting, security headers
├── api-client.js           # Shared API fetch wrapper
├── cashier-api.js          # Cashier POS API integration
├── admin-api.js            # Admin panel API integration
├── login.html/.js/.css     # Login page
├── cashier.html/.js/.css   # Cashier POS
├── admin.html/.js/.css     # Admin dashboard
├── composer.json           # PHP dependency manifest
└── .gitignore              # Excludes config.php, AI files, etc.
```

---

## API Quick Reference

Base URL: `http://localhost/new_cafe_agapita/api/`

All requests require `credentials: 'include'` and `X-CSRF-Token` header (except `/auth/login`, `/auth/csrf`).

```javascript
// Example: Fetch menu items
const res = await fetch('/api/menu/items', {
  credentials: 'include',
  headers: { 'X-CSRF-Token': sessionStorage.getItem('csrf_token') }
});
const { ok, data, error } = await res.json();
```

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login (username, password) |
| POST | `/auth/logout` | Logout |
| GET | `/auth/me` | Current user + permissions |
| GET | `/auth/csrf` | Fresh CSRF token |
| GET | `/menu/categories` | All categories |
| GET | `/menu/items` | Items (filter: `category_id`, `search`) |
| GET | `/tables` | Tables (FIFO ordered) |
| POST | `/orders` | Create order |
| PUT | `/orders/{id}/status` | Update status |
| POST | `/orders/{id}/pay` | Process payment |
| GET | `/inventory/items` | Inventory items |
| POST | `/inventory/movements` | Record stock movement |
| GET | `/inventory/daily_inventory` | Daily inventory report |
| POST | `/inventory/daily_inventory` | Save daily inventory |
| GET | `/delivery` | Delivery orders |
| PUT | `/delivery/{id}` | Update delivery (inline edit) |
| GET | `/reports/daily_sales` | Daily sales report |

Full endpoint list in [`docs/SYSTEM_OVERVIEW.md`](docs/SYSTEM_OVERVIEW.md).

---

## License

MIT License — see [LICENSE](LICENSE) if present, otherwise free for commercial and personal use.

---

## Support

For issues, check:
1. XAMPP Apache/MySQL running?
2. `config.php` has correct DB credentials?
3. Database imported without errors?
4. Browser console for JS errors (F12)
5. PHP error log: `C:/xampp/php/logs/php_error_log`

---

*Built for Cafe Agapita — a taste of home in every cup.*