# Cafe Agapita - System Overview

## Architecture

**Frontend**: Vanilla HTML/CSS/JavaScript (ES6 modules)
**Backend**: PHP 8+ with PDO (MariaDB/MySQL)
**Server**: Apache via XAMPP
**Database**: `new_cafe_agapita_db` (utf8mb4, Asia/Manila timezone)

---

## Role-Based Workflows

### Cashier POS (`cashier.html`)

1. **Login** → Redirects to POS dashboard
2. **FIFO Table Queue** → Tables displayed in order: *Occupied (oldest first)* → *Available*
3. **Order Flow**:
   - Select table → Add items from menu (categorized: Kitchen, Beverage, Cake/Pastry)
   - Apply discounts (Senior/PWD, Promo, Employee)
   - Preview receipt with Philippine VAT (12%) + 6% Service Charge computation
   - Process payment (Cash/GCash/Card) → Auto-print receipt preview
   - Table auto-releases on payment completion
4. **Periodic Sync** (30s): Table statuses, cashflow balance

### Admin Dashboard (`admin.html`)

1. **Inventory Management**:
   - Kitchen, Beverage, Cake/Pastry items with stock levels
   - Low stock alerts (auto-refresh 60s)
   - Stock movements (In/Out/Adjustment/Waste/Transfer)
2. **Daily Inventory** (Read-only 11-column report):
   - Beginning → Deliveries → Transfers In → Total Available
   - Sales → Waste → Breakage → Transfers Out → Rejects → Ending
   - **Difference** = Ending − Final Count (auto-computed)
   - Waste auto-syncs from Waste Log on GET
3. **Delivery Orders** (Inline editing):
   - Status flow: `pending` → `confirmed` → `completed`/`cancelled`
   - **Confirmed** qty edits → auto `inventory_movements` (type: delivery, +stock)
   - Rejects tracked separately; minimum reorder level per item
4. **Waste & Breakage Logs**: Record with reason, auto-deducts stock
5. **Reports**: Daily sales, top items, cashier duties, sales by category

---

## Philippine Tax Computation

```
Subtotal = Σ(item_price × quantity) - Discounts
VAT (12%) = Subtotal × 0.12
Service Charge (6%) = Subtotal × 0.06
Grand Total = Subtotal + VAT + Service Charge
```

- **Tax-inclusive pricing** supported via config (`tax_inclusive: true`)
- Receipt shows line-by-line breakdown

---

## FIFO Table Queue Logic

```
Tables sorted by:
1. Occupied tables: oldest `occupied_at` timestamp first
2. Available tables: alphabetical by table_number
```

Cashier sees longest-waiting occupied tables at top for priority service.

---

## Key API Endpoints

| Module | Endpoints |
|--------|-----------|
| Auth | `/auth/login`, `/auth/logout`, `/auth/me`, `/auth/csrf` |
| Menu | `/menu/categories`, `/menu/items`, `/menu/discounts` |
| Tables | `/tables`, `/tables/{id}` (FIFO ordered) |
| Orders | `/orders`, `/orders/{id}`, `POST /orders`, `PUT /orders/{id}/status` |
| Payments | `POST /orders/{id}/pay`, `/receipts/{orderId}` |
| Inventory | `/inventory/items`, `/inventory/movements`, `/inventory/stock_alerts` |
| Daily Inv | `/inventory/daily_inventory` (GET/POST) |
| Waste | `/waste`, `/breakage` |
| Delivery | `/delivery` (CRUD + inline qty edit on confirmed) |
| Users | `/users`, `/roles`, `/permissions` |
| Reports | `/reports/daily_sales`, `/reports/top_items`, etc. |

---

## Session & Security

- **Session-based** auth with `cafec_agapita_session` cookie
- **CSRF protection**: Token in `X-CSRF-Token` header (auto-refreshed on login)
- **Credentials**: `credentials: 'include'` required on all fetch requests
- **Shared session path**: `/` enables cross-subdirectory session sharing
- **Roles**: `admin`, `manager`, `cashier` with granular permissions

---

## Database Notes

- `users.password` column (not `password_hash`) — uses `password_hash()`/`password_verify()`
- `role_permissions` keyed on `role_name`
- Legacy orders may have `total_amount = 0` → fallback: `total_amount / 1.12` for VAT-exclusive
- Views `analytics_daily_sales`, `analytics_top_items` may need creation
- `daily_inventory_logs` requires `transfer_out`, `rejects`, `minimum` columns