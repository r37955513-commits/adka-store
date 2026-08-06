import { loadEnv } from "./env.js";
loadEnv();

import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { storeRoutes } from "./routes.store.js";
import { adminRoutes } from "./routes.admin.js";

const app = new Hono();
const isProd = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 3000;

app.get("/api/health", (c) =>
  c.json({ ok: true, name: "أذكى متجر", time: new Date().toISOString() }),
);
app.route("/api", storeRoutes);
app.route("/api/admin", adminRoutes);
app.all("/api/*", (c) => c.json({ error: "المسار غير موجود" }, 404));

if (isProd) {
  const { createRequestHandler } = await import("react-router");
  const serverBuildPath = "../build/server/index.js";
  const build = await import(serverBuildPath);
  const handler = createRequestHandler(build as any, process.env.NODE_ENV);

  app.use("/assets/*", serveStatic({ root: "./build/client" }));
  app.use("/favicon.ico", serveStatic({ path: "./build/client/favicon.ico" }));
  app.use("*", (c) => handler(c.req.raw));
}

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log("\n⚡ أذكى متجر — خادم API يعمل الآن");
  console.log(`   http://localhost:${info.port}`);
  if (!isProd) console.log("   الواجهة في وضع التطوير: http://localhost:5173");
  if (!process.env.DATABASE_URL) {
    console.log("\n   ⚠️  DATABASE_URL غير مضبوط — أنشئ ملف .env من .env.example");
  }
  console.log("");
});
