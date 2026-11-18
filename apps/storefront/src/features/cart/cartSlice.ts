import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type CatalogItem = {
  id: string;
  productId: number;
  name: string;
  price: number;
  discountedPrice?: number;
  discountPercentage?: number;
  category: string;
  description: string;
  available: boolean;
  image: string;
  quantity: number;
};

export type CartLine = {
  itemId: string;
  quantity: number;
};

function sanitizeStockLimit(maxQuantity: number): number {
  return Number.isFinite(maxQuantity) && maxQuantity > 0 ? Math.floor(maxQuantity) : 0;
}

const initialState: { items: CartLine[] } = {
  items: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (
      state,
      action: PayloadAction<{ itemId: string; quantity: number; maxQuantity: number }>,
    ) => {
      const { itemId, quantity, maxQuantity } = action.payload;
      const requestedQuantity = Number.isFinite(quantity) ? Math.floor(quantity) : 0;
      const availableStock = sanitizeStockLimit(maxQuantity);

      if (requestedQuantity <= 0 || availableStock <= 0) {
        return;
      }

      const existingItem = state.items.find((item) => item.itemId === itemId);

      if (existingItem) {
        existingItem.quantity = Math.min(existingItem.quantity + requestedQuantity, availableStock);
        return;
      }

      state.items.push({ itemId, quantity: Math.min(requestedQuantity, availableStock) });
    },
    removeFromCart: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((item) => item.itemId !== action.payload);
    },
    updateCartQuantity: (
      state,
      action: PayloadAction<{ itemId: string; quantity: number; maxQuantity: number }>,
    ) => {
      const { itemId, quantity, maxQuantity } = action.payload;
      const existingItem = state.items.find((item) => item.itemId === itemId);

      if (!existingItem) {
        return;
      }

      if (!Number.isFinite(quantity)) {
        return;
      }

      const availableStock = sanitizeStockLimit(maxQuantity);
      const requestedQuantity = Math.min(Math.floor(quantity), availableStock);

      if (requestedQuantity <= 0) {
        state.items = state.items.filter((item) => item.itemId !== itemId);
        return;
      }

      existingItem.quantity = requestedQuantity;
    },
    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const { addToCart, removeFromCart, updateCartQuantity, clearCart } = cartSlice.actions;

export default cartSlice.reducer;
