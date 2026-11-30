import { redirect } from "react-router";
import type { Route } from "./+types/admin.catalog";
import { requireAdmin } from "~/lib/auth.server";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Quản lý thương hiệu — ProjectSale Admin" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = await requireAdmin(request, context);
  const setCookie = await auth.commit();
  return redirect("/admin/brands", {
    status: 302,
    headers: setCookie ? { "Set-Cookie": setCookie } : undefined,
  });
}

export default function AdminCatalogRoute() {
  return null;
}
