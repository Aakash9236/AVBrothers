# API Specification

## 1. Base Configuration
- Base URL: `https://api.avbrand.com/v1`
- Content-Type: `application/json`
- Authentication: `Authorization: Bearer <access_token>` (except public endpoints)
- All amounts returned in **paise** (integer) with a formatted display string
- All timestamps in ISO 8601 UTC format
- Pagination: cursor-based for large datasets, page-based for admin lists

## 2. Standard Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 500, "cursor": "..." },
  "message": "Operation successful"
}
```

Error response:
```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Product not found",
    "details": []
  },
  "statusCode": 404
}
```

## 3. Authentication Endpoints

### Public
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Register new customer |
| POST | `/auth/login` | Customer login |
| POST | `/auth/logout` | Logout (revoke refresh token) |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/forgot-password` | Send password reset email |
| POST | `/auth/reset-password` | Reset password with token |
| POST | `/auth/verify-email` | Verify email with OTP |
| POST | `/auth/send-otp` | Send mobile OTP |
| POST | `/auth/verify-otp` | Verify mobile OTP |

### Admin Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/admin/login` | Admin login (returns partial token) |
| POST | `/auth/admin/verify-totp` | Complete 2FA, get full admin token |
| POST | `/auth/admin/logout` | Admin logout |

## 4. Customer API Endpoints

### Users
| Method | Path | Description |
|---|---|---|
| GET | `/users/me` | Get current user profile |
| PATCH | `/users/me` | Update profile |
| GET | `/users/me/addresses` | List addresses |
| POST | `/users/me/addresses` | Add address |
| PUT | `/users/me/addresses/:id` | Update address |
| DELETE | `/users/me/addresses/:id` | Delete address |
| PATCH | `/users/me/addresses/:id/default` | Set default address |

### Categories
| Method | Path | Description |
|---|---|---|
| GET | `/categories` | Get category tree |
| GET | `/categories/:slug` | Get category with products |

### Products
| Method | Path | Description |
|---|---|---|
| GET | `/products` | List products (filters, sort, pagination) |
| GET | `/products/:slug` | Get product detail |
| GET | `/products/:slug/related` | Related products |
| GET | `/products/featured` | Featured products |
| GET | `/products/new-arrivals` | New arrivals |
| GET | `/products/best-sellers` | Best sellers |

### Search
| Method | Path | Description |
|---|---|---|
| GET | `/search?q=&category=&min_price=&max_price=&size=&color=` | Search products |
| GET | `/search/suggestions?q=` | Search suggestions |

### Cart
| Method | Path | Description |
|---|---|---|
| GET | `/cart` | Get cart |
| POST | `/cart/items` | Add item to cart |
| PATCH | `/cart/items/:id` | Update item quantity |
| DELETE | `/cart/items/:id` | Remove item |
| DELETE | `/cart` | Clear cart |
| POST | `/cart/merge` | Merge guest cart on login |
| POST | `/cart/coupon` | Apply coupon |
| DELETE | `/cart/coupon` | Remove coupon |

### Checkout
| Method | Path | Description |
|---|---|---|
| POST | `/checkout/validate` | Validate cart & compute final price |
| POST | `/checkout/place-order` | Create order + Razorpay order |
| POST | `/checkout/cod` | Place COD order |

### Orders
| Method | Path | Description |
|---|---|---|
| GET | `/orders` | List user orders |
| GET | `/orders/:orderNumber` | Get order detail |
| POST | `/orders/:id/cancel` | Request cancellation |

### Payments
| Method | Path | Description |
|---|---|---|
| POST | `/payments/verify` | Verify Razorpay payment (called by frontend) |
| POST | `/webhooks/razorpay` | Razorpay webhook (server-to-server) |

### Returns
| Method | Path | Description |
|---|---|---|
| POST | `/returns` | Create return/exchange request |
| GET | `/returns/:id` | Get return status |

### Reviews
| Method | Path | Description |
|---|---|---|
| GET | `/products/:id/reviews` | Get product reviews |
| POST | `/products/:id/reviews` | Submit review |

### Wishlist
| Method | Path | Description |
|---|---|---|
| GET | `/wishlist` | Get wishlist |
| POST | `/wishlist` | Add product to wishlist |
| DELETE | `/wishlist/:productId` | Remove from wishlist |

### CMS
| Method | Path | Description |
|---|---|---|
| GET | `/cms/homepage` | Get homepage sections |
| GET | `/cms/banners` | Get active banners |

## 5. Admin API Endpoints (all require admin JWT)

### Product Management
| Method | Path | Description |
|---|---|---|
| GET | `/admin/products` | List products (search, filter, paginate) |
| POST | `/admin/products` | Create product |
| GET | `/admin/products/:id` | Get product |
| PUT | `/admin/products/:id` | Update product |
| DELETE | `/admin/products/:id` | Soft delete product |
| POST | `/admin/products/:id/images` | Upload product images |
| DELETE | `/admin/products/:id/images/:imageId` | Delete image |
| POST | `/admin/products/:id/variants` | Add variant |
| PUT | `/admin/products/:id/variants/:variantId` | Update variant |
| DELETE | `/admin/products/:id/variants/:variantId` | Delete variant |

### Inventory
| Method | Path | Description |
|---|---|---|
| GET | `/admin/inventory` | List inventory (with low-stock filter) |
| PATCH | `/admin/inventory/:variantId` | Manual stock adjustment |
| GET | `/admin/inventory/:variantId/movements` | Stock movement history |

### Orders
| Method | Path | Description |
|---|---|---|
| GET | `/admin/orders` | List all orders |
| GET | `/admin/orders/:id` | Order detail |
| PATCH | `/admin/orders/:id/status` | Update order status |
| POST | `/admin/orders/:id/shipment` | Create shipment |
| POST | `/admin/orders/:id/refund` | Process refund |

### CMS
| Method | Path | Description |
|---|---|---|
| GET | `/admin/cms/sections` | List homepage sections |
| POST | `/admin/cms/sections` | Create section |
| PUT | `/admin/cms/sections/:id` | Update section |
| DELETE | `/admin/cms/sections/:id` | Delete section |
| PATCH | `/admin/cms/sections/reorder` | Reorder sections |

### Analytics
| Method | Path | Description |
|---|---|---|
| GET | `/admin/analytics/dashboard` | Dashboard KPIs |
| GET | `/admin/analytics/sales` | Sales report |
| GET | `/admin/analytics/products` | Product performance |
| GET | `/admin/analytics/inventory` | Inventory report |
| GET | `/admin/analytics/customers` | Customer report |

## 6. Rate Limits
| Endpoint Group | Limit |
|---|---|
| Auth (login, register) | 10 req / 15 min per IP |
| OTP send | 3 req / 10 min per phone |
| Public product browsing | 300 req / min per IP |
| Authenticated customer APIs | 120 req / min per user |
| Admin APIs | 300 req / min per admin |
| Webhooks | No limit (verified by signature) |
