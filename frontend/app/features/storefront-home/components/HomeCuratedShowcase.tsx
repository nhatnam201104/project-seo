import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ProductCard } from "~/features/storefront-products/components/ProductCard";
import { buildCuratedGroups } from "../lib/curated-groups";
import type { CuratedGroup } from "../lib/homepage.types";

export type HomeCuratedShowcaseProps = {
  readonly groups: readonly CuratedGroup[];
  readonly savedProductIds?: ReadonlySet<string>;
};

const DRAG_THRESHOLD_PX = 6;
const CAROUSEL_SCROLL_STEP = 310;

export function HomeCuratedShowcase({
  groups,
  savedProductIds,
}: HomeCuratedShowcaseProps) {
  const safeGroups = groups.length > 0 ? groups : buildCuratedGroups([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(18);

  const sectionRef = useRef<HTMLElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);
  const momentumRafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    lastX: number;
    velocity: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    velocity: 0,
    moved: false,
  });

  const normalizedIndex = activeIndex % safeGroups.length;
  const activeGroup = safeGroups[normalizedIndex]!;

  useEffect(() => {
    return () => {
      if (momentumRafRef.current !== null) {
        cancelAnimationFrame(momentumRafRef.current);
      }
    };
  }, []);

  const syncScrollProgress = () => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 0) {
      setScrollProgress(100);
      return;
    }
    const pct = Math.min(100, Math.max(15, (el.scrollLeft / maxScroll) * 100));
    setScrollProgress(Math.round(pct));
  };

  const selectGroup = useCallback(
    (nextIdx: number) => {
      const count = safeGroups.length;
      const resolved = ((nextIdx % count) + count) % count;
      setActiveIndex(resolved);
      setScrollProgress(18);
      if (carouselRef.current) {
        carouselRef.current.scrollLeft = 0;
      }
    },
    [safeGroups.length],
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        selectGroup(normalizedIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectGroup(normalizedIndex - 1);
      }
    };
    section.addEventListener("keydown", onKeyDown);
    return () => {
      section.removeEventListener("keydown", onKeyDown);
    };
  }, [normalizedIndex, selectGroup]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (!Number.isFinite(event.clientX)) return;
    const el = carouselRef.current;
    if (!el) return;

    if (momentumRafRef.current !== null) {
      cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = null;
    }

    suppressClickRef.current = false;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      lastX: event.clientX,
      velocity: 0,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || !Number.isFinite(event.clientX)) return;
    const el = carouselRef.current;
    if (!el) return;

    const deltaX = event.clientX - state.startX;
    if (!state.moved && Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      state.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
    }

    if (state.moved) {
      state.velocity = event.clientX - state.lastX;
      state.lastX = event.clientX;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const nextScroll = Math.max(
        0,
        Math.min(maxScroll > 0 ? maxScroll : Infinity, state.startScrollLeft - deltaX),
      );
      el.scrollLeft = nextScroll;
      syncScrollProgress();
    }
  };

  const finishDrag = () => {
    const state = dragStateRef.current;
    if (!state.active) return;
    const moved = state.moved;
    const velocity = state.velocity;
    state.active = false;
    state.pointerId = null;
    setIsDragging(false);

    if (moved) {
      suppressClickRef.current = true;
      const el = carouselRef.current;
      if (
        el &&
        Math.abs(velocity) > 1.5 &&
        typeof requestAnimationFrame === "function"
      ) {
        let currentVelocity = velocity * 0.65;
        const step = () => {
          if (Math.abs(currentVelocity) < 0.4) {
            momentumRafRef.current = null;
            return;
          }
          const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
          const next = Math.max(
            0,
            Math.min(maxScroll, el.scrollLeft - currentVelocity),
          );
          if (next > 0 || el.scrollLeft > 0) {
            el.scrollLeft = next;
          }
          currentVelocity *= 0.9;
          momentumRafRef.current = requestAnimationFrame(step);
        };
        momentumRafRef.current = requestAnimationFrame(step);
      }
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const scrollTrackBy = (delta: number) => {
    const el = carouselRef.current;
    if (!el) return;
    if (typeof el.scrollBy === "function") {
      el.scrollBy({ left: delta, behavior: "smooth" });
    } else {
      el.scrollLeft = Math.max(0, el.scrollLeft + delta);
    }
    syncScrollProgress();
  };

  return (
    <section
      ref={sectionRef}
      id="curated-showcase"
      className="home-section home-curated"
      data-testid="home-curated-showcase"
      aria-labelledby="home-curated-heading"
    >
      <div className="home-container">
        <div className="home-curated__shell">
          <div className="home-curated__poster home-media-shimmer">
            <img
              src={activeGroup.posterUrl}
              alt={activeGroup.posterAlt}
              width={600}
              height={800}
              loading="lazy"
              decoding="async"
              draggable={false}
              onDragStart={(event) => event.preventDefault()}
            />
          </div>

          <div className="home-curated__main">
            <header className="home-curated__header">
              <div className="home-curated__intro">
                <p className="home-eyebrow">{activeGroup.eyebrow}</p>
                <h2 id="home-curated-heading" className="home-curated__title">
                  {activeGroup.title}
                </h2>
                <p className="home-curated__desc">{activeGroup.description}</p>
              </div>

              <div className="home-curated__pager-group">
                <button
                  type="button"
                  className="home-curated__pager-btn"
                  data-testid="curated-prev"
                  aria-label="Nhóm tuyển chọn trước"
                  onClick={() => selectGroup(normalizedIndex - 1)}
                >
                  ‹
                </button>
                <span
                  className="home-curated__pager-text"
                  data-testid="curated-pager"
                  aria-live="polite"
                >
                  {`${normalizedIndex + 1} / ${safeGroups.length}`}
                </span>
                <button
                  type="button"
                  className="home-curated__pager-btn"
                  data-testid="curated-next"
                  aria-label="Nhóm tuyển chọn tiếp theo"
                  onClick={() => selectGroup(normalizedIndex + 1)}
                >
                  ›
                </button>
              </div>
            </header>

            <div className="home-curated__carousel-wrap">
              <button
                type="button"
                className="home-curated__track-arrow home-curated__track-arrow--prev"
                aria-label="Cuộn sang trái"
                onClick={() => scrollTrackBy(-CAROUSEL_SCROLL_STEP)}
              >
                ‹
              </button>

              <div
                ref={carouselRef}
                data-testid="curated-carousel"
                className={`home-curated__carousel${isDragging ? " is-dragging" : ""}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onClickCapture={handleClickCapture}
                onScroll={syncScrollProgress}
              >
                {activeGroup.products.length > 0 ? (
                  activeGroup.products.map((product) => (
                    <ProductCard
                      key={`${activeGroup.key}-${product.id}`}
                      product={product}
                      headingLevel="h3"
                      showSecondaryImage={false}
                      initialSaved={savedProductIds?.has(product.id) ?? false}
                    />
                  ))
                ) : (
                  <div className="home-featured__empty">
                    <p>Khám phá thêm sản phẩm thuộc nhóm nhu cầu này.</p>
                    <Link className="home-btn-soft" to={activeGroup.ctaHref}>
                      {activeGroup.ctaLabel} →
                    </Link>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="home-curated__track-arrow home-curated__track-arrow--next"
                aria-label="Cuộn sang phải"
                onClick={() => scrollTrackBy(CAROUSEL_SCROLL_STEP)}
              >
                ›
              </button>

              <div
                className="home-curated__progress"
                data-testid="curated-progress"
                aria-hidden="true"
              >
                <div
                  className="home-curated__progress-fill"
                  style={{ width: `${scrollProgress}%` }}
                />
              </div>
            </div>

            <div className="home-curated__foot">
              <div
                className="home-curated__pills"
                data-testid="curated-pills"
                role="tablist"
                aria-label="Chọn nhóm nhu cầu"
              >
                {safeGroups.map((group, idx) => {
                  const active = idx === normalizedIndex;
                  return (
                    <button
                      key={group.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`home-curated__pill${active ? " is-active" : ""}`}
                      onClick={() => selectGroup(idx)}
                    >
                      {group.title}
                    </button>
                  );
                })}
              </div>

              <Link className="home-btn-primary" to={activeGroup.ctaHref}>
                {activeGroup.ctaLabel} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
