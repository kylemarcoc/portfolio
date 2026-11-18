import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cartApi } from '../api/cartApi';
import type { CartLine, CatalogItem } from '../cartSlice';
import { useCartWorkflow, type UseCartWorkflowOptions } from './useCartWorkflow';

vi.mock('../api/cartApi', () => ({
  cartApi: {
    getAllCarts: vi.fn(),
    addToCart: vi.fn(),
    deleteCart: vi.fn(),
  },
}));

const desk: CatalogItem = {
  id: 'desk',
  productId: 7,
  name: 'Desk',
  price: 80,
  discountedPrice: 60,
  discountPercentage: 25,
  category: 'Furniture',
  description: 'A small desk',
  available: true,
  image: '/desk.png',
  quantity: 3,
};

const soldOutLamp: CatalogItem = {
  ...desk,
  id: 'lamp',
  productId: 9,
  name: 'Lamp',
  available: false,
  quantity: 0,
};

let queryClient: QueryClient;

function createWrapper() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function createOptions(overrides: Partial<UseCartWorkflowOptions> = {}): UseCartWorkflowOptions {
  return {
    cartItems: [],
    products: [desk, soldOutLamp],
    onAddLine: vi.fn(),
    onUpdateLine: vi.fn(),
    onClearLines: vi.fn(),
    onItemAdded: vi.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  vi.mocked(cartApi.addToCart).mockResolvedValue({ id: 1 });
  vi.mocked(cartApi.deleteCart).mockResolvedValue({ id: 1, isDeleted: true });
});

afterEach(() => {
  cleanup();
  queryClient?.clear();
  vi.restoreAllMocks();
});

describe('useCartWorkflow', () => {
  it('computes cart summary and adds selected quantity capped to remaining stock', async () => {
    const cartItems: CartLine[] = [{ itemId: 'desk', quantity: 1 }];
    const options = createOptions({ cartItems });

    const { result } = renderHook(() => useCartWorkflow(options), { wrapper: createWrapper() });

    expect(result.current.totalItems).toBe(1);
    expect(result.current.totalPrice).toBe(80);
    expect(result.current.discountedTotal).toBe(60);

    act(() => {
      result.current.handleSelectQuantity('desk', '5');
    });

    await act(async () => {
      await result.current.handleAddToCart('desk');
    });

    expect(cartApi.addToCart).toHaveBeenCalledOnce();
    expect(vi.mocked(cartApi.addToCart).mock.calls[0]?.[0]).toEqual({
      userId: 1,
      products: [{ id: 7, quantity: 2 }],
    });
    expect(options.onAddLine).toHaveBeenCalledExactlyOnceWith({
      itemId: 'desk',
      quantity: 2,
      maxQuantity: 3,
    });
    expect(options.onItemAdded).toHaveBeenCalledExactlyOnceWith('Desk');
  });

  it('skips unavailable, missing, or maxed-out items on add', async () => {
    const options = createOptions({ cartItems: [{ itemId: 'desk', quantity: 3 }] });

    const { result } = renderHook(() => useCartWorkflow(options), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.handleAddToCart('missing');
      await result.current.handleAddToCart('lamp');
      await result.current.handleAddToCart('desk');
    });

    expect(cartApi.addToCart).not.toHaveBeenCalled();
    expect(options.onAddLine).not.toHaveBeenCalled();
    expect(options.onItemAdded).not.toHaveBeenCalled();
  });

  it('applies local cart updates and logs sanitized metadata when mutations fail', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(cartApi.addToCart).mockRejectedValue(new Error('Network down'));
    vi.mocked(cartApi.deleteCart).mockRejectedValue(new Error('Network down'));
    const options = createOptions();

    const { result } = renderHook(() => useCartWorkflow(options), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.handleAddToCart('desk');
      await result.current.handleClearCart();
    });

    expect(error).toHaveBeenCalledWith(expect.any(String), { name: 'Error' });
    expect(warn).toHaveBeenCalledWith(expect.any(String), { name: 'Error' });
    expect(options.onAddLine).toHaveBeenCalledExactlyOnceWith({
      itemId: 'desk',
      quantity: 1,
      maxQuantity: 3,
    });
    expect(options.onItemAdded).toHaveBeenCalledExactlyOnceWith('Desk');
    expect(options.onClearLines).toHaveBeenCalledOnce();
  });

  it('passes catalog stock limit when updating cart line quantity', () => {
    const options = createOptions();

    const { result } = renderHook(() => useCartWorkflow(options), { wrapper: createWrapper() });

    act(() => {
      result.current.handleUpdateCartQuantity('desk', 2);
      result.current.handleUpdateCartQuantity('missing', 1);
    });

    expect(options.onUpdateLine).toHaveBeenNthCalledWith(1, {
      itemId: 'desk',
      quantity: 2,
      maxQuantity: 3,
    });
    expect(options.onUpdateLine).toHaveBeenNthCalledWith(2, {
      itemId: 'missing',
      quantity: 1,
      maxQuantity: 0,
    });
  });
});
