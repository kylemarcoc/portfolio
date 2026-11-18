import type { RefObject } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PopupDialog } from '@portfolio/ui';
import type { CartProduct } from '../utils/cartUtils';

export type CartDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  cartCloseRef: RefObject<HTMLButtonElement | null>;
  cartTriggerRef: RefObject<HTMLButtonElement | null>;
  cartProducts: CartProduct[];
  totalItems: number;
  totalPrice: number;
  discountedTotal: number;
  onClearCart: () => void;
  onRemoveItem: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, quantity: number) => void;
};

/** Slide-over cart drawer displaying selected items, quantity adjustments, and totals. */
export function CartDialog({
  isOpen,
  onClose,
  cartCloseRef,
  cartTriggerRef,
  cartProducts,
  totalItems,
  totalPrice,
  discountedTotal,
  onClearCart,
  onRemoveItem,
  onUpdateQuantity,
}: CartDialogProps) {
  const { t } = useTranslation();

  if (!isOpen) {
    return null;
  }

  return (
    <PopupDialog
      labelledBy="cart-dialog-title"
      closeLabel={t('shop.closeCart')}
      onClose={onClose}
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
              onClick={onClearCart}
              className="text-sm font-medium text-ui-text-muted transition hover:text-ui-text"
            >
              {t('shop.clear')}
            </button>
          )}
          <button
            ref={cartCloseRef}
            type="button"
            onClick={onClose}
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
                      onClick={() => onRemoveItem(item.id)}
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
                          onUpdateQuantity(item.id, Math.max(item.cartQuantity - 1, 0))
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
                        onClick={() => onUpdateQuantity(item.id, item.cartQuantity + 1)}
                        disabled={item.cartQuantity >= item.quantity}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-canvas text-lg text-ui-text hover:border-ui-focus focus-visible:outline-2 focus-visible:outline-ui-focus disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus aria-hidden="true" focusable="false" className="h-4 w-4" />
                      </button>
                    </div>

                    <span className="flex w-full flex-wrap items-center justify-end gap-x-2 font-semibold text-ui-text sm:w-auto">
                      {item.discountedPrice !== undefined && item.discountedPrice < item.price && (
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
  );
}
