import { neon } from "@neondatabase/serverless";

type Sql = ReturnType<typeof neon>;
let client: Sql | null = null;

function getClient(): Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL غير مضبوط — أنشئ ملف .env من .env.example وأضف رابط قاعدة Neon",
      );
    }
    client = neon(url);
  }
  return client;
}

export const sql: Sql = new Proxy(function () {} as unknown as Sql, {
  apply(_target, _thisArg, args) {
    return (getClient() as (...a: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    return (getClient() as unknown as Record<PropertyKey, unknown>)[prop];
  },
});
