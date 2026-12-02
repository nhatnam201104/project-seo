import { useEffect, useMemo } from "react";
import { data } from "react-router";
import type { Route } from "./+types/landing";
import { LandingPage } from "~/components/landing/LandingPage";
import * as cartApi from "~/features/cart/api/cart.api";
import type { SavedItem } from "~/features/cart/api/cart.types";
import { useOptionalCart } from "~/features/cart/context/CartProvider";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";
import { getAuth } from "~/lib/auth.server";
import { loadStorefrontCatalogSnapshot } from "~/lib/storefront-nav.server";

const SAVED_TIMEOUT_MS = 2000;
const HOME_TITLE =
  "ProjectSale — Mắt kính chính hãng, thiết kế tối giản & giá minh bạch";
const HOME_DESCRIPTION =
  "Chọn gọng kính Acetate, Titanium, tròng chống ánh sáng xanh và kính mát UV400 chính hãng tại ProjectSale. Đo mắt miễn phí, giá minh bạch, giao toàn quốc.";

function createTimedSignal(requestSignal: AbortSignal): AbortSignal {
  if (typeof AbortSignal.timeout !== "function") {
    return requestSignal;
  }
  const timeoutSignal = AbortSignal.timeout(SAVED_TIMEOUT_MS);
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([requestSignal, timeoutSignal])
    : timeoutSignal;
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const origin = resolveRequestOrigin(request);
  const authPromise = getAuth(request, context);
  const snapshotPromise = loadStorefrontCatalogSnapshot(request, context);

  const [auth, snapshot] = await Promise.all([authPromise, snapshotPromise]);

  let savedItems: SavedItem[] | null = null;
  if (auth.isAuthenticated) {
    try {
      savedItems = await cartApi.getSavedItems(
        auth.client,
        createTimedSignal(request.signal),
      );
    } catch {
      savedItems = [];
    }
  }

  const headers = new Headers();
  const sessionCookie =
    typeof auth.commit === "function" ? await auth.commit() : null;
  if (sessionCookie) {
    headers.append("Set-Cookie", sessionCookie);
  }

  const payload = {
    origin,
    categories: snapshot.navCategories,
    facets: snapshot.navFacets,
    products: snapshot.navProducts,
    savedItems,
  };

  return headers.getSetCookie().length > 0
    ? data(payload, { headers })
    : payload;
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "";
  const canonical = `${origin}/`;

  return [
    { title: HOME_TITLE },
    { name: "description", content: HOME_DESCRIPTION },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: HOME_TITLE },
    { property: "og:description", content: HOME_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];
}

export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    as: "image",
    href: "/landing/hero-1600.webp",
    fetchPriority: "high",
    media: "(min-width: 768px)",
  },
  {
    rel: "preload",
    as: "image",
    href: "/landing/hero-800.webp",
    fetchPriority: "high",
    media: "(max-width: 767px)",
  },
];

export default function Landing({ loaderData }: Route.ComponentProps) {
  const cart = useOptionalCart();

  useEffect(() => {
    if (cart && loaderData.savedItems !== null) {
      cart.hydrateSavedItems(loaderData.savedItems);
    }
  }, [cart, loaderData.savedItems]);

  const savedProductIds = useMemo(
    () =>
      new Set((loaderData.savedItems ?? []).map((item) => item.product_id)),
    [loaderData.savedItems],
  );

  return (
    <LandingPage
      categories={loaderData.categories}
      products={loaderData.products}
      savedProductIds={savedProductIds}
    />
  );
}
