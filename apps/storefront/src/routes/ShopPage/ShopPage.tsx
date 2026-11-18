import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';
import type { AppDispatch, RootState } from '../../app/store';
import {
  CartDialog,
  ProductCard,
  ProductPagination,
  addToCart,
  buildCartSummary,
  catalogItems,
  clearCart,
  filterCatalogProducts,
  paginateProducts,
  removeFromCart,
  setCatalogItems,
  updateCartQuantity,
  useCartCatalog,
  useCartMutations,
  type FilterValue,
} from '@/features/cart';
import { useToast } from '@portfolio/ui';

const FILTER_OPTIONS: readonly FilterValue[] = ['all', 'available', 'unavailable'];

const FILTER_LABEL_KEYS: Record<FilterValue, string> = {
  all: 'shop.all',
  available: 'shop.available',
  unavailable: 'shop.unavailable',
};

export default function ShopPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const cartItems = useSelector((state: RootState) => state.cart.items);
  const { success } = useToast();
  const [filter, setFilter] = useState<FilterValue>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cartTriggerRef = useRef<HTMLButtonElement>(null);
  const cartCloseRef = useRef<HTMLButtonElement>(null);

  const { addToCartMutation, clearCartMutation } = useCartMutations();
  const { data: catalogData = [], isLoading, isError } = useCartCatalog();

  useEffect(() => {
    setCatalogItems(catalogData);
  }, [catalogData]);

  const products = catalogData.length > 0 ? catalogData : catalogItems;

  const visibleProducts = useMemo(
    () => filterCatalogProducts(products, filter),
    [filter, products],
  );

  const {
    page,
    totalPages,
    paginatedItems: paginatedProducts,
  } = paginateProducts(visibleProducts, currentPage);

  const { cartProducts, cartQuantityById, totalItems, totalPrice, discountedTotal } = useMemo(
    () => buildCartSummary(cartItems, products),
    [cartItems, products],
  );

  const closeCart = useCallback(() => {
    setIsCartOpen(false);
  }, []);

  const handleQuantityChange = (itemId: string, value: string) => {
    const quantity = Number(value);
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
      console.error('Unable to add item to cart via API.', error);
    } finally {
      dispatch(addToCart({ itemId, quantity }));
      success(t('shop.added', { name: product.name }));
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCartMutation.mutateAsync(1);
    } catch (error) {
      console.warn('Unable to clear the server-side cart.', error);
    } finally {
      dispatch(clearCart());
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-6 rounded-3xl border border-ui-border bg-ui-surface-muted p-4 text-ui-text shadow-ui-card sm:mb-8 sm:rounded-[2rem] sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-ui-text-muted">
              {t('shop.demoNotice')}
            </p>
            <h1 className="font-serif text-2xl font-medium leading-tight sm:text-4xl">
              {t('shop.title')}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ui-text-muted sm:text-base">
              {t('shop.description')}
            </p>
          </div>

          <div className="w-fit max-w-full break-words rounded-2xl border border-ui-border bg-ui-canvas px-4 py-3 text-sm text-ui-text">
            {t('shop.cartCount', { count: totalItems })} •{' '}
            {discountedTotal < totalPrice && (
              <span className="mr-1 line-through">${totalPrice.toFixed(2)}</span>
            )}
            <span>${discountedTotal.toFixed(2)}</span>
          </div>
        </div>
      </header>

      {isLoading && (
        <div className="mb-6 rounded-2xl border border-ui-border bg-ui-canvas p-4 text-ui-text">
          {t('shop.loading')}
        </div>
      )}

      {isError && (
        <div className="mb-6 rounded-2xl border border-ui-error/30 bg-ui-error-surface p-4 text-ui-error">
          {t('shop.error')}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => {
              setFilter(option);
              setCurrentPage(1);
            }}
            className={[
              'rounded-full border px-4 py-2 text-sm font-medium transition',
              filter === option
                ? 'border-ui-action bg-ui-action text-ui-on-action'
                : 'border-ui-border bg-ui-canvas text-ui-text hover:bg-ui-surface-muted',
            ].join(' ')}
          >
            {t(FILTER_LABEL_KEYS[option])}
          </button>
        ))}
      </div>

      <div className="grid min-w-0 gap-4 sm:gap-6">
        <section className="grid min-w-0 gap-4 md:grid-cols-2 sm:gap-5">
          <ProductPagination
            page={page}
            totalPages={totalPages}
            totalProducts={visibleProducts.length}
            onPageChange={setCurrentPage}
            position="top"
          />
          {paginatedProducts.map((item) => (
            <ProductCard
              key={item.id}
              item={item}
              cartQuantity={cartQuantityById.get(item.id) ?? 0}
              selectedQuantity={selectedQuantities[item.id]}
              onQuantityChange={handleQuantityChange}
              onAddToCart={(itemId) => void handleAddToCart(itemId)}
            />
          ))}
          <ProductPagination
            page={page}
            totalPages={totalPages}
            totalProducts={visibleProducts.length}
            onPageChange={setCurrentPage}
            position="bottom"
          />
        </section>
      </div>

      <button
        ref={cartTriggerRef}
        type="button"
        onClick={() => setIsCartOpen(true)}
        aria-label={t('shop.openCart', { count: totalItems })}
        aria-haspopup="dialog"
        aria-expanded={isCartOpen}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ui-action text-ui-on-action shadow-ui-card transition hover:bg-ui-action-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-focus sm:bottom-8 sm:right-8 sm:h-16 sm:w-16"
      >
        <ShoppingCart aria-hidden="true" focusable="false" className="h-7 w-7" />
        {totalItems > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-ui-error px-1 text-xs font-bold text-ui-canvas ring-2 ring-ui-canvas">
            {totalItems}
          </span>
        )}
      </button>

      <CartDialog
        isOpen={isCartOpen}
        onClose={closeCart}
        cartCloseRef={cartCloseRef}
        cartTriggerRef={cartTriggerRef}
        cartProducts={cartProducts}
        totalItems={totalItems}
        totalPrice={totalPrice}
        discountedTotal={discountedTotal}
        onClearCart={() => void handleClearCart()}
        onRemoveItem={(itemId) => dispatch(removeFromCart(itemId))}
        onUpdateQuantity={(itemId, quantity) => dispatch(updateCartQuantity({ itemId, quantity }))}
      />
    </main>
  );
}
