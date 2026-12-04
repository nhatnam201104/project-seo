import { Form, Link } from "react-router";
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import {
  EMPTY_PRODUCT_FACETS,
  type ProductListItem,
} from "~/features/admin-products/api/product.types";
import {
  isValidProductImageUrl,
  productInitials,
} from "~/features/admin-products/lib/product-meta";
import type { AuthUser } from "~/features/auth/api/auth.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { HEADER_NAV_ITEMS } from "~/features/storefront-home/lib/homepage-content";
import type {
  MegaMenuBranchSlug,
  StorefrontNavData,
} from "~/features/storefront-home/lib/homepage.types";
import { formatVnd } from "~/lib/format";

type StorefrontHeaderProps = {
  user: AuthUser | null;
  categories?: ReadonlyArray<CategoryTreeNode>;
  navData?: Partial<StorefrontNavData>;
  overlay?: boolean;
  cartCount?: number;
};

function Icon({
  name,
}: {
  name: "search" | "cart" | "menu" | "close" | "user" | "chevron";
}) {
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
    chevron: <path d="m6 9 6 6 6-6" />,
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

function collectBranchNodes(
  nodes: ReadonlyArray<CategoryTreeNode>,
  branchSlug: MegaMenuBranchSlug,
): { root: CategoryTreeNode | null; descendants: CategoryTreeNode[] } {
  const findNode = (
    items: ReadonlyArray<CategoryTreeNode>,
  ): CategoryTreeNode | null => {
    for (const item of items) {
      if (item.slug === branchSlug) return item;
      const found = findNode(item.children ?? []);
      if (found) return found;
    }
    return null;
  };
  const root = findNode(nodes);
  if (!root) {
    return { root: null, descendants: [] };
  }
  const descendants: CategoryTreeNode[] = [];
  const collect = (items: ReadonlyArray<CategoryTreeNode>) => {
    for (const item of items) {
      descendants.push(item);
      if (item.children?.length) {
        collect(item.children);
      }
    }
  };
  collect(root.children ?? []);
  return { root, descendants };
}

function isFeatureCategory(slug: string): boolean {
  const normalized = slug.toLowerCase();
  return (
    normalized.includes("anh-sang-xanh") ||
    normalized.includes("doi-mau") ||
    normalized.includes("polarized") ||
    normalized.includes("chong-") ||
    normalized.includes("uv")
  );
}

function collectBranchSlugSet(
  categories: ReadonlyArray<CategoryTreeNode>,
  branchSlug: MegaMenuBranchSlug,
): Set<string> {
  const { descendants } = collectBranchNodes(categories, branchSlug);
  const set = new Set<string>([branchSlug]);
  for (const child of descendants) {
    set.add(child.slug);
  }
  return set;
}

export function StorefrontHeader({
  user,
  categories = [],
  navData,
  overlay = false,
  cartCount,
}: StorefrontHeaderProps) {
  const cart = useOptionalCart();
  const resolvedCartCount = cartCount ?? cart?.summary.total_quantity ?? 0;

  const [activeBranch, setActiveBranch] = useState<MegaMenuBranchSlug | null>(
    null,
  );
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpandedBranch, setMobileExpandedBranch] =
    useState<MegaMenuBranchSlug | null>("gong-kinh");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const rootRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const lastMegaTriggerRef = useRef<HTMLAnchorElement | null>(null);
  const suppressFocusOpenRef = useRef(false);
  const navRefs = useRef<Partial<Record<MegaMenuBranchSlug, HTMLAnchorElement | null>>>({});

  const resolvedCategories = useMemo(
    () =>
      navData?.categories && navData.categories.length > 0
        ? navData.categories
        : categories,
    [categories, navData?.categories],
  );

  const resolvedBrands = useMemo(
    () => (navData?.brands ?? []).filter((brand) => brand.status === "ACTIVE"),
    [navData?.brands],
  );

  const resolvedFacets = navData?.facets ?? EMPTY_PRODUCT_FACETS;
  const resolvedFeatured = useMemo(
    () => navData?.featuredProducts ?? [],
    [navData?.featuredProducts],
  );

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setActiveBranch(null);
        setAccountOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (searchOpen) {
        setSearchOpen(false);
        searchTriggerRef.current?.focus();
        return;
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
        return;
      }
      if (accountOpen) {
        setAccountOpen(false);
        accountTriggerRef.current?.focus();
        return;
      }
      if (activeBranch) {
        const trigger = navRefs.current[activeBranch] ?? lastMegaTriggerRef.current;
        setActiveBranch(null);
        if (trigger) {
          suppressFocusOpenRef.current = true;
          trigger.focus();
          suppressFocusOpenRef.current = false;
        }
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen, activeBranch, mobileOpen, searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      searchRef.current?.focus();
    }
  }, [searchOpen]);

  const activeNavItem = activeBranch
    ? HEADER_NAV_ITEMS.find((item) => item.key === activeBranch) ?? null
    : null;

  const megaData = useMemo(() => {
    if (!activeBranch) return null;
    const { descendants } = collectBranchNodes(resolvedCategories, activeBranch);
    const styleChildren = descendants.filter((c) => !isFeatureCategory(c.slug));
    const featureChildren = descendants.filter((c) => isFeatureCategory(c.slug));
    const faceTags = resolvedFacets.face_tags.slice(0, 5);
    const materials = resolvedFacets.materials.slice(0, 6);
    const lensOptions = (resolvedFacets.lens_options ?? []).slice(0, 6);
    const brands = resolvedBrands.slice(0, 6);

    const branchSlugs = collectBranchSlugSet(resolvedCategories, activeBranch);
    const matchingProducts = resolvedFeatured.filter((item) =>
      branchSlugs.has(item.category?.slug ?? ""),
    );
    const seenIds = new Set(matchingProducts.map((item) => item.id));
    const featuredProducts: ProductListItem[] = [...matchingProducts];
    for (const item of resolvedFeatured) {
      if (featuredProducts.length >= 3) break;
      if (!seenIds.has(item.id)) {
        featuredProducts.push(item);
        seenIds.add(item.id);
      }
    }

    return {
      styleChildren,
      featureChildren,
      faceTags,
      materials,
      lensOptions,
      brands,
      featuredProducts: featuredProducts.slice(0, 3),
    };
  }, [
    activeBranch,
    resolvedBrands,
    resolvedCategories,
    resolvedFacets.face_tags,
    resolvedFacets.lens_options,
    resolvedFacets.materials,
    resolvedFeatured,
  ]);

  const displayName =
    user?.full_name?.trim().split(/\s+/).at(-1) ?? user?.email.split("@")[0];

  const closeAllMenus = () => {
    setActiveBranch(null);
    setAccountOpen(false);
    setMobileOpen(false);
  };

  const handleNavClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    closeAllMenus();
    if (event.detail > 0) event.currentTarget.blur();
  };

  return (
    <header
      ref={rootRef}
      data-testid="sf-header"
      className={`sf-header${overlay ? " sf-header--overlay" : ""}`}
      onMouseLeave={() => setActiveBranch(null)}
    >
      <div className="sf-header__bar">
        <Link
          className="sf-header__brand"
          to="/"
          onClick={closeAllMenus}
        >
          PROJECTSALE
        </Link>

        <nav className="sf-header__nav" aria-label="Điều hướng chính">
          {HEADER_NAV_ITEMS.map((item) => {
            if (!item.hasMegaMenu) {
              return (
                <a
                  key={item.key}
                  href={item.href}
                  data-testid={item.testId}
                  onMouseEnter={() => setActiveBranch(null)}
                  onFocus={() => setActiveBranch(null)}
                  onClick={handleNavClick}
                >
                  {item.label}
                </a>
              );
            }

            const branchKey = item.key as MegaMenuBranchSlug;
            const isOpen = activeBranch === branchKey;

            return (
              <Link
                key={item.key}
                ref={(el) => {
                  navRefs.current[branchKey] = el;
                }}
                to={item.href}
                data-testid={item.testId}
                aria-haspopup="true"
                aria-expanded={isOpen}
                aria-controls="sf-mega-menu"
                className={isOpen ? "is-mega-active" : undefined}
                onMouseEnter={() => {
                  lastMegaTriggerRef.current = navRefs.current[branchKey] ?? null;
                  setActiveBranch(branchKey);
                  setAccountOpen(false);
                }}
                onFocus={() => {
                  if (suppressFocusOpenRef.current) {
                    suppressFocusOpenRef.current = false;
                    return;
                  }
                  lastMegaTriggerRef.current = navRefs.current[branchKey] ?? null;
                  setActiveBranch(branchKey);
                }}
                onClick={handleNavClick}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="sf-header__actions">
          <button
            ref={searchTriggerRef}
            className="sf-header__icon-button"
            type="button"
            aria-label="Tìm kiếm"
            onClick={() => {
              setActiveBranch(null);
              setAccountOpen(false);
              setSearchOpen(true);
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
                aria-label={`${displayName ?? "Thành viên"} · Tài khoản / Account`}
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => {
                  setAccountOpen((value) => !value);
                  setActiveBranch(null);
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
                    Đang đăng nhập
                    <br />
                    <strong>{user.email}</strong>
                  </p>
                  <Link to="/account" onClick={() => setAccountOpen(false)}>
                    Account overview
                  </Link>
                  <Link
                    to="/account?tab=orders"
                    onClick={() => setAccountOpen(false)}
                  >
                    My orders
                  </Link>
                  <Link
                    to="/account?tab=saved"
                    onClick={() => setAccountOpen(false)}
                  >
                    Saved items
                  </Link>
                  <Link
                    to="/account/addresses"
                    onClick={() => setAccountOpen(false)}
                  >
                    Addresses
                  </Link>
                  <Link
                    to="/account/profile"
                    onClick={() => setAccountOpen(false)}
                  >
                    Edit profile
                  </Link>
                  {user.role === "ADMIN" ? (
                    <Link to="/admin" onClick={() => setAccountOpen(false)}>
                      Administration
                    </Link>
                  ) : null}
                  <Form method="post" action="/logout">
                    <button type="submit">Log out</button>
                  </Form>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              className="sf-header__login"
              to="/login"
              aria-label="Đăng nhập"
              onClick={closeAllMenus}
            >
              <Icon name="user" />
              <span className="sf-header__action-label">Đăng nhập</span>
            </Link>
          )}

          <Link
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
              closeAllMenus();
              cart.openDrawer();
            }}
          >
            <Icon name="cart" />
            <span className="sf-header__cart-label">
              {`Giỏ hàng (${resolvedCartCount})`}
            </span>
            <span className="sf-header__cart-mobile-count" aria-hidden="true">
              {`(${resolvedCartCount})`}
            </span>
          </Link>

          <button
            ref={mobileTriggerRef}
            className="sf-header__mobile"
            type="button"
            aria-label={mobileOpen ? "Đóng điều hướng" : "Mở điều hướng"}
            aria-expanded={mobileOpen}
            aria-controls="sf-mobile-drawer"
            onClick={() => {
              setMobileOpen((value) => !value);
              setActiveBranch(null);
              setAccountOpen(false);
            }}
          >
            <Icon name={mobileOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {activeBranch && activeNavItem && megaData ? (
        <div
          id="sf-mega-menu"
          data-testid="sf-mega-menu"
          className="sf-mega-menu"
          role="region"
          aria-label={`Menu ${activeNavItem.label}`}
        >
          <div
            className="sf-mega-menu__inner"
            data-cols={megaData.styleChildren.length > 0 ? 5 : 4}
          >
            <div className="sf-mega-menu__cols">
              {megaData.styleChildren.length > 0 ? (
                <section
                  aria-labelledby="mega-col-branch"
                  data-testid="sf-mega-col-branch"
                >
                  <h2 id="mega-col-branch">{activeNavItem.label}</h2>
                  {megaData.styleChildren.map((child) => (
                    <Link
                      key={child.id}
                      to={`/categories/${encodeURIComponent(child.slug)}`}
                      onClick={closeAllMenus}
                    >
                      {child.name}
                    </Link>
                  ))}
                </section>
              ) : null}

              <section
                aria-labelledby="mega-col-style"
                data-testid="sf-mega-col-style"
              >
                <h2 id="mega-col-style">Kiểu dáng</h2>
                {megaData.faceTags.map((tag) => (
                  <Link
                    key={tag.value}
                    to={`/products?category=${encodeURIComponent(activeBranch)}&faceTag=${encodeURIComponent(tag.value)}`}
                    onClick={closeAllMenus}
                  >
                    {tag.value}
                  </Link>
                ))}
                {megaData.faceTags.length === 0 ? (
                  <Link
                    to={`/categories/${encodeURIComponent(activeBranch)}`}
                    onClick={closeAllMenus}
                  >
                    Tất cả {activeNavItem.label} →
                  </Link>
                ) : null}
              </section>

              <section aria-labelledby="mega-col-material">
                <h2 id="mega-col-material">Chất liệu</h2>
                {megaData.materials.length > 0 ? (
                  megaData.materials.map((item) => (
                    <Link
                      key={item.value}
                      to={`/products?category=${encodeURIComponent(activeBranch)}&material=${encodeURIComponent(item.value)}`}
                      onClick={closeAllMenus}
                    >
                      {item.value}
                    </Link>
                  ))
                ) : (
                  <Link
                    to={`/products?category=${encodeURIComponent(activeBranch)}`}
                    onClick={closeAllMenus}
                  >
                    Xem theo chất liệu →
                  </Link>
                )}
              </section>

              <section aria-labelledby="mega-col-brand">
                <h2 id="mega-col-brand">Thương hiệu</h2>
                {megaData.brands.length > 0 ? (
                  megaData.brands.map((brand) => (
                    <Link
                      key={brand.id}
                      to={`/brands/${encodeURIComponent(brand.slug)}`}
                      onClick={closeAllMenus}
                    >
                      {brand.name}
                    </Link>
                  ))
                ) : (
                  <Link to="/brands" onClick={closeAllMenus}>
                    Tất cả thương hiệu →
                  </Link>
                )}
              </section>

              <section aria-labelledby="mega-col-feature">
                <h2 id="mega-col-feature">Tính năng</h2>
                {megaData.featureChildren.map((child) => (
                  <Link
                    key={child.id}
                    to={`/categories/${encodeURIComponent(child.slug)}`}
                    onClick={closeAllMenus}
                  >
                    {child.name}
                  </Link>
                ))}
                {megaData.lensOptions.map((opt) => (
                  <Link
                    key={opt.value}
                    to={`/products?lensOption=${encodeURIComponent(opt.value)}`}
                    onClick={closeAllMenus}
                  >
                    {opt.value}
                  </Link>
                ))}
                {megaData.featureChildren.length === 0 &&
                megaData.lensOptions.length === 0 ? (
                  <Link
                    to={`/categories/${encodeURIComponent(activeBranch)}`}
                    onClick={closeAllMenus}
                  >
                    Khám phá {activeNavItem.label} →
                  </Link>
                ) : null}
              </section>
            </div>

            <div className="sf-mega-menu__featured">
              <div className="sf-mega-menu__featured-head">
                <span>Tuyển chọn {activeNavItem.label}</span>
                <Link
                  to={`/categories/${encodeURIComponent(activeBranch)}`}
                  onClick={closeAllMenus}
                >
                  Xem tất cả →
                </Link>
              </div>
              {megaData.featuredProducts.length > 0 ? (
                <div className="sf-mega-menu__products">
                  {megaData.featuredProducts.map((product) => {
                    const imgUrl = product.thumbnail_url?.trim() ?? "";
                    const canShowImg =
                      isValidProductImageUrl(imgUrl) && !failedImages[imgUrl];
                    return (
                      <Link
                        key={product.id}
                        className="sf-mega-menu__product"
                        to={`/products/${encodeURIComponent(product.slug)}`}
                        onClick={closeAllMenus}
                      >
                        <div className="sf-mega-menu__product-media">
                          {canShowImg ? (
                            <img
                              src={imgUrl}
                              alt={product.name}
                              loading="lazy"
                              draggable={false}
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [imgUrl]: true,
                                }))
                              }
                            />
                          ) : (
                            <span
                              className="sf-mega-menu__product-initials"
                              aria-hidden="true"
                            >
                              {productInitials(product.name)}
                            </span>
                          )}
                        </div>
                        <div className="sf-mega-menu__product-body">
                          <strong className="sf-mega-menu__product-title">
                            {product.name}
                          </strong>
                          <span className="sf-mega-menu__product-price">
                            {formatVnd(product.min_price)}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="sf-mega-menu__fallback">
                  <p>
                    Khám phá bộ sưu tập {activeNavItem.label.toLowerCase()} với
                    thông số minh bạch.
                  </p>
                  <div className="sf-mega-menu__fallback-actions">
                    <Link
                      className="sf-mega-menu__cta"
                      to={`/categories/${encodeURIComponent(activeBranch)}`}
                      onClick={closeAllMenus}
                    >
                      Xem {activeNavItem.label} →
                    </Link>
                    <Link
                      className="sf-mega-menu__cta sf-mega-menu__cta--ghost"
                      to="/products"
                      onClick={closeAllMenus}
                    >
                      Tất cả sản phẩm
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {mobileOpen ? (
        <>
          <button
            type="button"
            className="sf-mobile-drawer__backdrop"
            aria-label="Đóng menu điều hướng"
            tabIndex={-1}
            onClick={() => setMobileOpen(false)}
          />
          <div
            id="sf-mobile-drawer"
            data-testid="sf-mobile-drawer"
            className="sf-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Điều hướng cửa hàng"
          >
            <div className="sf-mobile-drawer__head">
              <span>Danh mục cửa hàng</span>
              <button
                type="button"
                className="sf-header__icon-button"
                aria-label="Đóng điều hướng"
                onClick={() => {
                  setMobileOpen(false);
                  mobileTriggerRef.current?.focus();
                }}
              >
                <Icon name="close" />
              </button>
            </div>
            <nav className="sf-mobile-drawer__nav" aria-label="Điều hướng di động">
              {HEADER_NAV_ITEMS.map((item) => {
                if (!item.hasMegaMenu) {
                  return (
                    <a
                      key={item.key}
                      href={item.href}
                      className="sf-mobile-drawer__link"
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </a>
                  );
                }
                const branchKey = item.key as MegaMenuBranchSlug;
                const expanded = mobileExpandedBranch === branchKey;
                const { descendants } = collectBranchNodes(
                  resolvedCategories,
                  branchKey,
                );
                return (
                  <div key={item.key} className="sf-mobile-drawer__group">
                    <div className="sf-mobile-drawer__row">
                      <Link
                        to={item.href}
                        className="sf-mobile-drawer__link"
                        onClick={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </Link>
                      <button
                        type="button"
                        className="sf-mobile-drawer__toggle"
                        aria-label={`Mở rộng ${item.label}`}
                        aria-expanded={expanded}
                        onClick={() =>
                          setMobileExpandedBranch((prev) =>
                            prev === branchKey ? null : branchKey,
                          )
                        }
                      >
                        <Icon name="chevron" />
                      </button>
                    </div>
                    {expanded ? (
                      <div className="sf-mobile-drawer__sub">
                        {descendants.slice(0, 6).map((child) => (
                          <Link
                            key={child.id}
                            to={`/categories/${encodeURIComponent(child.slug)}`}
                            onClick={() => setMobileOpen(false)}
                          >
                            {child.name}
                          </Link>
                        ))}
                        {resolvedFacets.lens_options?.slice(0, 3).map((opt) => (
                          <Link
                            key={opt.value}
                            to={`/products?lensOption=${encodeURIComponent(opt.value)}`}
                            onClick={() => setMobileOpen(false)}
                          >
                            {opt.value}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <div className="sf-mobile-drawer__extra">
                <Link to="/products" onClick={() => setMobileOpen(false)}>
                  Tất cả sản phẩm
                </Link>
                <Link to="/brands" onClick={() => setMobileOpen(false)}>
                  Thương hiệu
                </Link>
                <Link to="/categories" onClick={() => setMobileOpen(false)}>
                  Danh mục
                </Link>
              </div>
            </nav>
          </div>
        </>
      ) : null}

      {searchOpen ? (
        <div
          className="sf-search"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm sản phẩm"
        >
          <Form action="/products" method="get" className="sf-search__form">
            <label htmlFor="store-search">Tìm kiếm bộ sưu tập</label>
            <div>
              <input
                ref={searchRef}
                id="store-search"
                name="q"
                type="search"
                placeholder="Gọng tròn, Titanium, kính mát UV400…"
              />
              <button type="submit" onClick={() => setSearchOpen(false)}>
                Tìm kiếm →
              </button>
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
