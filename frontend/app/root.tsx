import { useEffect } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
} from "react-router";

import type { Route } from "./+types/root";
import * as categoryApi from "~/features/admin-categories/api/category.api";
import type { CategoryTreeNode } from "~/features/admin-categories/api/category.types";
import { getAuth } from "~/lib/auth.server";
import { createPublicServerApi } from "~/lib/http.server";
import { useAuthStore } from "~/stores";
import "./app.css";

const NAV_CATEGORIES_TIMEOUT_MS = 2000;

function createNavSignal(requestSignal: AbortSignal): AbortSignal {
  if (typeof AbortSignal.timeout !== "function") {
    return requestSignal;
  }
  const timeoutSignal = AbortSignal.timeout(NAV_CATEGORIES_TIMEOUT_MS);
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([requestSignal, timeoutSignal])
    : timeoutSignal;
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = await getAuth(request, context);
  const { pathname } = new URL(request.url);
  let navCategories: CategoryTreeNode[] = [];

  if (!pathname.startsWith("/admin")) {
    try {
      const api = createPublicServerApi(request, context);
      navCategories = await categoryApi.getCategoryTree(
        api,
        createNavSignal(request.signal),
      );
    } catch {
      navCategories = [];
    }
  }

  return { user: auth.user, navCategories };
}

export const links: Route.LinksFunction = () => [
  // Khai báo favicon để trình duyệt dùng file này thay vì tự dò /favicon.ico
  // (request /favicon.ico không khớp route nào → SSR handler ném lỗi "No route matches").
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const setUser = useAuthStore((s) => s.setUser);

  // Đồng bộ user từ server (nguồn xác thực) vào store hiển thị phía client.
  useEffect(() => {
    setUser(loaderData.user);
  }, [loaderData.user, setUser]);

  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Đã xảy ra lỗi";
  let detail = "Vui lòng thử lại sau.";

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Không tìm thấy trang" : "Lỗi";
    detail = error.statusText || detail;
  } else if (import.meta.env.DEV && error instanceof Error) {
    detail = error.message;
  }

  return (
    <main style={{ padding: "2rem", maxWidth: 640, margin: "0 auto" }}>
      <h1>{message}</h1>
      <p>{detail}</p>
    </main>
  );
}
