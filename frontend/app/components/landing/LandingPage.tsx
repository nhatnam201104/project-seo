import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import type { ProductListItem } from "~/features/admin-products/api/product.types";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import "~/features/storefront-products/styles/storefront-products.css";
import { buildCuratedShowcaseGroups } from "./curated-showcase";
import "./landing.css";

export type LandingPageProps = {
  categories?: ReadonlyArray<CategoryTreeNode>;
  products?: ReadonlyArray<ProductListItem>;
  savedProductIds?: ReadonlySet<string>;
};

type FeaturedTabId =
  | "all"
  | "gong-kinh"
  | "trong-kinh"
  | "kinh-mat"
  | "phu-kien-mat-kinh";

const FEATURED_TABS: ReadonlyArray<{
  readonly id: FeaturedTabId;
  readonly label: string;
}> = [
  { id: "all", label: "Tất cả" },
  { id: "gong-kinh", label: "Gọng kính" },
  { id: "trong-kinh", label: "Tròng kính" },
  { id: "kinh-mat", label: "Kính mát" },
  { id: "phu-kien-mat-kinh", label: "Phụ kiện" },
];

const SERVICE_CARDS = [
  {
    id: "tu-van",
    testId: "home-service-card-tu-van",
    href: "/policies/tu-van-chon-kinh",
    title: "Tư vấn chọn kính",
    caption: "Định hình phom gọng cân đối tỷ lệ khuôn mặt và phong cách riêng.",
    image: "/landing/window-forest-800.webp",
    alt: "Chuyên viên tư vấn dáng gọng kính phù hợp gương mặt",
  },
  {
    id: "do-mat",
    testId: "home-service-card-do-mat",
    href: "/policies/do-mat-mien-phi",
    title: "Đo mắt miễn phí",
    caption: "Kiểm tra khúc xạ chuẩn xác cùng kỹ thuật viên quang học.",
    image: "/landing/final-800.webp",
    alt: "Khách hàng đeo kính thử nghiệm thị lực tự nhiên và rõ nét",
  },
  {
    id: "xuat-xu",
    testId: "home-service-card-xuat-xu",
    href: "/policies/minh-bach-xuat-xu",
    title: "Minh bạch xuất xứ",
    caption: "Công khai nguồn gốc, chất liệu gọng và bảng giá tách biệt.",
    image: "/landing/panel-boot-800.webp",
    alt: "Chi tiết gọng kính chính hãng với thông số vật liệu minh bạch",
  },
  {
    id: "tan-tam",
    testId: "home-service-card-tan-tam",
    href: "/policies/dich-vu-tan-tam",
    title: "Dịch vụ tận tâm",
    caption: "Căn chỉnh bản lề, thay ve mũi và vệ sinh siêu âm trọn đời.",
    image: "/landing/panel-lake-800.webp",
    alt: "Chăm sóc kính mắt toàn diện giúp đeo êm nhẹ mỗi ngày",
  },
] as const;

const CATEGORY_CARDS = [
  {
    slug: "gong-kinh",
    testId: "home-category-card-gong-kinh",
    fallbackTitle: "Gọng kính",
    subtitle: "Acetate, Titanium & gọng siêu nhẹ",
    image: "/landing/panel-shell-800.webp",
    alt: "Bộ sưu tập gọng kính thanh lịch ProjectSale",
  },
  {
    slug: "trong-kinh",
    testId: "home-category-card-trong-kinh",
    fallbackTitle: "Tròng kính",
    subtitle: "Lọc ánh sáng xanh, đổi màu & siêu mỏng",
    image: "/landing/statement-800.webp",
    alt: "Tròng kính quang học bảo vệ thị lực toàn diện",
  },
  {
    slug: "kinh-mat",
    testId: "home-category-card-kinh-mat",
    fallbackTitle: "Kính mát",
    subtitle: "Chống tia UV400 & tròng Polarized",
    image: "/landing/panel-lake-800.webp",
    alt: "Kính mát chống chói và bảo vệ mắt ngoài trời",
  },
  {
    slug: "phu-kien-mat-kinh",
    testId: "home-category-card-phu-kien-mat-kinh",
    fallbackTitle: "Phụ kiện",
    subtitle: "Hộp da, khăn nano & dung dịch làm sạch",
    image: "/landing/panel-ridge-800.webp",
    alt: "Phụ kiện chăm sóc và bảo quản kính mắt",
  },
] as const;

function collectCategoryBranchSlugs(
  categories: ReadonlyArray<CategoryTreeNode>,
  rootSlug: string,
): Set<string> {
  const slugs = new Set<string>([rootSlug]);
  const visit = (nodes: ReadonlyArray<CategoryTreeNode>, insideBranch: boolean) => {
    for (const node of nodes) {
      const matched = insideBranch || node.slug === rootSlug;
      if (matched && node.status === "ACTIVE") {
        slugs.add(node.slug);
      }
      if (node.children.length > 0) {
        visit(node.children, matched);
      }
    }
  };
  visit(categories, false);
  return slugs;
}

export function LandingPage({
  categories = [],
  products = [],
  savedProductIds,
}: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<FeaturedTabId>("all");
  const [tabSwitching, setTabSwitching] = useState(false);
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const [isDraggingTrack, setIsDraggingTrack] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(25);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
    lastX: number;
    lastTime: number;
    velocity: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });
  const suppressClickRef = useRef(false);

  const activeProducts = useMemo(
    () => products.filter((item) => item.status === "ACTIVE"),
    [products],
  );

  const featuredProducts = useMemo(() => {
    if (activeTab === "all") {
      return activeProducts.slice(0, 8);
    }
    const branchSlugs = collectCategoryBranchSlugs(categories, activeTab);
    return activeProducts
      .filter(
        (item) =>
          branchSlugs.has(item.category.slug) ||
          item.category.slug === activeTab ||
          item.category.slug.startsWith(`${activeTab}-`),
      )
      .slice(0, 8);
  }, [activeProducts, activeTab, categories]);

  const curatedGroups = useMemo(
    () => buildCuratedShowcaseGroups(activeProducts),
    [activeProducts],
  );

  const activeGroup = curatedGroups[activeGroupIndex] ?? curatedGroups[0]!;

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      if (cat.status === "ACTIVE") {
        map.set(cat.slug, cat.name);
      }
    }
    return map;
  }, [categories]);

  const handleSelectTab = (tabId: FeaturedTabId) => {
    if (tabId === activeTab) return;
    setActiveTab(tabId);
    setTabSwitching(true);
  };

  const selectCuratedGroup = (nextIndex: number) => {
    const total = curatedGroups.length;
    const normalized = ((nextIndex % total) + total) % total;
    setActiveGroupIndex(normalized);
    setScrollProgress(25);
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) {
      setScrollProgress(100);
      return;
    }
    const ratio = Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
    setScrollProgress(Math.round(20 + ratio * 80));
  };

  const handleTrackKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || typeof track.scrollBy !== "function") return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      track.scrollBy({ left: 320, behavior: "smooth" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      track.scrollBy({ left: -320, behavior: "smooth" });
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    suppressClickRef.current = false;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    setIsDraggingTrack(true);
    if (typeof track.setPointerCapture === "function") {
      try {
        track.setPointerCapture(event.pointerId);
      } catch (error) {
        void error;
      }
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const track = trackRef.current;
    if (!state.active || !track) return;
    if (state.pointerId !== null && event.pointerId !== state.pointerId) return;

    const deltaX = event.clientX - state.startX;
    if (Math.abs(deltaX) > 6) {
      state.moved = true;
    }
    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocity = (event.clientX - state.lastX) / dt;
    state.lastX = event.clientX;
    state.lastTime = now;

    if (state.moved) {
      track.scrollLeft = state.startScrollLeft - deltaX;
    }
  };

  const releaseTrackPointerCapture = (
    track: HTMLDivElement | null,
    pointerId: number,
  ) => {
    if (track && typeof track.releasePointerCapture === "function") {
      try {
        if (track.hasPointerCapture?.(pointerId)) {
          track.releasePointerCapture(pointerId);
        }
      } catch (error) {
        void error;
      }
    }
  };

  const resetPointerDragState = (
    event: React.PointerEvent<HTMLDivElement>,
    suppressClick: boolean,
  ) => {
    const state = dragStateRef.current;
    const track = trackRef.current;
    if (!state.active) return null;

    suppressClickRef.current = suppressClick;
    const result = {
      track,
      didMove: state.moved,
      releaseVelocity: state.velocity,
    };
    state.active = false;
    state.pointerId = null;
    state.moved = false;
    state.velocity = 0;
    setIsDraggingTrack(false);
    releaseTrackPointerCapture(track, event.pointerId);
    return result;
  };

  const endPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const result = resetPointerDragState(event, state.moved);
    if (!result) return;

    if (
      result.didMove &&
      result.track &&
      Math.abs(result.releaseVelocity) > 0.12 &&
      typeof window !== "undefined" &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
      typeof result.track.scrollBy === "function"
    ) {
      result.track.scrollBy({
        left: -Math.round(result.releaseVelocity * 160),
        behavior: "smooth",
      });
    }
  };

  const cancelPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    resetPointerDragState(event, false);
  };

  const handleTrackClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  return (
    <div className="lp lp-home">
      <section className="lp-hero" data-testid="home-hero-section">
        <div className="lp-container">
          <article className="lp-hero__main" data-testid="home-hero-main">
            <img
              className="lp-hero__img"
              src="/landing/hero-1600.webp"
              srcSet="/landing/hero-800.webp 800w, /landing/hero-1600.webp 1600w"
              sizes="(max-width: 767px) 100vw, 1760px"
              alt="Chân dung người mẫu đeo gọng kính tối giản ProjectSale"
              width={1600}
              height={1000}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <div className="lp-hero__overlay">
              <p className="lp-eyebrow lp-eyebrow--light">
                Warm Minimalist Optical · Bộ sưu tập mới
              </p>
              <h1>Thiết kế mắt kính tối giản, vừa vặn mọi ánh nhìn</h1>
              <p className="lp-hero__lead">
                Gọng Acetate và Beta-Titanium chế tác tinh xảo, tách bạch giá gọng
                và tròng kính để bạn chọn đúng nhu cầu thị lực mỗi ngày.
              </p>
              <div className="lp-hero__actions">
                <Link className="lp-btn lp-btn--primary" to="/products">
                  Khám phá bộ sưu tập →
                </Link>
                <a className="lp-btn lp-btn--ghost" href="/#curated-showcase">
                  Chọn theo nhu cầu
                </a>
              </div>
            </div>
          </article>

          <div className="lp-hero__subs">
            <Link
              className="lp-hero__sub"
              to="/categories/gong-kinh"
              data-testid="home-hero-sub-1"
            >
              <img
                src="/landing/panel-shell-800.webp"
                alt="Gọng kính thanh mảnh thiết kế tối giản"
                width={800}
                height={533}
                loading="lazy"
                decoding="async"
              />
              <div className="lp-hero__sub-caption">
                <span>Gọng kính</span>
                <strong>Phom nhẹ cân đối từng dáng mặt →</strong>
              </div>
            </Link>

            <Link
              className="lp-hero__sub"
              to="/categories/trong-kinh"
              data-testid="home-hero-sub-2"
            >
              <img
                src="/landing/statement-800.webp"
                alt="Tròng kính bảo vệ thị lực và kính mát UV400"
                width={800}
                height={533}
                loading="lazy"
                decoding="async"
              />
              <div className="lp-hero__sub-caption">
                <span>Tròng kính</span>
                <strong>Lọc ánh sáng xanh &amp; UV400 chuẩn quang học →</strong>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section
        className="lp-section lp-services"
        data-testid="home-services-section"
        aria-labelledby="home-services-heading"
      >
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-eyebrow">Chăm sóc thị lực toàn diện</p>
            <h2 id="home-services-heading">
              Không chỉ là một chiếc kính, mà là sự thoải mái trong từng ánh nhìn.
            </h2>
          </header>

          <div className="lp-services__grid">
            {SERVICE_CARDS.map((card) => (
              <Link
                key={card.id}
                to={card.href}
                className="lp-service-card"
                data-testid={card.testId}
              >
                <div className="lp-service-card__media">
                  <img
                    src={card.image}
                    alt={card.alt}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="lp-service-card__body">
                  <h3>{card.title}</h3>
                  <p>{card.caption}</p>
                  <span className="lp-card-arrow">Tìm hiểu thêm →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        className="lp-section lp-categories"
        data-testid="home-categories-section"
        aria-labelledby="home-categories-heading"
      >
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-eyebrow">Danh mục cốt lõi</p>
            <h2 id="home-categories-heading">Khám phá sản phẩm</h2>
          </header>

          <div className="lp-categories__grid">
            {CATEGORY_CARDS.map((cat) => {
              const title = categoryNameMap.get(cat.slug) ?? cat.fallbackTitle;
              return (
                <Link
                  key={cat.slug}
                  to={`/categories/${cat.slug}`}
                  className="lp-category-card"
                  data-testid={cat.testId}
                >
                  <div className="lp-category-card__media">
                    <img
                      src={cat.image}
                      alt={cat.alt}
                      width={800}
                      height={600}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="lp-category-card__body">
                    <h3>{title}</h3>
                    <p>{cat.subtitle}</p>
                    <span className="lp-card-arrow">Xem danh mục →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="lp-section lp-featured"
        data-testid="home-featured-section"
        aria-labelledby="home-featured-heading"
      >
        <div className="lp-container">
          <div className="lp-featured__head">
            <header className="lp-section-head">
              <p className="lp-eyebrow">Tuyển chọn nổi bật</p>
              <h2 id="home-featured-heading">Thiết kế được yêu thích</h2>
            </header>

            <div
              className="lp-featured__tabs"
              role="tablist"
              aria-label="Lọc nhanh tuyển chọn nổi bật"
              data-testid="home-featured-tabs"
            >
              {FEATURED_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={
                    activeTab === tab.id
                      ? "lp-pill lp-pill--active"
                      : "lp-pill"
                  }
                  onClick={() => handleSelectTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lp-featured__stage">
            <div
              className={
                tabSwitching
                  ? "lp-featured__skeleton is-active"
                  : "lp-featured__skeleton"
              }
              data-testid="home-featured-skeleton"
              aria-hidden="true"
              onAnimationEnd={() => setTabSwitching(false)}
            />

            {featuredProducts.length > 0 ? (
              <div
                className="lp-featured__grid"
                data-testid="home-featured-grid"
              >
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    headingLevel="h3"
                    initialSaved={savedProductIds?.has(product.id) ?? false}
                  />
                ))}
              </div>
            ) : (
              <div className="lp-featured__empty" data-testid="home-featured-grid">
                <p>Chưa có sản phẩm phù hợp trong nhóm này.</p>
                <Link className="lp-btn lp-btn--primary" to="/products">
                  Xem toàn bộ sản phẩm
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        id="curated-showcase"
        className="lp-section lp-curated"
        data-testid="home-curated-showcase"
        aria-labelledby="home-curated-heading"
      >
        <div className="lp-container">
          <div className="lp-curated__layout">
            <div className="lp-curated__poster">
              <img
                src={activeGroup.posterUrl}
                alt={activeGroup.posterAlt}
                width={800}
                height={1000}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <div className="lp-curated__poster-overlay">
                <p className="lp-eyebrow lp-eyebrow--light">
                  Chọn kính theo nhu cầu sử dụng
                </p>
                <h2 id="home-curated-heading">{activeGroup.title}</h2>
                <p className="lp-curated__desc">{activeGroup.description}</p>
                <Link
                  className="lp-btn lp-btn--primary"
                  to={activeGroup.ctaHref}
                  draggable={false}
                >
                  {activeGroup.ctaLabel} →
                </Link>
              </div>
            </div>

            <div className="lp-curated__panel">
              <div className="lp-curated__header">
                <div className="lp-curated__intro">
                  <p className="lp-eyebrow">Tuyển chọn 2 cấp</p>
                  <h3 className="lp-curated__subtitle">{activeGroup.title}</h3>
                  <p className="lp-curated__subdesc">
                    {activeGroup.description}
                  </p>
                </div>

                <div className="lp-curated__pager-wrap">
                  <button
                    type="button"
                    className="lp-curated__pager-btn"
                    data-testid="curated-prev-btn"
                    aria-label="Nhóm trước"
                    onClick={() => selectCuratedGroup(activeGroupIndex - 1)}
                  >
                    ‹
                  </button>
                  <span
                    className="lp-curated__pager"
                    data-testid="curated-pager"
                    aria-live="polite"
                  >
                    {`${activeGroupIndex + 1} / ${curatedGroups.length}`}
                  </span>
                  <button
                    type="button"
                    className="lp-curated__pager-btn"
                    data-testid="curated-next-btn"
                    aria-label="Nhóm tiếp theo"
                    onClick={() => selectCuratedGroup(activeGroupIndex + 1)}
                  >
                    ›
                  </button>
                </div>
              </div>

              <div
                className="lp-curated__pills"
                data-testid="curated-group-pills"
              >
                {curatedGroups.map((group, idx) => (
                  <button
                    key={group.id}
                    type="button"
                    className={
                      idx === activeGroupIndex
                        ? "lp-pill lp-pill--active"
                        : "lp-pill"
                    }
                    onClick={() => selectCuratedGroup(idx)}
                  >
                    {group.title}
                  </button>
                ))}
              </div>

              <div className="lp-curated__carousel-wrap">
                <button
                  type="button"
                  className="lp-curated__arrow lp-curated__arrow--left"
                  aria-label="Cuộn trái danh sách sản phẩm"
                  onClick={() =>
                    trackRef.current?.scrollBy?.({
                      left: -320,
                      behavior: "smooth",
                    })
                  }
                >
                  ‹
                </button>

                <div
                  ref={trackRef}
                  className={`lp-curated__track${isDraggingTrack ? " is-dragging" : ""}`}
                  data-testid="curated-carousel-track"
                  role="toolbar"
                  aria-roledescription="carousel"
                  aria-label={activeGroup.title}
                  tabIndex={0}
                  onScroll={handleTrackScroll}
                  onKeyDown={handleTrackKeyDown}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endPointerDrag}
                  onPointerCancel={cancelPointerDrag}
                  onClickCapture={handleTrackClickCapture}
                  onDragStart={(event) => event.preventDefault()}
                >
                  {activeGroup.products.map((product) => (
                    <div key={product.id} className="lp-curated__slide">
                      <ProductCard
                        product={product}
                        headingLevel="h3"
                        initialSaved={savedProductIds?.has(product.id) ?? false}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="lp-curated__arrow lp-curated__arrow--right"
                  aria-label="Cuộn phải danh sách sản phẩm"
                  onClick={() =>
                    trackRef.current?.scrollBy?.({
                      left: 320,
                      behavior: "smooth",
                    })
                  }
                >
                  ›
                </button>
              </div>

              <div
                className="lp-curated__progress"
                data-testid="curated-progress-bar"
                aria-hidden="true"
              >
                <span
                  className="lp-curated__progress-fill"
                  style={{ width: `${scrollProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
