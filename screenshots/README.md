# Screenshots Guide

Attach the following screenshots to this folder for documentation:

## Required Screenshots

| Filename | Description | Page/Feature |
|----------|-------------|--------------|
| `01-login.png` | Login screen with demo credentials hint | `login.html` |
| `02-fifo-table-queue.png` | Cashier POS showing FIFO table queue (occupied tables at top, available below) | `cashier.html` - Tables tab |
| `03-occupied-table-tax-modal.png` | Occupied table with cart open, showing VAT (12%) + Service Charge (6%) breakdown in receipt preview | `cashier.html` - Receipt Preview modal |
| `04-receipt-preview.png` | Full receipt preview with line items, discounts, tax computation, grand total | `cashier.html` - Receipt Preview |
| `05-daily-inventory.png` | Admin Daily Inventory 11-column report with Difference column highlighted | `admin.html` - Daily Inventory tab |
| `06-delivery-orders.png` | Delivery Orders list with inline editing (confirmed status, editable qty, rejects, minimum columns) | `admin.html` - Delivery Orders tab |

## Optional Screenshots

| Filename | Description |
|----------|-------------|
| `07-admin-inventory.png` | Admin Inventory management with stock alerts |
| `08-waste-breakage.png` | Waste & Breakage logging forms |
| `09-reports.png` | Reports dashboard (daily sales, top items) |
| `10-users-management.png` | Users/Roles/Permissions management |

## Capture Guidelines

- **Resolution**: 1920×1080 or 1366×768 minimum
- **Format**: PNG (preferred) or JPG
- **Browser**: Chrome/Edge with dev tools closed
- **Data**: Use realistic sample data (not empty tables)
- **Theme**: Light mode (default)

## How to Add

1. Take screenshot
2. Save to `screenshots/` folder with exact filename above
3. Commit with `git add screenshots/`
4. Screenshots will appear in GitHub README automatically