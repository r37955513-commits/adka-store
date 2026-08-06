import { Hono } from "hono";
import { ensureDatabase } from "./init-db.js";
import { storeRoutes } from "./routes.store.js";
import { adminRoutes } from "./routes.admin.js";

const apiApp = new Hono();

apiApp.use("/api/*", async (c, next) => {
  try {
    await ensureDatabase();
    await next();
  } catch (error) {
    console.error("[database] initialization failed", error);
    return c.json(
      {
        error:
          "تعذر تجهيز قاعدة البيانات. تأكد من ربط Neon بالمشروع ثم أعد نشر الموقع.",
        code: "DATABASE_SETUP_ERROR",
      },
      500,
    );
  }
});

apiApp.get("/api/health", (c) =>
  c.json({
    ok: true,
    name: "أذكى متجر",
    database: "connected",
    time: new Date().toISOString(),
  }),
);

apiApp.route("/api", storeRoutes);
apiApp.route("/api/admin", adminRoutes);
apiApp.all("/api/*", (c) => c.json({ error: "المسار غير موجود" }, 404));

apiApp.onError((error, c) => {
  console.error("[api] unhandled error", error);
  return c.json({ error: "حدث خطأ في الخادم. حاول مرة أخرى." }, 500);
});

export default apiApp;
