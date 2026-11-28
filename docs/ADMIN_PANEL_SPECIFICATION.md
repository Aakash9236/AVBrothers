# Admin Panel Specification

## 1. Overview
The Admin Panel is a separate Next.js application (`apps/admin`) that serves as the complete business operations center. All business-critical operations must be performable from the admin panel without code changes.

## 2. Navigation Structure

```
Dashboard
├── Overview (KPIs, charts)
├── Sales Analytics
└── Live Activity

Catalog
├── Products
│   ├── All Products
│   ├── Create Product
│   └── Product Attributes
├── Categories
│   ├── Category Tree
│   └── Manage Attributes
├── Collections
├── Variants
└── Media Library

Inventory
├── Stock Overview
├── Low Stock Alerts
├── Stock Adjustments
└── Movement History

Pricing
├── Price Rules
└── Scheduled Pricing

Promotions
├── Offers
├── Coupon Codes
└── Offer Analytics

Orders
├── All Orders
├── Pending Payment
├── To Process
├── Shipped
└── Cancelled

Customers
├── Customer List
├── Customer Detail
└── Reviews (Moderation)

Returns & Exchanges
├── Return Requests
└── Exchange Requests

Payments & Refunds
├── Payment Records
└── Refund Management

Shipping
├── Shipment Configuration
├── Pincode Management
└── Carrier Settings

Homepage CMS
├── Sections Manager
├── Banners
└── Collections Spotlight

SEO & Content
├── SEO Settings
└── Meta Management

Notifications
├── Email Templates
└── SMS Templates

Staff
├── Admin Users
├── Roles & Permissions
└── Audit Logs

Settings
├── Business Settings
├── Payment Settings
├── Shipping Settings
└── General Configuration
```

## 3. Key Admin Screens

### 3.1 Dashboard
- KPI cards: Total Revenue (today/week/month), Orders, New Customers, AOV
- Sales trend line chart (filterable by period)
- Recent orders table (last 10)
- Low stock alerts widget
- Top 5 products by revenue

### 3.2 Product List
- Searchable, filterable data table
- Columns: Image, Title, SKU, Category, Status, Stock, Price, Actions
- Bulk actions: Activate, Archive, Delete
- Quick status toggle inline
- Export to CSV

### 3.3 Product Create/Edit
Multi-step form:
1. **Basic Info**: Title, slug (auto-gen), category, status, tags
2. **Description**: Rich text editor (Tiptap or similar)
3. **Media**: Drag-and-drop image upload, reorder, cover image selection
4. **Attributes**: Dynamic attribute fields based on category template
5. **Variants**: Attribute selector → auto-generate variant combinations, edit per-variant SKU/price/stock
6. **SEO**: Meta title, description, OG image
7. **Publishing**: Status, featured flags, sort order

### 3.4 Inventory Management
- Table: SKU, Product, Variant, On Hand, Reserved, Available, Sold, Low Stock Threshold
- Click to view movement history
- Inline stock adjustment button with reason dropdown
- Low stock filter
- Export report

### 3.5 Homepage CMS
- Visual list of sections with toggle, reorder (drag handles), and edit buttons
- Section editor: type, title, subtitle, CTA, image upload, product/category picker, date range
- Preview before publish
- Section types: Hero Banner, Promo Banner, Featured Categories, Featured Products, New Arrivals, Trending, Collection Spotlight, Custom HTML

### 3.6 Order Management
- Full order detail with timeline
- Status progression buttons
- Shipment creation modal (integrates Shiprocket)
- Refund initiation
- Invoice download

## 4. UI/UX Standards for Admin
- Color scheme: White + Slate gray surfaces + Brand accent for primary actions
- Typography: Inter (clean, readable, information-dense)
- Table rows: compact density with hover highlights
- Form patterns: Inline validation, autosave drafts for products
- Loading states: Skeleton loaders for tables, spinners for mutations
- Empty states: Illustrated empty states with clear CTAs
- Confirmation dialogs: Destructive actions require type-to-confirm for safety
- Notifications: Toast system (top-right), error toasts persist until dismissed
- Responsive: Functional on 1024px+ (tablets), optimized for 1440px+ (desktop)
