import { loadEnv } from "./env.js";
loadEnv();

import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createRequestHandler } from "react-router";
import apiApp from "./app.js";

const app = apiApp;
const isProd = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 3000;

if (isProd) {
  const serverBuildPath = "../build/server/index.js";
  const build = await import(serverBuildPath);
  const handler = createRequestHandler(build as any, process.env.NODE_ENV);

  app.use("/assets/*", serveStatic({ root: "./build/client" }));
  app.use("/favicon.ico", serveStatic({ path: "./build/client/favicon.ico" }));
  app.use("*", (c) => handler(c.req.raw));
}

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log("\n⚡ أذكى متجر — الخادم يعمل الآن");
  console.log(`   http://localhost:${info.port}`);
  if (!isProd) console.log("   الواجهة في وضع التطوير: http://localhost:5173");
  if (!process.env.DATABASE_URL) {
    console.log("\n   ⚠️  DATABASE_URL غير مضبوط — أنشئ ملف .env من .env.example");
  }
  console.log("");
});
