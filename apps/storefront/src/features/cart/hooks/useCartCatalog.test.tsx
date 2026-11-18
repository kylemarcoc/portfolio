import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cartApi } from '../api/cartApi';
import type { CatalogItem } from '../cartSlice';
import { useCartCatalog } from './useCartCatalog';

vi.mock('../api/cartApi', () => ({
  cartApi: {
    getAllCarts: vi.fn(),
    addToCart: vi.fn(),
    deleteCart: vi.fn(),
  },
}));

const sampleItem: CatalogItem = {
  id: '1-7',
  productId: 7,
  name: 'Desk',
  price: 80,
  category: 'Cart Products',
  description: 'A small desk',
  available: true,
  image: '/desk.png',
  quantity: 3,
};

let queryClient: QueryClient;

function createWrapper() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

afterEach(() => {
  cleanup();
  queryClient?.clear();
  vi.resetAllMocks();
});

describe('useCartCatalog', () => {
  it('forwards the query AbortSignal and resolves catalog items', async () => {
    vi.mocked(cartApi.getAllCarts).mockResolvedValue([sampleItem]);

    const { result } = renderHook(() => useCartCatalog(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([sampleItem]);
    expect(cartApi.getAllCarts).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
  });

  it('aborts the forwarded signal when the consumer unmounts mid-request', async () => {
    let capturedSignal: AbortSignal | undefined;
    vi.mocked(cartApi.getAllCarts).mockImplementation(
      (signal) =>
        new Promise(() => {
          capturedSignal = signal;
        }),
    );

    const { unmount } = renderHook(() => useCartCatalog(), { wrapper: createWrapper() });

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
