# Cafe Agapita - Manual Verification Checklist

## Test Environment
- **URL**: `http://localhost/new_cafe_agapita/login.html`
- **Database**: `new_cafe_agapita_db` (imported from `database/new_cafe_agapita_db.sql`)
- **XAMPP**: Apache + MySQL running

---

## 1. Login & RBAC

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 1.1 | Open login page | Login form loads, no errors | |
| 1.2 | Login as `admin` / `password` | Redirects to `admin.html`, session cookie set | |
| 1.3 | Verify admin nav | Sees: Inventory, Daily Inventory, Delivery Orders, Waste, Breakage, Reports, Users | |
| 1.4 | Logout, login as `cashier` / `cashier123` | Redirects to `cashier.html` | |
| 1.5 | Verify cashier nav | Sees: Menu, Tables, Cart, Payment, Receipt | |
| 1.6 | Try admin URL as cashier | Redirects to login or shows 403 | |
| 1.7 | Session persists on refresh | Stays logged in after F5 | |
| 1.8 | CSRF token in sessionStorage | `csrf_token` present after login | |

---

## 2. FIFO Table Queue (Cashier)

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 2.1 | Open cashier.html | Tables load, sorted by status | |
| 2.2 | Occupy Table 1 (create order) | Table 1 shows "Occupied", moves to top | |
| 2.3 | Occupy Table 2 | Table 2 shows below Table 1 (older first) | |
| 2.4 | Complete Table 1 payment | Table 1 returns to "Available" section | |
| 2.5 | Available tables alphabetical | Table 1, 2, 3... in order | |
| 2.6 | 30s auto-sync | Table statuses refresh without reload | |

---

## 3. Stock Deduction & Receipt Preview (Cashier)

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 3.1 | Select available table | Table highlighted, cart enabled | |
| 3.2 | Add Kitchen item (e.g., "Adobo Rice") | Item appears in cart, qty editable | |
| 3.3 | Add Beverage item (e.g., "Iced Coffee") | Item appears in cart | |
| 3.4 | Apply Senior/PWD discount (20%) | Discount row appears, subtotal updates | |
| 3.5 | Click "Preview Receipt" | Modal shows: Subtotal, VAT 12%, SC 6%, Grand Total | |
| 3.6 | Verify VAT computation | VAT = (Subtotal - Discount) × 0.12 | |
| 3.7 | Verify Service Charge | SC = (Subtotal - Discount) × 0.06 | |
| 3.8 | Process Cash payment (exact) | Success toast, receipt prints, table released | |
| 3.9 | Process GCash payment | Reference number required, then success | |
| 3.10 | Check inventory after sale | Stock deducted for sold items | |

---

## 4. Daily Inventory (Admin)

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 4.1 | Open admin.html → Daily Inventory tab | 11-column table loads | |
| 4.2 | Verify columns | Beginning, Deliveries, Transfers In, Total Avail, Sales, Waste, Breakage, Transfers Out, Rejects, Ending, Final Count | |
| 4.3 | Verify Difference column | Diff = Ending − Final Count (auto) | |
| 4.4 | Add waste record (Waste tab) | Daily Inventory Waste column updates on refresh | |
| 4.5 | Add breakage record | Daily Inventory Breakage column updates | |
| 4.6 | Edit Final Count cell | Difference recalculates instantly | |
| 4.7 | Save Daily Inventory | POST succeeds, data persists | |

---

## 5. Inline Delivery Orders Editing (Admin)

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 5.1 | Open admin.html → Delivery Orders tab | List loads with status badges | |
| 5.2 | Create new delivery order (pending) | Row appears with "pending" badge | |
| 5.3 | Click status → change to "confirmed" | Status updates, qty fields become editable | |
| 5.4 | Edit confirmed qty (increase) | On blur: inventory_movements created (+stock, type: delivery) | |
| 5.5 | Edit confirmed qty (decrease) | On blur: inventory_movements created (adjustment, -stock) | |
| 5.6 | Set status to "completed" | Row locked, no further edits | |
| 5.7 | Set status to "cancelled" | Row locked, stock reverted if confirmed | |
| 5.8 | Verify Rejects column | Tracks rejected qty separately | |
| 5.9 | Verify Minimum column | Shows reorder level per item | |

---

## 6. Cross-Cutting Checks

| Step | Action | Expected Result | Pass/Fail |
|------|--------|-----------------|-----------|
| 6.1 | API errors show user-friendly toasts | No raw JSON errors in UI | |
| 6.2 | Loading states on async operations | Spinners/disabled buttons during fetch | |
| 6.3 | Responsive layout (mobile width) | Tables scroll, modals fit screen | |
| 6.4 | Dark/light theme toggle (if implemented) | Persists preference | |
| 6.5 | Browser console clean | No JS errors on normal workflows | |

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| QA Lead | | | |
| Developer | | | |