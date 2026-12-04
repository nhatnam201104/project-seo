import { useState } from "react";
import { Link } from "react-router";
import type { Address } from "~/features/address/api/address.types";
import { fullAddress } from "~/features/address/lib/format";
import type { AuthUser } from "~/features/auth/api/auth.types";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { formatVnd } from "~/lib/format";

const SAVED_PREVIEW_LIMIT = 8;

interface AccountLedgerProps {
  readonly orderCount: number;
  readonly savedCount: number;
  readonly addressCount: number;
}

export function AccountLedger({ orderCount, savedCount, addressCount }: AccountLedgerProps) {
  return (
    <div className="acct-ledger" data-testid="account-ledger">
      <Link to="/account?tab=orders" preventScrollReset>
        <span className="acct-ledger__num"><b>{orderCount}</b><span>Đơn hàng</span></span>
        <em>Xem đơn hàng →</em>
      </Link>
      <Link to="/account?tab=saved" preventScrollReset>
        <span className="acct-ledger__num"><b>{savedCount}</b><span>Đã lưu</span></span>
        <em>Xem đã lưu →</em>
      </Link>
      <Link to="/account/addresses">
        <span className="acct-ledger__num"><b>{addressCount}</b><span>Địa chỉ</span></span>
        <em>Quản lý địa chỉ →</em>
      </Link>
    </div>
  );
}

interface BlockHeadProps {
  readonly id: string;
  readonly title: string;
  readonly link?: { readonly to: string; readonly label: string; readonly preventScrollReset?: boolean };
}

export function AccountBlockHead({ id, title, link }: BlockHeadProps) {
  return (
    <div className="acct-block__head">
      <h2 id={id}>{title}</h2>
      {link ? (
        <Link to={link.to} preventScrollReset={link.preventScrollReset}>
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}

export function RecentOrdersBlock() {
  return (
    <section className="acct-block" aria-labelledby="orders-panel">
      <AccountBlockHead
        id="orders-panel"
        title="Đơn hàng gần đây"
        link={{ to: "/account?tab=orders", label: "Lịch sử đơn hàng →", preventScrollReset: true }}
      />
      <div className="acct-empty">
        <div>
          <strong>Chưa có đơn hàng nào</strong>
          <p>Đơn hàng hoàn tất hoặc đang giao sẽ hiển thị tại đây cùng trạng thái vận chuyển.</p>
        </div>
        <Link className="sp-btn sp-btn--sm" to="/products">Bắt đầu mua sắm</Link>
      </div>
    </section>
  );
}

function SavedPreviewCard({ item }: { readonly item: SavedItem }) {
  const [imageFailed, setImageFailed] = useState(false);
  const href = `/products/${encodeURIComponent(item.product_slug)}`;
  const thumbnail = item.thumbnail_url?.trim() ?? "";
  return (
    <article className="acct-saved-card">
      <Link className="acct-saved-card__media" to={href} tabIndex={-1} aria-hidden="true">
        {thumbnail && !imageFailed ? (
          <img
            src={thumbnail}
            alt=""
            width={400}
            height={300}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span>{item.product_name.slice(0, 2).toUpperCase()}</span>
        )}
      </Link>
      <div className="acct-saved-card__top">
        <h3><Link to={href}>{item.product_name}</Link></h3>
        <span>{formatVnd(item.unit_price)}</span>
      </div>
      <p>{item.variant_label || item.brand_name || "Mẫu đã lưu"}</p>
    </article>
  );
}

export function SavedPreviewBlock({ items }: { readonly items: readonly SavedItem[] }) {
  return (
    <section className="acct-block" aria-labelledby="saved-preview-panel">
      <AccountBlockHead
        id="saved-preview-panel"
        title="Mẫu kính đã lưu"
        link={{ to: "/account?tab=saved", label: `Xem tất cả (${items.length}) →`, preventScrollReset: true }}
      />
      {items.length > 0 ? (
        <div className="acct-saved-grid" data-testid="account-saved-preview">
          {items.slice(0, SAVED_PREVIEW_LIMIT).map((item) => (
            <SavedPreviewCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="acct-empty">
          <div>
            <strong>Chưa lưu mẫu kính nào</strong>
            <p>Nhấn biểu tượng trái tim trên mỗi sản phẩm để lưu lại và so sánh sau.</p>
          </div>
          <Link className="sp-btn sp-btn--sm sp-btn--ghost" to="/categories/gong-kinh">Xem gọng kính</Link>
        </div>
      )}
    </section>
  );
}

export function ProfileInfoBlock({ me }: { readonly me: AuthUser }) {
  return (
    <section className="acct-block" aria-labelledby="profile-panel">
      <AccountBlockHead id="profile-panel" title="Thông tin cá nhân" link={{ to: "/account/profile", label: "Chỉnh sửa →" }} />
      <div className="acct-kv">
        <strong>{me.full_name ?? "Chưa cập nhật tên"}</strong>
        <span>{me.email}</span>
        <span>{me.phone ?? "Chưa cung cấp số điện thoại"}</span>
      </div>
      <div className="acct-acts">
        <Link className="sp-btn sp-btn--sm" to="/account/profile">Sửa hồ sơ</Link>
        <Link className="sp-btn sp-btn--sm sp-btn--ghost" to="/account/profile#password">Đổi mật khẩu</Link>
      </div>
    </section>
  );
}

export function DefaultAddressBlock({ address }: { readonly address: Address | null }) {
  return (
    <section className="acct-block" aria-labelledby="address-panel">
      <AccountBlockHead id="address-panel" title="Địa chỉ mặc định" link={{ to: "/account/addresses", label: "Sổ địa chỉ →" }} />
      {address ? (
        <address className="acct-kv">
          <strong>{address.receiver_name} · {address.receiver_phone}</strong>
          <span>{fullAddress(address)}</span>
        </address>
      ) : (
        <p className="acct-kv">Bạn chưa lưu địa chỉ giao hàng nào.</p>
      )}
      <div className="acct-acts">
        <Link className="sp-btn sp-btn--sm sp-btn--ghost" to="/account/addresses/new">+ Thêm địa chỉ mới</Link>
      </div>
    </section>
  );
}

export function SecurityBlock() {
  return (
    <section className="acct-block acct-block--foot" aria-labelledby="security-panel">
      <AccountBlockHead id="security-panel" title="Bảo mật tài khoản" link={{ to: "/account/profile#password", label: "Cài đặt →" }} />
      <div className="acct-kv">
        <strong>Tài khoản đang hoạt động</strong>
        <span>Đổi mật khẩu định kỳ và đăng xuất khỏi thiết bị lạ từ thanh bên trái.</span>
      </div>
    </section>
  );
}
