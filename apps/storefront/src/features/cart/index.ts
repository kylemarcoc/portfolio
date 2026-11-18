export {
  default as cartReducer,
  addToCart,
  clearCart,
  removeFromCart,
  setCatalogItems,
  updateCartQuantity,
  catalogItems,
  type CartLine,
  type CatalogItem,
} from './cartSlice';
export { cartApi, type DummyJsonCartProduct } from './api/cartApi';
export { useCartCatalog } from './hooks/useCartCatalog';
export { useCartMutations } from './hooks/useCartMutations';
export { CartDialog, type CartDialogProps } from './components/CartDialog';
export { ProductCard, type ProductCardProps } from './components/ProductCard';
export { ProductPagination, type ProductPaginationProps } from './components/ProductPagination';
export {
  ITEMS_PER_PAGE,
  buildCartSummary,
  filterCatalogProducts,
  formatDiscountPercent,
  paginateProducts,
  type CartProduct,
  type FilterValue,
} from './utils/cartUtils';
