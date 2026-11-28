# Customer Website Specification

## 1. Pages & Routes

### Public Pages
| Route | Page | Rendering |
|---|---|---|
| `/` | Homepage | ISR (60s) |
| `/[category]` | Category listing | ISR (30s) |
| `/[category]/[subcategory]` | Subcategory listing | ISR (30s) |
| `/products/[slug]` | Product detail | ISR (30s), on-demand revalidate |
| `/search` | Search results | SSR |
| `/collections/[slug]` | Collection page | ISR |
| `/new-arrivals` | New arrivals | ISR |
| `/sale` | Sale products | ISR |

### Auth Pages (SSR / CSR)
| Route | Page |
|---|---|
| `/auth/login` | Login |
| `/auth/register` | Register |
| `/auth/forgot-password` | Forgot password |
| `/auth/reset-password` | Reset password |
| `/auth/verify-email` | Email verification |

### Protected Customer Pages
| Route | Page |
|---|---|
| `/account` | Account overview |
| `/account/orders` | Order history |
| `/account/orders/[id]` | Order detail + tracking |
| `/account/wishlist` | Wishlist |
| `/account/addresses` | Address book |
| `/account/profile` | Edit profile |

### Cart & Checkout
| Route | Page |
|---|---|
| `/cart` | Shopping cart |
| `/checkout` | Checkout (address → shipping → payment) |
| `/checkout/success` | Order success |

### Static Pages
| Route | Page |
|---|---|
| `/about` | About the brand |
| `/contact` | Contact us |
| `/faq` | FAQs |
| `/size-guide` | Size guide |
| `/returns-policy` | Returns & exchanges policy |
| `/privacy-policy` | Privacy policy |
| `/terms` | Terms of service |

## 2. Component Architecture

### Layout Components
- `RootLayout` — font, metadata, providers
- `Header` — responsive nav, cart icon, search
- `Footer` — links, newsletter, social
- `MobileNav` — slide-in mobile menu
- `SearchModal` — full-screen search overlay

### Product Components
- `ProductCard` — grid card with quick-add
- `ProductGrid` — responsive grid layout
- `ProductGallery` — image carousel with zoom
- `ProductInfo` — price, variants, add-to-cart
- `VariantSelector` — size/color picker
- `SizeGuideModal` — popup size chart
- `ReviewList` / `ReviewForm`
- `RelatedProducts`

### Cart Components
- `CartDrawer` — slide-over cart (always accessible)
- `CartItem` — with quantity controls
- `CartSummary` — subtotal, discount, shipping, total

### Checkout Components
- `CheckoutStepper` — multi-step progress
- `AddressStep` — select/add address
- `ShippingStep` — shipping options
- `PaymentStep` — Razorpay integration
- `OrderSummary` — always visible sidebar

## 3. Design Language

### Typography
- **Display**: Playfair Display — headlines, hero text
- **Body**: Inter — all body text, UI elements
- **Mono**: JetBrains Mono — SKU codes, order numbers

### Color System (Fashion Premium Palette)
```css
/* Brand Tokens */
--color-brand-900: #1a1209;    /* Deep espresso — primary text, logo */
--color-brand-700: #3d2b1f;    /* Rich dark brown — primary buttons */
--color-brand-500: #8b6914;    /* Warm gold — accent, highlights */
--color-brand-300: #d4a853;    /* Light gold — hover states */
--color-brand-100: #f7f0e3;    /* Cream — section backgrounds */

/* Neutrals */
--color-surface-primary: #fdfaf6;    /* Warm white — page background */
--color-surface-secondary: #f4ede3;  /* Light cream — cards, sections */
--color-surface-tertiary: #ede4d8;   /* Muted — borders, dividers */

/* Text */
--color-text-primary: #1a1209;    /* Primary content */
--color-text-secondary: #5c4a3a;  /* Secondary, captions */
--color-text-muted: #9c8878;      /* Placeholder, disabled */
--color-text-inverse: #fdfaf6;    /* On dark backgrounds */

/* Semantic */
--color-success: #2d6a4f;
--color-warning: #b5451b;
--color-error: #c62828;
--color-info: #1565c0;
```

## 4. Mobile Experience
- Full-screen mobile navigation drawer
- Bottom navigation bar on mobile (Home, Search, Cart, Account)
- Swipeable product image galleries
- Large touch targets (min 44px)
- Sticky add-to-cart bar on product pages
- Mobile-optimized filters (bottom sheet)
- Cart drawer accessible from any page

## 5. Performance Standards
- LCP < 2.5s on 4G mobile
- FID < 100ms
- CLS < 0.1
- Product images: WebP with responsive sizes attribute
- Lazy load below-fold images
- Preload critical above-fold images
- Next.js Image component for all product images
