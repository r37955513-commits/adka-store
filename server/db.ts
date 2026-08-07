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
    const url =
      process.env.DATABASE_URL ||
      process.env.STORAGE_URL ||
      process.env.POSTGRES_URL ||
      process.env.NEON_DATABASE_URL ||
      process.env.DATABASE_URL_UNPOOLED ||
      process.env.STORAGE_URL_UNPOOLED;

    if (!url) {
      throw new Error(
        "رابط قاعدة البيانات غير موجود. اربط Neon بالمشروع في Vercel ثم أعد النشر.",
      );
    }
    client = neon(url);
  }
  return client;
}

export const sql = new Proxy(function () {} as unknown as SqlClient, {
  apply(_target, _thisArg, args) {
    return (getClient() as (...values: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    return (getClient() as unknown as Record<PropertyKey, unknown>)[prop];
  },
}) as SqlClient;
