import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  addToCart,
  clearCart,
  removeFromCart,
  updateCartQuantity,
  type CatalogItem,
} from './cartSlice';
import cartReducer from './cartSlice';
import {
  buildCartSummary,
  filterCatalogProducts,
  formatDiscountPercent,
  getSafeErrorSummary,
  paginateProducts,
} from './utils/cartUtils';

const catalogItem: CatalogItem = {
  id: 'item-1',
  productId: 1,
  name: 'Test item',
  price: 10,
  category: 'test',
  description: 'A test item',
  available: true,
  image: '',
  quantity: 5,
};

describe('cart reducer', () => {
  it.each([0, -1, 0.9, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'ignores an invalid addition of %s without changing existing lines',
    (quantity) => {
      const state = { items: [{ itemId: 'item-1', quantity: 2 }] };

      expect(cartReducer(state, addToCart({ itemId: 'item-1', quantity, maxQuantity: 5 }))).toBe(
        state,
      );
    },
  );

  it('floors each addition and caps a first addition at stock', () => {
    const state = cartReducer(
      undefined,
      addToCart({ itemId: 'item-1', quantity: 2.9, maxQuantity: 5 }),
    );
    expect(state.items).toEqual([{ itemId: 'item-1', quantity: 2 }]);
    expect(
      cartReducer(state, addToCart({ itemId: 'item-1', quantity: 1.9, maxQuantity: 5 })).items,
    ).toEqual([{ itemId: 'item-1', quantity: 3 }]);
    expect(
      cartReducer(undefined, addToCart({ itemId: 'item-1', quantity: 99, maxQuantity: 5 })).items,
    ).toEqual([{ itemId: 'item-1', quantity: 5 }]);
    expect(state.items).toEqual([{ itemId: 'item-1', quantity: 2 }]);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'does not add a line when maxQuantity is %s',
    (maxQuantity) => {
      expect(
        cartReducer(undefined, addToCart({ itemId: 'item-1', quantity: 1, maxQuantity })).items,
      ).toEqual([]);
    },
  );

  it.each([0, -1, Number.NaN])(
    'removes a line when an update finds no remaining stock (%s)',
    (maxQuantity) => {
      const state = { items: [{ itemId: 'item-1', quantity: 2 }] };

      expect(
        cartReducer(state, updateCartQuantity({ itemId: 'item-1', quantity: 3, maxQuantity }))
          .items,
      ).toEqual([]);
      expect(state.items).toEqual([{ itemId: 'item-1', quantity: 2 }]);
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'ignores a non-finite update of %s',
    (quantity) => {
      const state = { items: [{ itemId: 'item-1', quantity: 2 }] };

      expect(
        cartReducer(state, updateCartQuantity({ itemId: 'item-1', quantity, maxQuantity: 5 })),
      ).toBe(state);
    },
  );

  it.each([0, -1, 0.9])('removes only the selected line for an update of %s', (quantity) => {
    const state = {
      items: [
        { itemId: 'item-1', quantity: 2 },
        { itemId: 'other', quantity: 1 },
      ],
    };

    expect(
      cartReducer(state, updateCartQuantity({ itemId: 'item-1', quantity, maxQuantity: 5 })).items,
    ).toEqual([{ itemId: 'other', quantity: 1 }]);
  });

  it('ignores unknown updates and preserves other lines when removing or clearing', () => {
    const state = {
      items: [
        { itemId: 'item-1', quantity: 2 },
        { itemId: 'other', quantity: 1 },
      ],
    };

    expect(
      cartReducer(state, updateCartQuantity({ itemId: 'missing', quantity: 2, maxQuantity: 5 })),
    ).toBe(state);
    expect(cartReducer(state, removeFromCart('item-1')).items).toEqual([
      { itemId: 'other', quantity: 1 },
    ]);
    expect(cartReducer(state, removeFromCart('missing')).items).toEqual(state.items);
    expect(cartReducer(state, clearCart()).items).toEqual([]);
    expect(state.items).toHaveLength(2);
  });

  it('limits added quantities to available stock', () => {
    const state = cartReducer(
      undefined,
      addToCart({ itemId: 'item-1', quantity: 3, maxQuantity: 5 }),
    );
    const updatedState = cartReducer(
      state,
      addToCart({ itemId: 'item-1', quantity: 4, maxQuantity: 5 }),
    );

    expect(updatedState.items).toEqual([{ itemId: 'item-1', quantity: 5 }]);
  });

  it('ignores non-positive or non-finite quantities', () => {
    const state = [0, -1, Number.NaN, Number.POSITIVE_INFINITY].reduce(
      (currentState, quantity) =>
        cartReducer(currentState, addToCart({ itemId: 'item-1', quantity, maxQuantity: 5 })),
      cartReducer(undefined, clearCart()),
    );

    expect(state.items).toEqual([]);
  });

  it('floors and caps updated quantities, and removes an item when set to zero', () => {
    const initialState = cartReducer(
      undefined,
      addToCart({ itemId: 'item-1', quantity: 2, maxQuantity: 5 }),
    );
    const flooredState = cartReducer(
      initialState,
      updateCartQuantity({ itemId: 'item-1', quantity: 3.9, maxQuantity: 5 }),
    );
    const cappedState = cartReducer(
      flooredState,
      updateCartQuantity({ itemId: 'item-1', quantity: 20, maxQuantity: 5 }),
    );
    const removedState = cartReducer(
      cappedState,
      updateCartQuantity({ itemId: 'item-1', quantity: 0, maxQuantity: 5 }),
    );

    expect(flooredState.items).toEqual([{ itemId: 'item-1', quantity: 3 }]);
    expect(cappedState.items).toEqual([{ itemId: 'item-1', quantity: 5 }]);
    expect(removedState.items).toEqual([]);
  });

  it('ignores non-finite quantity updates', () => {
    const initialState = cartReducer(
      undefined,
      addToCart({ itemId: 'item-1', quantity: 2, maxQuantity: 5 }),
    );
    const updatedState = cartReducer(
      initialState,
      updateCartQuantity({ itemId: 'item-1', quantity: Number.NaN, maxQuantity: 5 }),
    );

    expect(updatedState.items).toEqual([{ itemId: 'item-1', quantity: 2 }]);
  });

  it('removes an item and clears all cart items', () => {
    const populatedState = cartReducer(
      undefined,
      addToCart({ itemId: 'item-1', quantity: 2, maxQuantity: 5 }),
    );
    const removedState = cartReducer(populatedState, removeFromCart('item-1'));
    const clearedState = cartReducer(populatedState, clearCart());

    expect(removedState.items).toEqual([]);
    expect(clearedState.items).toEqual([]);
  });
});

describe('cart utils', () => {
  const unavailableItem: CatalogItem = {
    ...catalogItem,
    id: 'item-2',
    productId: 2,
    name: 'Sold out item',
    available: false,
    price: 20,
    discountedPrice: 15,
    quantity: 0,
  };

  it('filters catalog products by availability', () => {
    const items = [catalogItem, unavailableItem];
    expect(filterCatalogProducts(items, 'all')).toEqual(items);
    expect(filterCatalogProducts(items, 'available')).toEqual([catalogItem]);
    expect(filterCatalogProducts(items, 'unavailable')).toEqual([unavailableItem]);
  });

  it('paginates and clamps out-of-range page numbers', () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginateProducts(items, 2, 2)).toEqual({
      page: 2,
      totalPages: 3,
      paginatedItems: [3, 4],
    });
    expect(paginateProducts(items, 99, 2)).toEqual({
      page: 3,
      totalPages: 3,
      paginatedItems: [5],
    });
    expect(paginateProducts([], 3, 2)).toEqual({
      page: 1,
      totalPages: 1,
      paginatedItems: [],
    });
  });

  it('summarizes cart lines, quantities, and discounted totals in a single pass', () => {
    const discountedItem: CatalogItem = {
      ...catalogItem,
      id: 'item-3',
      productId: 3,
      price: 50,
      discountedPrice: 35,
    };
    const summary = buildCartSummary(
      [
        { itemId: 'item-1', quantity: 2 },
        { itemId: 'item-3', quantity: 3 },
        { itemId: 'missing', quantity: 1 },
      ],
      [catalogItem, discountedItem],
    );

    expect(summary.totalItems).toBe(5);
    expect(summary.totalPrice).toBe(170);
    expect(summary.discountedTotal).toBe(125);
    expect(summary.cartQuantityById.get('item-1')).toBe(2);
    expect(summary.cartQuantityById.get('missing')).toBe(1);
    expect(summary.cartProducts).toEqual([
      { ...catalogItem, cartQuantity: 2 },
      { ...discountedItem, cartQuantity: 3 },
    ]);
  });

  it('formats discount percentages without trailing zeroes', () => {
    expect(formatDiscountPercent(25)).toBe('25');
    expect(formatDiscountPercent(12.5)).toBe('12.5');
    expect(formatDiscountPercent(12.345)).toBe('12.35');
  });

  it('extracts non-sensitive error metadata for diagnostic logs', () => {
    const headers = new AxiosHeaders({ authorization: 'Bearer token' });
    const axiosError = new AxiosError(
      'Forbidden',
      AxiosError.ERR_BAD_REQUEST,
      { headers },
      {},
      {
        status: 403,
        statusText: 'Forbidden',
        headers: new AxiosHeaders(),
        config: { headers },
        data: { secret: 'value' },
      },
    );

    expect(getSafeErrorSummary(axiosError)).toEqual({
      name: 'AxiosError',
      status: 403,
      code: AxiosError.ERR_BAD_REQUEST,
    });
    expect(getSafeErrorSummary(new TypeError('Invalid shape'))).toEqual({ name: 'TypeError' });
    expect(getSafeErrorSummary('raw string failure')).toEqual({ name: 'UnknownError' });
  });
});
