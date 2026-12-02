import { Form, Link } from "react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductFacets,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { formatVnd } from "~/lib/format";
import {
  buildMegaMenuData,
  STOREFRONT_NAV_BRANCHES,
  type StorefrontNavBranchSlug,
} from "./mega-menu";

export type StorefrontHeaderProps = {
  user: AuthUser | null;
  categories?: ReadonlyArray<CategoryTreeNode>;
  facets?: ProductFacets;
  featuredProducts?: ReadonlyArray<ProductListItem>;
  overlay?: boolean;
  cartCount?: number;
};

type MegaBranchSlug = Exclude<StorefrontNavBranchSlug, "about">;

function Icon({ name }: { name: "search" | "cart" | "menu" | "close" | "user" }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    cart: (
      <>
        <path d="M3 4h2l2.1 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L20 8H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    menu: <path d="M3 7h18M3 17h18" />,
    close: <path d="m5 5 14 14M19 5 5 19" />,
    user: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.8-4 3.1-6 7-6s6.2 2 7 6" />
      </>
    ),
  };
  return (
    <svg
      className="sf-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function StorefrontHeader({
  user,
  categories = [],
  facets = EMPTY_PRODUCT_FACETS,
  featuredProducts = [],
  overlay = false,
  cartCount,
}: StorefrontHeaderProps) {
  const cart = useOptionalCart();
  const resolvedCartCount = cartCount ?? cart?.summary.total_quantity ?? 0;
  const [activeMegaBranch, setActiveMegaBranch] =
    useState<MegaBranchSlug | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const navRefs = useRef<Partial<Record<MegaBranchSlug, HTMLAnchorElement | null>>>({});

  const activeMegaRef = useRef(activeMegaBranch);
  const accountOpenRef = useRef(accountOpen);
  const searchOpenRef = useRef(searchOpen);
  const mobileOpenRef = useRef(mobileOpen);

  activeMegaRef.current = activeMegaBranch;
  accountOpenRef.current = accountOpen;
  searchOpenRef.current = searchOpen;
  mobileOpenRef.current = mobileOpen;

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setActiveMegaBranch(null);
        setAccountOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (searchOpenRef.current) {
        setSearchOpen(false);
        searchTriggerRef.current?.focus();
        return;
      }
      if (accountOpenRef.current) {
        setAccountOpen(false);
        accountTriggerRef.current?.focus();
        return;
      }
      if (activeMegaRef.current) {
        const branchToFocus = activeMegaRef.current;
        setActiveMegaBranch(null);
        navRefs.current[branchToFocus]?.focus();
        return;
      }
      if (mobileOpenRef.current) {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const activePanel = useMemo(
    () =>
      activeMegaBranch
        ? buildMegaMenuData(
            activeMegaBranch,
            categories,
            facets,
            featuredProducts,
          )
        : null,
    [activeMegaBranch, categories, facets, featuredProducts],
  );

  const displayName =
    user?.full_name?.trim().split(/\s+/).at(-1) ?? user?.email.split("@")[0];

  const openMega = (slug: MegaBranchSlug) => {
    setActiveMegaBranch(slug);
    setAccountOpen(false);
  };

  return (
    <header
      ref={rootRef}
      role="banner"
      data-testid="sf-header"
      className={`sf-header${overlay ? " sf-header--overlay" : ""}`}
      onMouseLeave={() => setActiveMegaBranch(null)}
    >
      <div className="sf-header__bar">
        <Link className="sf-header__brand" to="/">
          PROJECTSALE
        </Link>

        <nav
          className={`sf-header__nav${mobileOpen ? " is-open" : ""}`}
          aria-label="Điều hướng chính"
        >
          {STOREFRONT_NAV_BRANCHES.map((branch) =>
            branch.hasMegaMenu ? (
              <Link
                key={branch.slug}
                ref={(el) => {
                  navRefs.current[branch.slug as MegaBranchSlug] = el;
                }}
                to={branch.href}
                data-testid={branch.testId}
                aria-expanded={activeMegaBranch === branch.slug}
                aria-controls="sf-mega-menu"
                onMouseEnter={() => openMega(branch.slug as MegaBranchSlug)}
                onPointerEnter={() => openMega(branch.slug as MegaBranchSlug)}
                onFocus={() => openMega(branch.slug as MegaBranchSlug)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    openMega(branch.slug as MegaBranchSlug);
                  }
                }}
                onClick={() => {
                  setActiveMegaBranch(null);
                  setMobileOpen(false);
                }}
              >
                {branch.label}
              </Link>
            ) : (
              <a
                key={branch.slug}
                href={branch.href}
                data-testid={branch.testId}
                onMouseEnter={() => setActiveMegaBranch(null)}
                onFocus={() => setActiveMegaBranch(null)}
                onClick={() => {
                  setActiveMegaBranch(null);
                  setMobileOpen(false);
                }}
              >
                {branch.label}
              </a>
            ),
          )}
        </nav>

        <div className="sf-header__actions">
          <button
            ref={searchTriggerRef}
            className="sf-header__icon-button"
            type="button"
            data-testid="sf-search-trigger"
            aria-label="Tìm kiếm"
            onClick={() => {
              setSearchOpen(true);
              setActiveMegaBranch(null);
              setAccountOpen(false);
            }}
          >
            <Icon name="search" />
          </button>

          {user ? (
            <div className="sf-header__account-wrap">
              <button
                ref={accountTriggerRef}
                type="button"
                className="sf-header__account"
                data-testid="sf-account-trigger"
                aria-label={`Tài khoản ${displayName ?? "thành viên"}`}
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => {
                  setAccountOpen((value) => !value);
                  setActiveMegaBranch(null);
                }}
              >
                <Icon name="user" />
                <span className="sf-header__action-label">
                  {displayName ?? "Tài khoản"}
                </span>
              </button>
              {accountOpen ? (
                <div id="account-menu" className="sf-account-menu">
                  <p>
                    Đã đăng nhập với
                    <br />
                    <strong>{user.email}</strong>
                  </p>
                  <Link to="/account" onClick={() => setAccountOpen(false)}>
                    Tổng quan tài khoản
                  </Link>
                  <Link
                    to="/account?tab=orders"
                    onClick={() => setAccountOpen(false)}
                  >
                    Đơn hàng của tôi
                  </Link>
                  <Link
                    to="/account?tab=saved"
                    onClick={() => setAccountOpen(false)}
                  >
                    Sản phẩm đã lưu
                  </Link>
                  <Link
                    to="/account/addresses"
                    onClick={() => setAccountOpen(false)}
                  >
                    Sổ địa chỉ
                  </Link>
                  <Link
                    to="/account/profile"
                    onClick={() => setAccountOpen(false)}
                  >
                    Chỉnh sửa hồ sơ
                  </Link>
                  {user.role === "ADMIN" ? (
                    <Link to="/admin" onClick={() => setAccountOpen(false)}>
                      Quản trị hệ thống
                    </Link>
                  ) : null}
                  <Form method="post" action="/logout">
                    <button type="submit">Đăng xuất</button>
                  </Form>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              data-testid="sf-login-link"
              className="sf-header__login"
              to="/login"
              aria-label="Đăng nhập"
            >
              <Icon name="user" />
              <span className="sf-header__action-label">Đăng nhập</span>
            </Link>
          )}

          <Link
            data-testid="sf-cart-link"
            className="sf-header__cart"
            to="/cart"
            aria-label={`Giỏ hàng, ${resolvedCartCount} sản phẩm`}
            onClick={(event) => {
              if (
                !cart ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              ) {
                return;
              }
              event.preventDefault();
              setActiveMegaBranch(null);
              setAccountOpen(false);
              setMobileOpen(false);
              cart.openDrawer();
            }}
          >
            <Icon name="cart" />
            <span className="sf-header__cart-label">
              {`Giỏ hàng (${resolvedCartCount})`}
            </span>
            <span
              className="sf-header__cart-mobile-count"
              aria-hidden="true"
            >
              {`(${resolvedCartCount})`}
            </span>
          </Link>

          <button
            ref={mobileTriggerRef}
            className="sf-header__mobile"
            type="button"
            data-testid="sf-mobile-menu-trigger"
            aria-label={mobileOpen ? "Đóng điều hướng" : "Mở điều hướng"}
            aria-expanded={mobileOpen}
            onClick={() => {
              setMobileOpen((value) => !value);
              setActiveMegaBranch(null);
              setAccountOpen(false);
            }}
          >
            <Icon name={mobileOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {activePanel ? (
        <div
          id="sf-mega-menu"
          role="region"
          data-testid="sf-mega-menu"
          aria-label={`Danh mục ${activePanel.branch.label}`}
          className="sf-mega-menu"
        >
          <div className="sf-mega-menu__inner">
            <div className="sf-mega-menu__columns">
              <section data-testid="sf-mega-col-style">
                <h2>Kiểu dáng</h2>
                {activePanel.styleLinks.length > 0 ? (
                  activePanel.styleLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setActiveMegaBranch(null)}
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    to={activePanel.branch.href}
                    onClick={() => setActiveMegaBranch(null)}
                  >
                    {`Khám phá ${activePanel.branch.label}`}
                  </Link>
                )}
              </section>

              <section data-testid="sf-mega-col-material">
                <h2>Chất liệu</h2>
                {activePanel.materialLinks.length > 0 ? (
                  activePanel.materialLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setActiveMegaBranch(null)}
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    to={`/products?category=${encodeURIComponent(activePanel.branch.slug)}`}
                    onClick={() => setActiveMegaBranch(null)}
                  >
                    {`Lọc theo chất liệu`}
                  </Link>
                )}
              </section>

              <section data-testid="sf-mega-col-brand">
                <h2>Thương hiệu</h2>
                {activePanel.brandLinks.length > 0 ? (
                  activePanel.brandLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setActiveMegaBranch(null)}
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    to="/brands"
                    onClick={() => setActiveMegaBranch(null)}
                  >
                    Tất cả thương hiệu
                  </Link>
                )}
              </section>

              <section data-testid="sf-mega-col-feature">
                <h2>Tính năng</h2>
                {activePanel.featureLinks.length > 0 ? (
                  activePanel.featureLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setActiveMegaBranch(null)}
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    to={`/products?category=${encodeURIComponent(activePanel.branch.slug)}`}
                    onClick={() => setActiveMegaBranch(null)}
                  >
                    {`Tất cả tùy chọn`}
                  </Link>
                )}
              </section>
            </div>

            <div className="sf-mega-menu__featured" data-testid="sf-mega-featured">
              {activePanel.featuredProducts.length > 0 ? (
                <div className="sf-mega-menu__cards">
                  {activePanel.featuredProducts.map((product) => (
                    <Link
                      key={product.id}
                      className="sf-mega-card"
                      to={`/products/${encodeURIComponent(product.slug)}`}
                      onClick={() => setActiveMegaBranch(null)}
                    >
                      <div className="sf-mega-card__media">
                        {product.thumbnail_url ? (
                          <img
                            src={product.thumbnail_url}
                            alt={product.name}
                            width={320}
                            height={240}
                            loading="lazy"
                          />
                        ) : null}
                      </div>
                      <div className="sf-mega-card__body">
                        <span className="sf-mega-card__name">{product.name}</span>
                        <span className="sf-mega-card__price">
                          {formatVnd(product.min_price)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  className="sf-mega-menu__cta"
                  to={activePanel.branch.href}
                  onClick={() => setActiveMegaBranch(null)}
                >
                  {`Xem tất cả ${activePanel.branch.label} →`}
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {searchOpen ? (
        <div
          className="sf-search"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm sản phẩm"
        >
          <Form
            action="/products"
            method="get"
            className="sf-search__form"
            onSubmit={() => setSearchOpen(false)}
          >
            <label htmlFor="store-search">Tìm kiếm sản phẩm</label>
            <div>
              <input
                ref={searchInputRef}
                id="store-search"
                name="q"
                type="search"
                placeholder="Gọng kính, tròng kính, kính mát…"
              />
              <button type="submit">Tìm kiếm</button>
            </div>
          </Form>
          <button
            type="button"
            className="sf-search__close"
            aria-label="Đóng tìm kiếm"
            onClick={() => {
              setSearchOpen(false);
              searchTriggerRef.current?.focus();
            }}
          >
            <Icon name="close" />
          </button>
        </div>
      ) : null}
    </header>
  );
}
