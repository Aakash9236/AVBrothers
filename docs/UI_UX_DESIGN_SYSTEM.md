# UI/UX Design System

## 1. Design Philosophy
The AV Brand visual identity is **warm, premium, and editorial** — inspired by luxury fashion houses but accessible and modern. The design should feel like high-quality print editorial translated to digital.

**Core principles**:
- **Restraint over decoration** — negative space is a feature
- **Typography leads** — type hierarchy communicates before visuals
- **Warmth not coldness** — cream/gold tones over stark white/black
- **Editorial rhythm** — varied layout patterns prevent monotony
- **Touch-first** — mobile is the primary customer interface

## 2. Color Tokens (Tailwind CSS Extension)

```js
// tailwind.config.ts (storefront)
colors: {
  brand: {
    50:  '#fdf8f0',
    100: '#f7f0e3',
    200: '#edd9bb',
    300: '#d4a853',
    400: '#c08c35',
    500: '#8b6914',
    600: '#6b500f',
    700: '#3d2b1f',
    800: '#2a1d14',
    900: '#1a1209',
  },
  surface: {
    primary:   '#fdfaf6',
    secondary: '#f4ede3',
    tertiary:  '#ede4d8',
    inverse:   '#1a1209',
  },
  text: {
    primary:   '#1a1209',
    secondary: '#5c4a3a',
    muted:     '#9c8878',
    inverse:   '#fdfaf6',
    link:      '#8b6914',
  },
  border: {
    subtle:  '#ede4d8',
    default: '#d4c4b4',
    strong:  '#9c8878',
  },
}
```

## 3. Typography Scale

```css
/* Font imports — Google Fonts */
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400&display=swap');
```

```css
/* Type scale */
.text-display-2xl { font: 700 4.5rem/1.1 'Playfair Display'; letter-spacing: -0.02em; }
.text-display-xl  { font: 700 3.75rem/1.1 'Playfair Display'; }
.text-display-lg  { font: 600 3rem/1.15 'Playfair Display'; }
.text-display-md  { font: 600 2.25rem/1.2 'Playfair Display'; }
.text-display-sm  { font: 600 1.875rem/1.25 'Playfair Display'; }

.text-body-xl   { font: 400 1.25rem/1.75 'Inter'; }
.text-body-lg   { font: 400 1.125rem/1.75 'Inter'; }
.text-body-md   { font: 400 1rem/1.6 'Inter'; }
.text-body-sm   { font: 400 0.875rem/1.5 'Inter'; }
.text-body-xs   { font: 400 0.75rem/1.4 'Inter'; }

.text-label-lg  { font: 500 0.875rem/1 'Inter'; letter-spacing: 0.08em; text-transform: uppercase; }
.text-label-sm  { font: 500 0.75rem/1 'Inter'; letter-spacing: 0.1em; text-transform: uppercase; }
```

## 4. Spacing System
Based on 4px grid: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128`

## 5. Component Specifications

### Button
```
Primary:    bg-brand-700, text-brand-50, hover:bg-brand-800, active:bg-brand-900
            font: Inter 500 14px, letter-spacing 0.08em, uppercase
            padding: 12px 32px, border-radius: 2px (sharp corners for fashion aesthetic)

Secondary:  border-brand-700 1px, text-brand-700, hover:bg-brand-100

Ghost:      text-brand-700, hover:bg-brand-50

Danger:     bg-error, text-white, hover:bg-error/90

Sizes: sm(10px 20px), md(12px 32px), lg(14px 40px)
Loading state: spinner replaces text, same dimensions
Disabled: opacity-40, cursor-not-allowed
```

### Product Card
```
Aspect ratio: 3:4 (portrait, fashion standard)
Image: cover fit, smooth zoom on hover (transform scale-105, 400ms ease)
Quick-add button: appears on hover, slides up from bottom
Price display: Selling price prominent, MRP struck through if discounted
Badge: "NEW", "SALE %OFF", "LOW STOCK" — positioned top-left
Wishlist: heart icon top-right, filled on wishlist
Mobile: no hover states, tap to navigate, wishlist always visible
```

### Form Inputs
```
Height: 44px (accessible touch target)
Border: 1px border-default, focus: border-brand-700, ring-2 ring-brand-200
Error: border-error, error message text-sm text-error below field
Label: text-sm font-medium text-text-primary above field
Placeholder: text-text-muted
Border radius: 4px
```

## 6. Animation Guidelines
```
Page transitions: fade + slight translate-y (150ms ease-out)
Hover effects: 200-300ms ease transitions only
Cart drawer: slide from right (300ms cubic-bezier)
Mobile nav: slide from left (300ms cubic-bezier)
Modals: scale + fade (200ms ease)
Skeleton loaders: pulse animation (1.5s ease-in-out infinite)

Performance rule: No animations on initial page paint (avoid CLS).
Respect prefers-reduced-motion media query.
```

## 7. Responsive Breakpoints
```js
// Tailwind defaults, same as shadcn
sm:  640px   // Mobile landscape
md:  768px   // Tablet portrait
lg:  1024px  // Tablet landscape / small desktop
xl:  1280px  // Desktop
2xl: 1536px  // Large desktop / editorial layouts
```

## 8. Admin Design Tokens
```
Background: slate-50 (#f8fafc)
Sidebar: white, border-r border-slate-200
Surface: white
Text primary: slate-900
Text secondary: slate-500
Accent: brand-700 (consistent with storefront)
Border: slate-200
Success: green-600
Warning: amber-600
Error: red-600
```
