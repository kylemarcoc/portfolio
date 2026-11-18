export {
  default as cartReducer,
  addToCart,
  clearCart,
  removeFromCart,
  updateCartQuantity,
  type CartLine,
  type CatalogItem,
} from './cartSlice';
export { cartApi, type DummyJsonCartProduct } from './api/cartApi';
export { useCartCatalog } from './hooks/useCartCatalog';
export { useCartMutations } from './hooks/useCartMutations';
export {
  useCartWorkflow,
  type CartQuantityUpdate,
  type UseCartWorkflowOptions,
} from './hooks/useCartWorkflow';
export { CartDialog, type CartDialogProps } from './components/CartDialog';
export { ProductCard, type ProductCardProps } from './components/ProductCard';
export { ProductPagination, type ProductPaginationProps } from './components/ProductPagination';
export {
  ITEMS_PER_PAGE,
  buildCartSummary,
  filterCatalogProducts,
  formatDiscountPercent,
  getSafeErrorSummary,
  paginateProducts,
  type CartProduct,
  type FilterValue,
  type SafeErrorSummary,
} from './utils/cartUtils';
