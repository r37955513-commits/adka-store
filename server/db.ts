import { neon } from "@neondatabase/serverless";

type NeonClient = ReturnType<typeof neon>;

interface SqlClient {
  (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<Record<string, any>[]>;
  transaction(
    factory: (tx: SqlClient) => unknown[],
  ): Promise<any[]>;
}

let client: NeonClient | null = null;

function getClient(): NeonClient {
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

/** عميل Neon كسول مع نوع موحّد لنتائج الصفوف والمعاملات. */
export const sql = new Proxy(function () {} as unknown as SqlClient, {
  apply(_target, _thisArg, args) {
    return (getClient() as (...values: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    return (getClient() as unknown as Record<PropertyKey, unknown>)[prop];
  },
}) as SqlClient;
