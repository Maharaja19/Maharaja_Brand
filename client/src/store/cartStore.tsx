import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { api } from '../services/api';
import type { CartItem, Product } from '@maharaja-brands/shared';

interface CartItemWithProduct extends CartItem {
  product: Pick<Product, 'id' | 'name' | 'images' | 'variants'>;
  variant: Product['variants'][0];
}

interface CartState {
  items: CartItemWithProduct[];
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;

  fetchCart: () => Promise<void>;
  addToCart: (
    productId: string,
    variantId: string,
    quantity: number,
    packaging?: {
      requestedTotalValue: number;
      requestedUnit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
      breakdown: Array<{ size: string; packetCount: number }>;
    }
  ) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  getItemCount: () => number;
  getSubtotal: () => number;
  clearError: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      isLoading: false,
      error: null,

      fetchCart: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.get('/cart');
          set({ items: response.data.data.items || [], isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false, error: 'Failed to load cart' });
        }
      },

      addToCart: async (productId: string, variantId: string, quantity: number, packaging) => {
        set({ isLoading: true, error: null });
        try {
          await api.post('/cart', {
            productId,
            variantId,
            quantity,
            ...(packaging && { packaging }),
          });
          await get().fetchCart();
          set({ isOpen: true, isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to add to cart';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      updateQuantity: async (itemId: string, quantity: number) => {
        if (quantity < 1) {
          await get().removeItem(itemId);
          return;
        }
        set({ isLoading: true, error: null });
        try {
          await api.put(`/cart/${itemId}`, { quantity });
          await get().fetchCart();
          set({ isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to update cart';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      removeItem: async (itemId: string) => {
        set({ isLoading: true, error: null });
        try {
          await api.delete(`/cart/${itemId}`);
          await get().fetchCart();
          set({ isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to remove item';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      clearCart: async () => {
        set({ isLoading: true, error: null });
        try {
          await api.delete('/cart');
          set({ items: [], isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to clear cart';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      getItemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce((sum, item) => {
          const anyItem = item as unknown as {
            unitPrice?: { amount: number };
            variant?: { price?: { sale?: { amount: number }; regular?: { amount: number } } };
          };
          const unit = anyItem.unitPrice?.amount
            ?? anyItem.variant?.price?.sale?.amount
            ?? anyItem.variant?.price?.regular?.amount
            ?? 0;
          return sum + unit * item.quantity;
        }, 0),

      clearError: () => set({ error: null }),
    }),
    {
      name: 'cart-ui-state',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        isOpen: state.isOpen,
      }),
    }
  )
);