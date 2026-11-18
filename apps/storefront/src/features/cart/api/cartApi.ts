import axios from 'axios';
import type { CatalogItem } from '../cartSlice';
import { getSafeErrorSummary } from '../utils/cartUtils';

export type DummyJsonCartProduct = {
  id: number;
  quantity: number;
};

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  return (
    axios.isCancel(error) ||
    signal?.aborted === true ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

function parseCartsPayload(payload: unknown): CatalogItem[] {
  if (!isRecord(payload)) {
    throw new Error('Invalid carts response payload.');
  }

  if (payload.carts === undefined) {
    return [];
  }

  if (!Array.isArray(payload.carts)) {
    throw new Error('Invalid carts list in response.');
  }

  const catalog: CatalogItem[] = [];

  for (const cart of payload.carts) {
    if (!isRecord(cart) || typeof cart.id !== 'number' || !Number.isFinite(cart.id)) {
      throw new Error('Invalid cart entry in response.');
    }

    if (cart.products === undefined) {
      continue;
    }

    if (!Array.isArray(cart.products)) {
      throw new Error('Invalid cart products list in response.');
    }

    for (const [productIndex, product] of cart.products.entries()) {
      if (!isRecord(product)) {
        throw new Error('Invalid product entry in response.');
      }

      const productId =
        typeof product.id === 'number' && Number.isFinite(product.id)
          ? product.id
          : cart.id * 1000 + productIndex;
      const cartProductId = `${cart.id}-${productId}`;
      const name =
        typeof product.title === 'string' && product.title.length > 0
          ? product.title
          : `Cart product ${productId}`;
      const rawPrice =
        typeof product.price === 'number'
          ? product.price
          : typeof product.total === 'number'
            ? product.total
            : 0;
      const price = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 49;
      const discountPercentage =
        typeof product.discountPercentage === 'number' ? product.discountPercentage : Number.NaN;
      const hasDiscountPercentage =
        Number.isFinite(discountPercentage) && discountPercentage > 0 && discountPercentage <= 100;
      const productDiscountedPrice =
        typeof product.discountedPrice === 'number' ? product.discountedPrice : Number.NaN;
      const discountedPrice =
        Number.isFinite(productDiscountedPrice) && productDiscountedPrice >= 0
          ? productDiscountedPrice
          : hasDiscountPercentage
            ? price * (1 - discountPercentage / 100)
            : undefined;
      const effectiveDiscountPercentage = hasDiscountPercentage
        ? discountPercentage
        : discountedPrice !== undefined && discountedPrice < price
          ? ((price - discountedPrice) / price) * 100
          : undefined;
      const responseQuantity = typeof product.quantity === 'number' ? product.quantity : Number.NaN;
      const firstImage = Array.isArray(product.images)
        ? product.images.find(
            (entry): entry is string => typeof entry === 'string' && entry.length > 0,
          )
        : undefined;
      const thumbnail =
        typeof product.thumbnail === 'string' && product.thumbnail.length > 0
          ? product.thumbnail
          : undefined;
      const image = firstImage ?? thumbnail ?? DEFAULT_PRODUCT_IMAGE;

      catalog.push({
        id: cartProductId,
        productId,
        name,
        price,
        discountedPrice,
        discountPercentage: effectiveDiscountPercentage,
        category: 'Cart Products',
        description: `${name} is a product loaded from the DummyJSON carts API.`,
        available: true,
        image,
        quantity:
          Number.isFinite(responseQuantity) && responseQuantity >= 0
            ? Math.floor(responseQuantity)
            : 0,
      });
    }
  }

  return [...new Map(catalog.map((product) => [product.id, product])).values()];
}

export const cartApi = {
  getAllCarts: async (signal?: AbortSignal): Promise<CatalogItem[]> => {
    try {
      const { data: payload } = await axios.get<unknown>('https://dummyjson.com/carts', {
        signal,
      });
      return parseCartsPayload(payload);
    } catch (error) {
      if (isAbortError(error, signal)) {
        throw error;
      }

      console.warn(
        'DummyJSON carts API unavailable, returning an empty catalog.',
        getSafeErrorSummary(error),
      );
      return [];
    }
  },
  addToCart: async ({ userId, products }: { userId: number; products: DummyJsonCartProduct[] }) => {
    const { data } = await axios.post<unknown>('https://dummyjson.com/carts/add', {
      userId,
      products,
    });

    if (!isRecord(data)) {
      throw new Error('Invalid add-to-cart response payload.');
    }

    return data;
  },
  deleteCart: async (cartId: number) => {
    const { data } = await axios.delete<unknown>(`https://dummyjson.com/carts/${cartId}`);

    if (!isRecord(data)) {
      throw new Error('Invalid delete-cart response payload.');
    }

    return data;
  },
};
