import type { RouteConfig } from "@react-router/dev/routes";
import { index, layout, route } from "@react-router/dev/routes";

export default [
  layout("layouts/client-layout.tsx", [
    index("routes/landing.tsx"),

    route("login", "routes/login.tsx"),
    route("register", "routes/register.tsx"),
    route("verify", "routes/verify.tsx"),

    route("account", "routes/account.tsx"),
    route("account/profile", "routes/account.profile.tsx"),
    route("account/addresses", "routes/account.addresses.tsx"),
    route("account/addresses/new", "routes/account.addresses.new.tsx"),
    route("account/addresses/:id", "routes/account.addresses.$id.tsx"),

    route("policies/:slug", "routes/policies.$slug.tsx"),
    route("brands", "routes/brands.tsx"),
    route("brands/:slug", "routes/brands.$slug.tsx"),
    route("categories", "routes/categories.tsx"),
    route("categories/:slug", "routes/categories.$slug.tsx"),
    route("products", "routes/products.tsx"),
    route("products/:slug", "routes/products.$slug.tsx"),
    route("cart", "routes/cart.tsx"),
  ]),

  route("api/cart", "routes/api.cart.tsx"),
  route("logout", "routes/logout.tsx"),
  route("auth/google", "routes/auth.google.tsx"),
  route("auth/google/callback", "routes/auth.google.callback.tsx"),

  layout("layouts/admin-layout.tsx", [
    route("admin", "routes/admin.tsx"),
    route("admin/products", "routes/admin.products.tsx"),
    route("admin/orders", "routes/admin.orders.tsx"),
    route("admin/categories", "routes/admin.categories.tsx"),
    route("admin/brands", "routes/admin.brands.tsx"),
    route("admin/catalog", "routes/admin.catalog.tsx"),
    route("admin/promotions", "routes/admin.promotions.tsx"),
    route("admin/blog", "routes/admin.blog.tsx"),
    route("admin/reviews", "routes/admin.reviews.tsx"),
    route("admin/users", "routes/admin.users.tsx"),
  ]),
] satisfies RouteConfig;
