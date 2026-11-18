import { useMemo, useState } from 'react';
import type { CartLine, CatalogItem } from '../cartSlice';
import { buildCartSummary, getSafeErrorSummary } from '../utils/cartUtils';
import { useCartMutations } from './useCartMutations';

export type CartQuantityUpdate = {
  itemId: string;
  quantity: number;
  maxQuantity: number;
};

export type UseCartWorkflowOptions = {
  cartItems: readonly CartLine[];
  products: readonly CatalogItem[];
  onAddLine: (payload: CartQuantityUpdate) => void;
  onUpdateLine: (payload: CartQuantityUpdate) => void;
  onClearLines: () => void;
  onItemAdded?: (productName: string) => void;
};

/** Coordinates cart selections, mutation calls, stock-bounded updates, and cart totals. */
export function useCartWorkflow({
  cartItems,
  products,
  onAddLine,
  onUpdateLine,
  onClearLines,
  onItemAdded,
}: UseCartWorkflowOptions) {
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const { addToCartMutation, clearCartMutation } = useCartMutations();

  const { cartProducts, cartQuantityById, totalItems, totalPrice, discountedTotal } = useMemo(
    () => buildCartSummary(cartItems, products),
    [cartItems, products],
  );

  const handleSelectQuantity = (itemId: string, value: string) => {
    const quantity = Number(value);
    if (!Number.isFinite(quantity)) {
      return;
    }

    setSelectedQuantities((current) => ({
      ...current,
      [itemId]: quantity,
    }));
  };

  const handleAddToCart = async (itemId: string) => {
    const product = products.find((item) => item.id === itemId);

    if (!product || !product.available) {
      return;
    }

    const currentQuantity = cartQuantityById.get(itemId) ?? 0;
    const remainingQuantity = Math.max(product.quantity - currentQuantity, 0);
    const quantity = Math.min(selectedQuantities[itemId] ?? 1, remainingQuantity);

    if (quantity <= 0) {
      return;
    }

    try {
      await addToCartMutation.mutateAsync({
        userId: 1,
        products: [{ id: product.productId, quantity }],
      });
    } catch (error) {
      console.error('Unable to add item to cart via API.', getSafeErrorSummary(error));
    } finally {
      onAddLine({ itemId, quantity, maxQuantity: product.quantity });
      onItemAdded?.(product.name);
    }
  };

  const handleUpdateCartQuantity = (itemId: string, quantity: number) => {
    const maxQuantity = products.find((item) => item.id === itemId)?.quantity ?? 0;
    onUpdateLine({ itemId, quantity, maxQuantity });
  };

  const handleClearCart = async () => {
    try {
      await clearCartMutation.mutateAsync(1);
    } catch (error) {
      console.warn('Unable to clear the server-side cart.', getSafeErrorSummary(error));
    } finally {
      onClearLines();
    }
  };

  return {
    cartProducts,
    cartQuantityById,
    totalItems,
    totalPrice,
    discountedTotal,
    selectedQuantities,
    handleSelectQuantity,
    handleAddToCart,
    handleUpdateCartQuantity,
    handleClearCart,
  };
}
