import { neon } from "@neondatabase/serverless";

type SqlClient = ReturnType<typeof neon>;
let client: SqlClient | null = null;

function getClient(): SqlClient {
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

/**
 * عميل Neon كسول: لا يفتح الاتصال قبل أول استعلام.
 * تُترك نتيجة الاستعلام مرنة لأن Neon يملك عدة overloads حسب إعداد fullResults.
 */
export const sql: any = new Proxy(function () {} as unknown as SqlClient, {
  apply(_target, _thisArg, args) {
    return (getClient() as (...values: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    return (getClient() as unknown as Record<PropertyKey, unknown>)[prop];
  },
});
