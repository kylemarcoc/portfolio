import { useTranslation } from 'react-i18next';
import { Button } from '@portfolio/ui';
import type { CatalogItem } from '../cartSlice';
import { formatDiscountPercent } from '../utils/cartUtils';

function getAddToCartLabel(
  available: boolean,
  remainingQuantity: number,
  t: (key: string) => string,
) {
  if (!available) return t('shop.unavailable');
  if (remainingQuantity === 0) return t('shop.maxReached');
  return t('shop.add');
}

export type ProductCardProps = {
  item: CatalogItem;
  cartQuantity: number;
  selectedQuantity: number | undefined;
  onQuantityChange: (itemId: string, value: string) => void;
  onAddToCart: (itemId: string) => void;
};

/** Catalog product card displaying pricing, availability, quantity picker, and add action. */
export function ProductCard({
  item,
  cartQuantity,
  selectedQuantity,
  onQuantityChange,
  onAddToCart,
}: ProductCardProps) {
  const { t } = useTranslation();
  const remainingQuantity = Math.max(item.quantity - cartQuantity, 0);
  const quantity = Math.min(selectedQuantity ?? 1, Math.max(remainingQuantity, 1));
  const hasDiscount = item.discountedPrice !== undefined && item.discountedPrice < item.price;
  const isActionDisabled = !item.available || remainingQuantity === 0;

  return (
    <article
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
            <p className="text-xs uppercase tracking-[0.2em] text-ui-text-muted">{item.category}</p>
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
                  percent: formatDiscountPercent(item.discountPercentage),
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
              onChange={(event) => onQuantityChange(item.id, event.target.value)}
              className="rounded-lg border border-ui-border bg-ui-canvas px-2 py-1.5 text-ui-text focus:border-ui-focus focus:outline-none focus:ring-2 focus:ring-ui-focus/20"
              disabled={isActionDisabled}
            >
              {Array.from({ length: Math.max(remainingQuantity, 1) }, (_, index) => index + 1).map(
                (value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ),
              )}
            </select>
          </label>

          <Button
            onClick={() => onAddToCart(item.id)}
            variant="primary"
            disabled={isActionDisabled}
            className="w-full sm:flex-1"
          >
            {getAddToCartLabel(item.available, remainingQuantity, t)}
          </Button>
        </div>
      </div>
    </article>
  );
}
