import { Hono } from "hono";
import { storeRoutes } from "./routes.store.js";
import { adminRoutes } from "./routes.admin.js";

/**
 * تطبيق الـ API المشترك بين خادم Node المحلي وموارد React Router على Vercel.
 */
const apiApp = new Hono();

apiApp.get("/api/health", (c) =>
  c.json({ ok: true, name: "أذكى متجر", time: new Date().toISOString() }),
);
apiApp.route("/api", storeRoutes);
apiApp.route("/api/admin", adminRoutes);
apiApp.all("/api/*", (c) => c.json({ error: "المسار غير موجود" }, 404));

export default apiApp;
