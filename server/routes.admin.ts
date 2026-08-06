import { Hono } from "hono";
import { sql } from "./db.js";
import {
  checkAdminPassword,
  createAdminToken,
  verifyAdminToken,
  extractToken,
} from "./auth.js";

export const adminRoutes = new Hono();

adminRoutes.post("/login", async (c) => {
  const body = await c.req.json().catch(() => null);
  const password = String(body?.password ?? "");
  if (!checkAdminPassword(password)) {
    return c.json({ error: "كلمة المرور غير صحيحة" }, 401);
  }
  return c.json({ token: createAdminToken() });
});

adminRoutes.use("/*", async (c, next) => {
  const token = extractToken(c.req.header("Authorization"));
  if (!token || !verifyAdminToken(token)) {
    return c.json({ error: "غير مصرّح — سجّل الدخول كأدمن" }, 401);
  }
  await next();
});

adminRoutes.get("/stats", async (c) => {
  const [sales, orders, topups, wallets, coupons] = await Promise.all([
    sql`
      SELECT
        COALESCE(SUM(total) FILTER (WHERE status = 'completed'), 0) AS total_sales,
        COUNT(*) AS orders_count,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_orders,
        COUNT(*) FILTER (WHERE status = 'completed') AS completed_orders
      FROM orders
    `,
    sql`SELECT COUNT(*) AS c FROM orders`,
    sql`SELECT COUNT(*) AS c FROM topups WHERE status = 'pending'`,
    sql`
      SELECT COUNT(*) AS c, COALESCE(SUM(balance), 0) AS total_balance
      FROM wallets
    `,
    sql`SELECT COUNT(*) AS c FROM coupons WHERE active = true`,
  ]);
  return c.json({
    stats: {
      totalSales: Number(sales[0].total_sales),
      ordersCount: Number(orders[0].c),
      pendingOrders: Number(sales[0].pending_orders),
      completedOrders: Number(sales[0].completed_orders),
      pendingTopups: Number(topups[0].c),
      walletsCount: Number(wallets[0].c),
      totalWalletBalance: Number(wallets[0].total_balance),
      activeCoupons: Number(coupons[0].c),
    },
  });
});

adminRoutes.get("/orders", async (c) => {
  const status = c.req.query("status");
  const valid = ["pending", "completed", "cancelled"];
  const rows =
    status && valid.includes(status)
      ? await sql`
          SELECT * FROM orders WHERE status = ${status}
          ORDER BY created_at DESC LIMIT 200
        `
      : await sql`
          SELECT * FROM orders
          ORDER BY created_at DESC LIMIT 200
        `;
  return c.json({ orders: rows });
});

adminRoutes.patch("/orders/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const status = String(body?.status ?? "");
  if (!["pending", "completed", "cancelled"].includes(status)) {
    return c.json({ error: "الحالة غير صالحة" }, 400);
  }
  const updated = await sql`
    UPDATE orders SET status = ${status}, updated_at = now()
    WHERE id = ${id} AND status = 'pending'
    RETURNING *
  `;
  if (updated.length === 0) {
    return c.json({ error: "الطلب غير موجود أو تمت معالجته مسبقاً" }, 404);
  }
  const order = updated[0];
  if (status === "cancelled" && order.payment_method === "wallet") {
    await sql`
      UPDATE wallets SET balance = balance + ${order.total}, updated_at = now()
      WHERE phone = ${order.phone}
    `;
  }
  return c.json({ order });
});

adminRoutes.get("/topups", async (c) => {
  const status = c.req.query("status");
  const valid = ["pending", "approved", "rejected"];
  const rows =
    status && valid.includes(status)
      ? await sql`
          SELECT id, phone, amount, receipt_image, status, admin_note, created_at
          FROM topups WHERE status = ${status}
          ORDER BY created_at DESC LIMIT 200
        `
      : await sql`
          SELECT id, phone, amount, receipt_image, status, admin_note, created_at
          FROM topups ORDER BY created_at DESC LIMIT 200
        `;
  return c.json({ topups: rows });
});

adminRoutes.patch("/topups/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const action = String(body?.action ?? "");
  const adminNote = String(body?.adminNote ?? "").slice(0, 500);
  if (action === "approve") {
    const [updated] = await sql.transaction((tx) => [
      tx`
        UPDATE topups SET status = 'approved', admin_note = ${adminNote}, updated_at = now()
        WHERE id = ${id} AND status = 'pending'
        RETURNING phone, amount
      `,
    ]);
    if (updated.length === 0) {
      return c.json({ error: "الطلب غير موجود أو تمت معالجته مسبقاً" }, 404);
    }
    const { phone, amount } = updated[0];
    await sql`
      UPDATE wallets SET balance = balance + ${amount}, updated_at = now()
      WHERE phone = ${phone}
    `;
    return c.json({ message: "تمت الموافقة وإضافة الرصيد للمحفظة ✅" });
  }
  if (action === "reject") {
    const updated = await sql`
      UPDATE topups SET status = 'rejected', admin_note = ${adminNote}, updated_at = now()
      WHERE id = ${id} AND status = 'pending'
      RETURNING id
    `;
    if (updated.length === 0) {
      return c.json({ error: "الطلب غير موجود أو تمت معالجته مسبقاً" }, 404);
    }
    return c.json({ message: "تم رفض طلب الشحن" });
  }
  return c.json({ error: "الإجراء غير صالح" }, 400);
});

adminRoutes.get("/coupons", async (c) => {
  const rows = await sql`SELECT * FROM coupons ORDER BY created_at DESC`;
  return c.json({ coupons: rows });
});

adminRoutes.post("/coupons", async (c) => {
  const body = await c.req.json().catch(() => null);
  const code = String(body?.code ?? "").trim().toUpperCase();
  const type = String(body?.type ?? "");
  const value = Number(body?.value);
  const minOrder = Number(body?.minOrder ?? 0) || 0;
  const expiresAt = body?.expiresAt ? String(body.expiresAt) : null;
  const usageLimit =
    body?.usageLimit === null ||
    body?.usageLimit === undefined ||
    body?.usageLimit === ""
      ? null
      : Number(body.usageLimit);
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return c.json(
      { error: "كود الكوبون غير صالح (3-30 حرف/رقم إنجليزي)" },
      400,
    );
  }
  if (!["percentage", "fixed"].includes(type)) {
    return c.json({ error: "نوع الكوبون غير صالح" }, 400);
  }
  if (
    !Number.isFinite(value) ||
    value <= 0 ||
    (type === "percentage" && value > 100)
  ) {
    return c.json({ error: "قيمة الخصم غير صالحة" }, 400);
  }
  if (
    usageLimit !== null &&
    (!Number.isInteger(usageLimit) || usageLimit <= 0)
  ) {
    return c.json({ error: "حد الاستخدام غير صالح" }, 400);
  }
  try {
    const rows = await sql`
      INSERT INTO coupons (code, type, value, min_order, expires_at, usage_limit)
      VALUES (${code}, ${type}, ${value}, ${minOrder}, ${expiresAt}, ${usageLimit})
      RETURNING *
    `;
    return c.json({ coupon: rows[0] }, 201);
  } catch {
    return c.json({ error: "كود الكوبون موجود مسبقاً" }, 409);
  }
});

adminRoutes.patch("/coupons/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const value = Number(body?.value);
  const minOrder = Number(body?.minOrder ?? 0) || 0;
  const expiresAt = body?.expiresAt ? String(body.expiresAt) : null;
  const usageLimit =
    body?.usageLimit === null ||
    body?.usageLimit === undefined ||
    body?.usageLimit === ""
      ? null
      : Number(body.usageLimit);
  const active = Boolean(body?.active);
  if (!Number.isFinite(value) || value <= 0) {
    return c.json({ error: "قيمة الخصم غير صالحة" }, 400);
  }
  const rows = await sql`
    UPDATE coupons SET value = ${value}, min_order = ${minOrder},
      expires_at = ${expiresAt}, usage_limit = ${usageLimit}, active = ${active}
    WHERE id = ${id} RETURNING *
  `;
  if (rows.length === 0) return c.json({ error: "الكوبون غير موجود" }, 404);
  return c.json({ coupon: rows[0] });
});

adminRoutes.delete("/coupons/:id", async (c) => {
  await sql`DELETE FROM coupons WHERE id = ${c.req.param("id")}`;
  return c.json({ message: "تم حذف الكوبون" });
});

adminRoutes.get("/products", async (c) => {
  const rows = await sql`
    SELECT * FROM products ORDER BY category, sort_order, price
  `;
  return c.json({ products: rows });
});

adminRoutes.post("/products", async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const category = String(body?.category ?? "");
  const price = Number(body?.price);
  const oldPrice = body?.oldPrice ? Number(body.oldPrice) : null;
  const description = String(body?.description ?? "").slice(0, 500);
  const image = String(body?.image ?? "🛍️").slice(0, 100);
  const badge = String(body?.badge ?? "").slice(0, 50);
  const needsPlayerId = Boolean(body?.needsPlayerId);
  const playerIdLabel = String(body?.playerIdLabel ?? "").slice(0, 50);
  if (!name) return c.json({ error: "اسم المنتج مطلوب" }, 400);
  if (!["games", "apps", "cards", "social"].includes(category)) {
    return c.json({ error: "الفئة غير صالحة" }, 400);
  }
  if (!Number.isFinite(price) || price <= 0) {
    return c.json({ error: "السعر غير صالح" }, 400);
  }
  const rows = await sql`
    INSERT INTO products (name, category, price, old_price, description, image, badge, needs_player_id, player_id_label)
    VALUES (${name}, ${category}, ${price}, ${oldPrice}, ${description}, ${image}, ${badge}, ${needsPlayerId}, ${playerIdLabel})
    RETURNING *
  `;
  return c.json({ product: rows[0] }, 201);
});

adminRoutes.patch("/products/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const category = String(body?.category ?? "");
  const price = Number(body?.price);
  const oldPrice = body?.oldPrice ? Number(body.oldPrice) : null;
  const description = String(body?.description ?? "").slice(0, 500);
  const image = String(body?.image ?? "🛍️").slice(0, 100);
  const badge = String(body?.badge ?? "").slice(0, 50);
  const needsPlayerId = Boolean(body?.needsPlayerId);
  const playerIdLabel = String(body?.playerIdLabel ?? "").slice(0, 50);
  const active = Boolean(body?.active);
  if (!name) return c.json({ error: "اسم المنتج مطلوب" }, 400);
  if (!Number.isFinite(price) || price <= 0) {
    return c.json({ error: "السعر غير صالح" }, 400);
  }
  const rows = await sql`
    UPDATE products SET name = ${name}, category = ${category}, price = ${price},
      old_price = ${oldPrice}, description = ${description}, image = ${image},
      badge = ${badge}, needs_player_id = ${needsPlayerId},
      player_id_label = ${playerIdLabel}, active = ${active}
    WHERE id = ${id} RETURNING *
  `;
  if (rows.length === 0) return c.json({ error: "المنتج غير موجود" }, 404);
  return c.json({ product: rows[0] });
});

adminRoutes.delete("/products/:id", async (c) => {
  await sql`DELETE FROM products WHERE id = ${c.req.param("id")}`;
  return c.json({ message: "تم حذف المنتج" });
});
