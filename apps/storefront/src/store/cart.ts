'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';

export interface CartItemUI {
  id: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  variantId: string;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  totalPaise: number;
  quantityAvailable: number;
}

export interface CartSummaryUI {
  id: string;
  items: CartItemUI[];
  couponCode: string | null;
  couponDiscountPaise: number;
  offerDiscountPaise: number;
  totalMrpPaise?: number;
  mrpDiscountPaise?: number;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  freeShippingThresholdPaise?: number;
  flatShippingRatePaise?: number;
  platformFeePaise?: number;
  codFeePaise?: number;
  estimatedGstPaise?: number;
  totalSavingsPaise?: number;
  totalPaise: number;
  itemCount: number;
}

interface CartStore {
  cart: CartSummaryUI | null;
  isOpen: boolean;
  isLoading: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  fetchCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

export const useCartStore = create<CartStore>((set) => ({
  cart: null,
  isOpen: false,
  isLoading: false,
  openDrawer: () => set({ isOpen: true }),
  closeDrawer: () => set({ isOpen: false }),

  fetchCart: async () => {
    try {
      const res = await api.get<{ data: CartSummaryUI }>('/cart');
      set({ cart: res.data.data });
    } catch {
      // ignore if backend not running yet
    }
  },

  addItem: async (variantId, quantity = 1) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ data: CartSummaryUI }>('/cart/items', { variantId, quantity });
      set({ cart: res.data.data, isOpen: true });
    } finally {
      set({ isLoading: false });
    }
  },

  updateQuantity: async (itemId, quantity) => {
    set({ isLoading: true });
    try {
      const res = await api.patch<{ data: CartSummaryUI }>(`/cart/items/${itemId}`, { quantity });
      set({ cart: res.data.data });
    } finally {
      set({ isLoading: false });
    }
  },

  removeItem: async (itemId) => {
    set({ isLoading: true });
    try {
      const res = await api.delete<{ data: CartSummaryUI }>(`/cart/items/${itemId}`);
      set({ cart: res.data.data });
    } finally {
      set({ isLoading: false });
    }
  },

  applyCoupon: async (couponCode) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ data: CartSummaryUI }>('/cart/coupon', { couponCode });
      set({ cart: res.data.data });
    } finally {
      set({ isLoading: false });
    }
  },

  removeCoupon: async () => {
    set({ isLoading: true });
    try {
      const res = await api.delete<{ data: CartSummaryUI }>('/cart/coupon');
      set({ cart: res.data.data });
    } finally {
      set({ isLoading: false });
    }
  },
}));
