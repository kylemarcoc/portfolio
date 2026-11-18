import { isAxiosError } from 'axios';
import type { CartLine, CatalogItem } from '../cartSlice';

export type SafeErrorSummary = {
  name: string;
  status?: number;
  code?: string;
};

/** Extracts non-sensitive error metadata for diagnostic logging. */
export function getSafeErrorSummary(error: unknown): SafeErrorSummary {
  if (isAxiosError(error)) {
    return {
      name: error.name,
      ...(error.response?.status !== undefined ? { status: error.response.status } : {}),
      ...(error.code !== undefined ? { code: error.code } : {}),
    };
  }

  if (error instanceof Error) {
    return { name: error.name };
  }

  return { name: 'UnknownError' };
}

export type FilterValue = 'all' | 'available' | 'unavailable';

export type CartProduct = CatalogItem & { cartQuantity: number };

export const ITEMS_PER_PAGE = 10;

/** Filters catalog products by availability status. */
export function filterCatalogProducts(
  products: readonly CatalogItem[],
  filter: FilterValue,
): CatalogItem[] {
  if (filter === 'all') {
    return [...products];
  }
  const wantAvailable = filter === 'available';
  return products.filter((item) => item.available === wantAvailable);
}

/** Computes clamped pagination state and the visible slice for the current page. */
export function paginateProducts<T>(
  items: readonly T[],
  currentPage: number,
  pageSize = ITEMS_PER_PAGE,
): { page: number; totalPages: number; paginatedItems: T[] } {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (page - 1) * pageSize;
  return {
    page,
    totalPages,
    paginatedItems: items.slice(startIndex, startIndex + pageSize),
  };
}

/** Aggregates visible cart products, per-item cart quantities, and totals in a single pass. */
export function buildCartSummary(
  cartItems: readonly CartLine[],
  products: readonly CatalogItem[],
): {
  cartProducts: CartProduct[];
  cartQuantityById: Map<string, number>;
  totalItems: number;
  totalPrice: number;
  discountedTotal: number;
} {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const cartQuantityById = new Map<string, number>();
  const cartProducts: CartProduct[] = [];
  let totalItems = 0;
  let totalPrice = 0;
  let discountedTotal = 0;

  for (const line of cartItems) {
    cartQuantityById.set(line.itemId, line.quantity);
    const item = productsById.get(line.itemId);
    if (!item) continue;

    cartProducts.push({ ...item, cartQuantity: line.quantity });
    totalItems += line.quantity;
    totalPrice += item.price * line.quantity;
    discountedTotal += (item.discountedPrice ?? item.price) * line.quantity;
  }

  return {
    cartProducts,
    cartQuantityById,
    totalItems,
    totalPrice,
    discountedTotal,
  };
}

/** Formats a discount percentage without trailing fractional zeroes. */
export function formatDiscountPercent(percent: number): string {
  return percent.toFixed(2).replace(/\.?0+$/, '');
}
