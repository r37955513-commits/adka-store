import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  route("api/*", "routes/api.ts"),
  route("", "routes/_store.tsx", [
    index("routes/_store._index.tsx"),
    route("wallet", "routes/_store.wallet.tsx"),
    route("orders", "routes/_store.orders.tsx"),
    route("checkout/:productId", "routes/_store.checkout.$productId.tsx"),
  ]),
  route("admin/login", "routes/admin.login.tsx"),
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    route("orders", "routes/admin.orders.tsx"),
    route("topups", "routes/admin.topups.tsx"),
    route("coupons", "routes/admin.coupons.tsx"),
    route("products", "routes/admin.products.tsx"),
  ]),
] satisfies RouteConfig;
