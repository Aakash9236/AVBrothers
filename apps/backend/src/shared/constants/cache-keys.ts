export const CACHE_KEYS = {
  CATEGORY_TREE: 'categories:tree',
  CATEGORY: (slug: string) => `categories:${slug}`,
  PRODUCT: (slug: string) => `products:${slug}`,
  PRODUCT_LIST: (queryHash: string) => `products:list:${queryHash}`,
  CMS_HOMEPAGE: 'cms:homepage',
  OFFERS_ACTIVE: 'offers:active',
  SETTINGS: (key: string) => `settings:${key}`,
  USER_CART: (userId: string) => `cart:user:${userId}`,
  GUEST_CART: (sessionId: string) => `cart:guest:${sessionId}`,
  RECENTLY_VIEWED: (userId: string) => `recently_viewed:${userId}`,
  OTP: (target: string, purpose: string) => `otp:${purpose}:${target}`,
} as const;

export const CACHE_TTL = {
  CATEGORY_TREE: 600,       // 10 min
  PRODUCT_DETAIL: 120,      // 2 min
  PRODUCT_LIST: 60,         // 1 min
  CMS_HOMEPAGE: 300,        // 5 min
  OFFERS: 300,              // 5 min
  SETTINGS: 3600,           // 1 hour
  OTP: 600,                 // 10 min
  RECENTLY_VIEWED: 2592000, // 30 days
} as const;
