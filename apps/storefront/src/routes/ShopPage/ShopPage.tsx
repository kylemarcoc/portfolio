import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Minus, Plus, ShoppingCart, X } from 'lucide-react';
import type { AppDispatch, RootState } from '../../app/store';
import {
  addToCart,
  clearCart,
  removeFromCart,
  setCatalogItems,
  updateCartQuantity,
  catalogItems,
} from '../../features/cart/cartSlice';
import { useCartCatalog } from '../../features/cart/hooks/useCartCatalog';
import { useCartMutations } from '../../features/cart/hooks/useCartMutations';
import { Button, PopupDialog, useToast } from '@portfolio/ui';

type FilterValue = 'all' | 'available' | 'unavailable';
const ITEMS_PER_PAGE = 10;

type ProductPaginationProps = {
  page: number;
  totalPages: number;
  totalProducts: number;
  onPageChange: (page: number) => void;
  position: 'top' | 'bottom';
};

function ProductPagination({
  page,
  totalPages,
  totalProducts,
  onPageChange,
  position,
}: ProductPaginationProps) {
  const { t } = useTranslation();
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={t('shop.pages', { position })}
      className="flex w-full min-w-0 flex-col items-center justify-between gap-3 sm:flex-row md:col-span-2"
    >
      <p className="text-center text-sm text-ui-text-muted sm:text-left">
        {t('shop.showing', {
          from: (page - 1) * ITEMS_PER_PAGE + 1,
          to: Math.min(page * ITEMS_PER_PAGE, totalProducts),
          total: totalProducts,
        })}
      </p>
      <div className="inline-flex max-w-full items-center rounded-md shadow-sm">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label={t('shop.previousPage')}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-l-md border border-ui-border bg-ui-canvas text-ui-text transition hover:bg-ui-surface-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ui-focus disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" focusable="false" className="h-4 w-4" />
        </button>
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            aria-current={page === pageNumber ? 'page' : undefined}
            aria-label={t('shop.page', { page: pageNumber })}
            className={[
              'relative -ml-px h-9 min-w-9 items-center justify-center border px-3 text-sm font-medium transition focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ui-focus',
              pageNumber === page ? 'inline-flex' : 'hidden sm:inline-flex',
              page === pageNumber
                ? 'z-10 border-ui-action bg-ui-action text-ui-on-action'
                : 'border-ui-border bg-ui-canvas text-ui-text hover:bg-ui-surface-muted',
            ].join(' ')}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label={t('shop.nextPage')}
          className="relative -ml-px inline-flex h-9 w-9 items-center justify-center rounded-r-md border border-ui-border bg-ui-canvas text-ui-text transition hover:bg-ui-surface-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ui-focus disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" focusable="false" className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}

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

  const visibleProducts = useMemo(() => {
    return products.filter((item) => {
      if (filter === 'available') {
        return item.available;
      }

      if (filter === 'unavailable') {
        return !item.available;
      }

      return true;
    });
  }, [filter, products]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const paginatedProducts = visibleProducts.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  const cartProducts = useMemo(
    () =>
      cartItems.flatMap((line) => {
        const item = products.find((product) => product.id === line.itemId);

        if (!item) {
          return [];
        }

        return [{ ...item, cartQuantity: line.quantity }];
      }),
    [cartItems, products],
  );

  const totalItems = cartProducts.reduce((sum, item) => sum + item.cartQuantity, 0);
  const totalPrice = cartProducts.reduce((sum, item) => sum + item.price * item.cartQuantity, 0);
  const discountedTotal = cartProducts.reduce(
    (sum, item) => sum + (item.discountedPrice ?? item.price) * item.cartQuantity,
    0,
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

    const currentQuantity = cartItems.find((item) => item.itemId === itemId)?.quantity ?? 0;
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

      dispatch(addToCart({ itemId, quantity }));
      success(t('shop.added', { name: product.name }));
    } catch (error) {
      console.error('Unable to add item to cart via API.', error);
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
        {(['all', 'available', 'unavailable'] as FilterValue[]).map((option) => (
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
            {option === 'all'
              ? t('shop.all')
              : option === 'available'
                ? t('shop.available')
                : t('shop.unavailable')}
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
          {paginatedProducts.map((item) => {
            const cartQuantity =
              cartItems.find((cartItem) => cartItem.itemId === item.id)?.quantity ?? 0;
            const remainingQuantity = Math.max(item.quantity - cartQuantity, 0);
            const quantity = Math.min(
              selectedQuantities[item.id] ?? 1,
              Math.max(remainingQuantity, 1),
            );
            const hasDiscount =
              item.discountedPrice !== undefined && item.discountedPrice < item.price;

            return (
              <article
                key={item.id}
                data-interactive-card
                className="overflow-hidden rounded-3xl border border-ui-border bg-ui-surface shadow-ui-card"
              >
                <div className="group relative overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-56 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110 motion-reduce:transition-none"
                  />
                  <span
                    className={[
                      'absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold',
                      item.available
                        ? 'bg-ui-success-surface text-ui-text ring-1 ring-ui-success/30'
                        : 'bg-ui-warning-surface text-ui-text ring-1 ring-ui-warning/30',
                    ].join(' ')}
                  >
                    {item.available ? t('shop.available') : t('shop.unavailable')}
                  </span>
                </div>

                <div className="space-y-4 p-4 sm:p-5">
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.2em] text-ui-text-muted">
                        {item.category}
                      </p>
                      <h2 className="mt-2 break-words text-xl font-semibold text-ui-text sm:text-2xl">
                        {item.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 sm:flex-col sm:items-end">
                      <div className="flex items-center gap-2">
                        {hasDiscount && (
                          <del className="text-sm text-ui-text-muted">${item.price.toFixed(2)}</del>
                        )}
                        <span className="text-lg font-bold text-ui-text">
                          ${(item.discountedPrice ?? item.price).toFixed(2)}
                        </span>
                      </div>
                      {hasDiscount && item.discountPercentage !== undefined && (
                        <span className="text-xs font-semibold text-ui-accent">
                          {t('shop.discount', {
                            percent: item.discountPercentage.toFixed(2).replace(/\.?0+$/, ''),
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-ui-text-muted">{item.description}</p>

                  <div className="flex flex-col items-stretch gap-3 pt-2 sm:flex-row sm:items-center">
                    <label className="flex items-center gap-2 text-sm text-ui-text">
                      {t('shop.qty')}
                      <select
                        value={quantity}
                        onChange={(event) => handleQuantityChange(item.id, event.target.value)}
                        className="rounded-lg border border-ui-border bg-ui-canvas px-2 py-1.5 text-ui-text focus:border-ui-focus focus:outline-none focus:ring-2 focus:ring-ui-focus/20"
                        disabled={!item.available || remainingQuantity === 0}
                      >
                        {Array.from(
                          { length: Math.max(remainingQuantity, 1) },
                          (_, index) => index + 1,
                        ).map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </label>

                    <Button
                      onClick={() => void handleAddToCart(item.id)}
                      variant="primary"
                      disabled={!item.available || remainingQuantity === 0}
                      className="w-full sm:flex-1"
                    >
                      {!item.available
                        ? t('shop.unavailable')
                        : remainingQuantity === 0
                          ? t('shop.maxReached')
                          : t('shop.add')}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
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

      {isCartOpen && (
        <PopupDialog
          labelledBy="cart-dialog-title"
          closeLabel={t('shop.closeCart')}
          onClose={closeCart}
          initialFocusRef={cartCloseRef}
          returnFocusRef={cartTriggerRef}
          overlayClassName="flex justify-end"
          backdropClassName="bg-ui-overlay/50"
          panelClassName="flex h-full w-full max-w-xl flex-col bg-ui-canvas shadow-ui-dialog"
        >
          <div className="flex items-center justify-between gap-3 border-b border-ui-border p-4 sm:p-6">
            <div>
              <h2 id="cart-dialog-title" className="font-serif text-2xl font-semibold text-ui-text">
                {t('shop.cart')}
              </h2>
              <p className="mt-1 text-sm text-ui-text-muted">
                {t('shop.cartCount', { count: totalItems })}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {cartProducts.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearCart()}
                  className="text-sm font-medium text-ui-text-muted transition hover:text-ui-text"
                >
                  {t('shop.clear')}
                </button>
              )}
              <button
                ref={cartCloseRef}
                type="button"
                onClick={closeCart}
                aria-label={t('shop.closeCart')}
                className="flex h-10 w-10 items-center justify-center rounded-full text-ui-text-muted transition hover:bg-ui-surface-muted hover:text-ui-text focus-visible:outline-2 focus-visible:outline-ui-focus"
              >
                <X aria-hidden="true" focusable="false" className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {cartProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ui-border bg-ui-surface-muted p-6 text-center text-ui-text-muted">
                {t('shop.empty')}
              </div>
            ) : (
              <ul className="space-y-4">
                {cartProducts.map((item) => (
                  <li
                    key={item.id}
                    data-interactive-card
                    className="flex gap-3 rounded-2xl border border-ui-border bg-ui-surface-muted p-3"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 rounded-xl object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words font-medium text-ui-text">{item.name}</p>
                          <p className="text-sm text-ui-text-muted">
                            {t('shop.each', { price: item.price })}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => dispatch(removeFromCart(item.id))}
                          className="text-xs font-medium text-ui-error hover:text-ui-text"
                        >
                          {t('shop.remove')}
                        </button>
                      </div>

                      <div className="mt-3 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={t('shop.decreaseQuantity', { name: item.name })}
                            onClick={() =>
                              dispatch(
                                updateCartQuantity({
                                  itemId: item.id,
                                  quantity: Math.max(item.cartQuantity - 1, 0),
                                }),
                              )
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-canvas text-lg text-ui-text hover:border-ui-focus focus-visible:outline-2 focus-visible:outline-ui-focus"
                          >
                            <Minus aria-hidden="true" focusable="false" className="h-4 w-4" />
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold text-ui-text">
                            {item.cartQuantity}
                          </span>
                          <button
                            type="button"
                            aria-label={t('shop.increaseQuantity', { name: item.name })}
                            onClick={() =>
                              dispatch(
                                updateCartQuantity({
                                  itemId: item.id,
                                  quantity: item.cartQuantity + 1,
                                }),
                              )
                            }
                            disabled={item.cartQuantity >= item.quantity}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-canvas text-lg text-ui-text hover:border-ui-focus focus-visible:outline-2 focus-visible:outline-ui-focus disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Plus aria-hidden="true" focusable="false" className="h-4 w-4" />
                          </button>
                        </div>

                        <span className="flex w-full flex-wrap items-center justify-end gap-x-2 font-semibold text-ui-text sm:w-auto">
                          {item.discountedPrice !== undefined &&
                            item.discountedPrice < item.price && (
                              <del className="text-sm font-normal text-ui-text-muted">
                                ${(item.price * item.cartQuantity).toFixed(2)}
                              </del>
                            )}
                          <span>
                            ${((item.discountedPrice ?? item.price) * item.cartQuantity).toFixed(2)}
                          </span>
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 space-y-3 border-t border-ui-border pt-5 text-sm text-ui-text-muted">
              <div className="flex items-center justify-between">
                <span>{t('shop.items')}</span>
                <span>{totalItems}</span>
              </div>
              <div className="flex items-center justify-between text-lg font-semibold text-ui-text">
                <span>{t('shop.total')}</span>
                <span className="flex items-center gap-2">
                  {discountedTotal < totalPrice && (
                    <del className="text-sm font-normal text-ui-text-muted">
                      ${totalPrice.toFixed(2)}
                    </del>
                  )}
                  <span>${discountedTotal.toFixed(2)}</span>
                </span>
              </div>
            </div>
          </div>
        </PopupDialog>
      )}
    </main>
  );
}
