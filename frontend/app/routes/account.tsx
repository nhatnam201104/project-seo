import { useState, useSyncExternalStore } from "react";
import { data, Link, useLocation, useSearchParams } from "react-router";
import type { Route } from "./+types/account";
import { requireUser } from "~/lib/auth.server";
import { isEndpointMissing } from "~/lib/action-error.server";
import { AccountShell, PageHeading } from "~/components/store/AccountShell";
import {
  AccountLedger,
  DefaultAddressBlock,
  ProfileInfoBlock,
  RecentOrdersBlock,
  SavedPreviewBlock,
  SecurityBlock,
} from "~/components/store/AccountOverview";
import * as addressApi from "~/features/address/api/address.api";
import type { Address } from "~/features/address/api/address.types";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { SavedForLaterSection } from "~/features/cart/components/SavedForLaterSection";
import { useOptionalCart } from "~/features/cart/context/CartProvider";

type AccountTab = "overview" | "orders" | "saved";

type SavedState = {
  readonly source: readonly SavedItem[];
  readonly items: readonly SavedItem[];
};

const subscribeNoop = () => () => {};
const readIsClient = () => true;
const readIsServer = () => false;

function parseAccountTab(value: string | null): AccountTab {
  if (value === "orders" || value === "saved") {
    return value;
  }
  return "overview";
}

function OrdersPanel({ heading }: { heading: string }) {
  return (
    <section className="sp-panel sp-orders" aria-labelledby="orders-panel">
      <h2 id="orders-panel">{heading}</h2>
      <div className="sp-orders__empty">
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></svg>
        <p className="sp-panel__name">Chưa có đơn hàng nào</p>
        <p>Đơn hàng bạn mua sẽ xuất hiện tại đây.</p>
        <Link className="sp-btn sp-btn--sm" to="/products">Bắt đầu mua sắm</Link>
      </div>
    </section>
  );
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "Tài khoản — ProjectSale" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = await requireUser(request, context);
  const me = auth.user;

  let addresses: Address[] = [];
  let savedItems: SavedItem[] = [];

  const addressTask = (async () => {
    try {
      addresses = await addressApi.listAddresses(auth.client, request.signal);
    } catch (error) {
      if (!isEndpointMissing(error)) throw error;
    }
  })();

  const savedTask = (async () => {
    try {
      savedItems = await cartApi.getSavedItems(auth.client, request.signal);
    } catch {
      savedItems = [];
    }
  })();

  await Promise.all([addressTask, savedTask]);

  const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0] ?? null;

  const setCookie = await auth.commit();
  return data(
    { me, defaultAddress, addressCount: addresses.length, savedItems },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const { me, defaultAddress, addressCount, savedItems: loaderSavedItems } = loaderData;
  const cart = useOptionalCart();
  const [savedState, setSavedState] = useState<SavedState>(() => ({
    source: loaderSavedItems,
    items: loaderSavedItems,
  }));
  if (savedState.source !== loaderSavedItems) {
    setSavedState({ source: loaderSavedItems, items: loaderSavedItems });
  }
  const savedItems =
    savedState.source === loaderSavedItems ? savedState.items : loaderSavedItems;

  const updateSavedItems = (next: (current: readonly SavedItem[]) => readonly SavedItem[]) => {
    setSavedState((prev) => ({ ...prev, items: next(prev.items) }));
  };

  const handleMoveToCart = async (
    productId: string,
    variantId?: string | null,
  ) => {
    if (!cart) return;
    const res = await cart.moveSavedToCart(productId, variantId);
    if (!res.ok) return;
    const serverSaved = res.savedItems;
    updateSavedItems((current) =>
      serverSaved ?? current.filter((item) => item.product_id !== productId),
    );
  };

  const handleRemoveSaved = async (productId: string) => {
    if (!cart) return;
    const res = await cart.removeSavedItem(productId);
    if (!res.ok) return;
    updateSavedItems((current) => current.filter((item) => item.product_id !== productId));
  };

  const firstName = me.full_name?.trim().split(/\s+/).at(-1) ?? me.email.split("@")[0] ?? "bạn";
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isClient = useSyncExternalStore(subscribeNoop, readIsClient, readIsServer);
  const hashTab = isClient ? location.hash.replace(/^#/, "") : "";
  const activeTab = parseAccountTab(searchParams.get("tab") ?? hashTab);

  const headingByTab: Record<AccountTab, { title: string; lead: string }> = {
    overview: {
      title: `Xin chào, ${firstName}.`,
      lead: "Theo dõi đơn hàng, mẫu kính đã lưu và thông tin giao nhận của bạn.",
    },
    orders: {
      title: "Đơn hàng",
      lead: "Theo dõi trạng thái và lịch sử đơn hàng của bạn.",
    },
    saved: {
      title: "Đã lưu",
      lead: "Danh sách sản phẩm bạn đã lưu để xem lại.",
    },
  };

  const heading = headingByTab[activeTab];

  return (
    <AccountShell active={activeTab}>
      <PageHeading
        title={heading.title}
        lead={heading.lead}
        action={
          activeTab === "overview" ? (
            <Link className="sp-btn sp-btn--sm sp-btn--ghost" to="/products">
              Tiếp tục xem kính →
            </Link>
          ) : undefined
        }
      />

      <div className={activeTab === "overview" ? "sp-overview sp-overview--home" : "sp-overview"}>
        {activeTab === "saved" ? (
          <SavedForLaterSection
            items={savedItems}
            isAuthenticated
            mode="account"
            pendingKeys={cart?.pendingKeys}
            onMoveToCart={(productId, variantId) =>
              void handleMoveToCart(productId, variantId)
            }
            onRemoveSaved={(productId) => void handleRemoveSaved(productId)}
          />
        ) : activeTab === "orders" ? (
          <OrdersPanel heading="Đơn hàng của bạn" />
        ) : (
          <>
            <AccountLedger
              orderCount={0}
              savedCount={savedItems.length}
              addressCount={addressCount}
            />
            <div className="acct-workbench" data-testid="account-workbench">
              <div className="acct-col" data-testid="account-col-main">
                <RecentOrdersBlock />
                <SavedPreviewBlock items={savedItems} />
              </div>
              <aside className="acct-side" aria-label="Thông tin tài khoản" data-testid="account-col-side">
                <ProfileInfoBlock me={me} />
                <DefaultAddressBlock address={defaultAddress} />
                <SecurityBlock />
              </aside>
            </div>
          </>
        )}
      </div>
    </AccountShell>
  );
}
