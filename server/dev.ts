import { spawn } from "node:child_process";

process.env.NODE_ENV = "development";
console.log("🚀 تشغيل أذكى متجر في وضع التطوير...\n");
const vite = spawn("npx", ["react-router", "dev"], {
  stdio: "inherit",
  shell: true,
});
vite.on("exit", (code) => process.exit(code ?? 0));
await import("./index.js");
