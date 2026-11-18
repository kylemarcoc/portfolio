import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ITEMS_PER_PAGE } from '../utils/cartUtils';

export type ProductPaginationProps = {
  page: number;
  totalPages: number;
  totalProducts: number;
  onPageChange: (page: number) => void;
  position: 'top' | 'bottom';
};

/** Synchronized pagination bar showing current item range and page controls. */
export function ProductPagination({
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
