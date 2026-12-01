import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import type { CartDetail, SavedItem } from "../api/cart.types";
import { useCart } from "../context/CartProvider";
import { formatCartPrice } from "../lib/cart-format";
import { CartEmptyState } from "./CartEmptyState";
import { CartItemRow } from "./CartItemRow";
import { CartSummary } from "./CartSummary";
import { ClearCartDialog } from "./ClearCartDialog";
import { SavedForLaterSection } from "./SavedForLaterSection";

type CartPageProps = {
  initialCart: CartDetail;
  initialSavedItems: SavedItem[];
  recommendedProducts: ProductListItem[];
  isAuthenticated: boolean;
  loadError: string | null;
};

export function CartPage({
  initialCart,
  initialSavedItems,
  recommendedProducts,
  isAuthenticated,
  loadError,
}: CartPageProps) {
  const cartCtx = useCart();
  const navigate = useNavigate();
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  const { hydrateDetail, hydrateSavedItems } = cartCtx;

  useEffect(() => {
    hydrateDetail(initialCart);
  }, [initialCart, hydrateDetail]);

  useEffect(() => {
    hydrateSavedItems(initialSavedItems);
  }, [initialSavedItems, hydrateSavedItems]);

  const cart = cartCtx.detail ?? initialCart;
  const savedItems = cartCtx.savedItems ?? initialSavedItems;
  const hasItems = cart.items.length > 0;

  const handleSaveForLater = async (itemId: string) => {
    if (!isAuthenticated) {
      navigate("/login?redirectTo=%2Fcart");
      return;
    }
    const result = await cartCtx.saveForLater(itemId);
    if (!result.ok && result.requiresAuth) {
      navigate(result.redirectTo ?? "/login?redirectTo=%2Fcart");
    }
  };

  const handleClearConfirm = async () => {
    const result = await cartCtx.clearAll();
    if (result.ok) {
      setClearDialogOpen(false);
    }
  };

  return (
    <div className="sf-cart-page">
      <div className="sf-cart-main">
        <nav className="sf-cart-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Giỏ hàng</span>
        </nav>

        <div className="sf-cart-head">
          <h1>
            Giỏ hàng
            {cart.total_quantity > 0 ? (
              <span className="sf-cart-head__count">
                {" "}
                ({cart.total_quantity})
              </span>
            ) : null}
          </h1>
          {hasItems ? (
            <button
              type="button"
              className="sf-cart-clear-btn"
              disabled={Boolean(cartCtx.pendingKeys.clear)}
              onClick={() => setClearDialogOpen(true)}
            >
              Xóa toàn bộ giỏ hàng
            </button>
          ) : null}
        </div>

        {loadError ? (
          <div className="sf-cart-error-banner" role="alert">
            <span>{loadError}</span>
            <button
              type="button"
              className="sf-btn sf-btn--secondary sf-btn--sm"
              onClick={() => void cartCtx.refreshCart()}
            >
              Thử lại
            </button>
          </div>
        ) : null}

        {hasItems ? (
          <div className="sf-cart-layout">
            <section aria-labelledby="cart-items-heading">
              <h2 id="cart-items-heading" className="sr-only">
                Danh sách sản phẩm trong giỏ
              </h2>
              <ul className="sf-cart-list">
                {cart.items.map((item, index) => {
                  const busy = Boolean(
                    cartCtx.pendingKeys[`remove:${item.item_id}`] ||
                      cartCtx.pendingKeys[`save:${item.item_id}`],
                  );
                  return (
                    <CartItemRow
                      key={item.item_id}
                      item={item}
                      index={index}
                      busy={busy}
                      onQuantityChange={(itemId, nextQty) =>
                        cartCtx.updateItemQuantity(itemId, nextQty)
                      }
                      onFixStock={(itemId, availableStock) =>
                        cartCtx.updateItemQuantity(itemId, availableStock, {
                          immediate: true,
                        })
                      }
                      onSaveForLater={(itemId) => void handleSaveForLater(itemId)}
                      onRemove={(itemId) => void cartCtx.removeItem(itemId)}
                    />
                  );
                })}
              </ul>

              <Link className="sf-cart-continue" to="/products">
                ← Tiếp tục mua sắm
              </Link>
            </section>

            <CartSummary
              cart={cart}
              promoBusy={Boolean(cartCtx.pendingKeys.promo)}
              onApplyPromotion={cartCtx.applyPromotion}
              onRemovePromotion={cartCtx.removePromotion}
              onCheckout={cartCtx.notifyCheckoutComingSoon}
            />
          </div>
        ) : (
          <CartEmptyState recommendedProducts={recommendedProducts} />
        )}

        <SavedForLaterSection
          items={savedItems}
          isAuthenticated={isAuthenticated}
          mode="cart"
          pendingKeys={cartCtx.pendingKeys}
          onMoveToCart={(productId, variantId) =>
            void cartCtx.moveSavedToCart(productId, variantId)
          }
          onRemoveSaved={(productId) => void cartCtx.removeSavedItem(productId)}
        />
      </div>

      {hasItems ? (
        <div
          className="sf-cart-sticky-bar"
          role="region"
          aria-label="Thanh thanh toán nhanh"
        >
          <div className="sf-cart-sticky-bar__meta">
            <span className="sf-cart-sticky-bar__label">Tổng ước tính</span>
            <span className="sf-cart-sticky-bar__total">
              {formatCartPrice(cart.estimated_total)}
            </span>
            {!cart.can_checkout ? (
              <span className="sf-cart-sticky-bar__warn">
                Cần xử lý cảnh báo
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="sf-btn sf-btn--sm"
            disabled={!cart.can_checkout}
            aria-disabled={!cart.can_checkout}
            onClick={cartCtx.notifyCheckoutComingSoon}
          >
            THANH TOÁN ({cart.total_quantity})
          </button>
        </div>
      ) : null}

      <ClearCartDialog
        open={clearDialogOpen}
        totalQuantity={cart.total_quantity}
        busy={Boolean(cartCtx.pendingKeys.clear)}
        onCancel={() => setClearDialogOpen(false)}
        onConfirm={() => void handleClearConfirm()}
      />
    </div>
  );
}
