import { Hono } from "hono";
import { sql } from "./db.js";
import { notifyAdminWhatsApp } from "./whatsapp.js";

export const storeRoutes = new Hono();

storeRoutes.get("/products", async (c) => {
  const rows = await sql`
    SELECT id, slug, name, category, price, usd_price, old_price, description,
           image, badge, needs_player_id, player_id_label, active, sort_order
    FROM products
    WHERE active = true
    ORDER BY category, sort_order, price
  `;

  const grouped: Record<string, Record<string, any>[]> = {};
  for (const product of rows) {
    const category = String(product.category);
    (grouped[category] ||= []).push(product);
  }

  return c.json({ products: rows, grouped });
});

storeRoutes.get("/products/:id", async (c) => {
  const rows = await sql`
    SELECT id, slug, name, category, price, usd_price, old_price, description,
           image, badge, needs_player_id, player_id_label, active, sort_order
    FROM products
    WHERE id = ${c.req.param("id")} AND active = true
  `;

  if (rows.length === 0) return c.json({ error: "المنتج غير موجود" }, 404);
  return c.json({ product: rows[0] });
});

storeRoutes.get("/wallet/:phone", async (c) => {
  const phone = c.req.param("phone").trim();
  if (!/^\+?\d{8,15}$/.test(phone)) {
    return c.json({ error: "رقم الهاتف غير صالح" }, 400);
  }

  const rows = await sql`
    INSERT INTO wallets (phone) VALUES (${phone})
    ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone
    RETURNING id, phone, balance, created_at
  `;
  return c.json({ wallet: rows[0] });
});

storeRoutes.get("/wallet/:phone/activity", async (c) => {
  const phone = c.req.param("phone").trim();
  const [orders, topups] = await Promise.all([
    sql`
      SELECT id, phone, product_id, product_name, price, quantity, coupon_code,
             discount, total, payment_method, player_id, notes, status, created_at
      FROM orders WHERE phone = ${phone}
      ORDER BY created_at DESC LIMIT 50
    `,
    sql`
      SELECT id, phone, amount, status, admin_note, created_at
      FROM topups WHERE phone = ${phone}
      ORDER BY created_at DESC LIMIT 50
    `,
  ]);
  return c.json({ orders, topups });
});

storeRoutes.post("/topups", async (c) => {
  const body = await c.req.json().catch(() => null);
  const phone = String(body?.phone ?? "").trim();
  const amount = Number(body?.amount);
  const receiptImage = String(body?.receiptImage ?? "");

  if (!/^\+?\d{8,15}$/.test(phone)) {
    return c.json({ error: "رقم الهاتف غير صالح" }, 400);
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    return c.json({ error: "المبلغ غير صالح" }, 400);
  }
  if (!receiptImage.startsWith("data:image/")) {
    return c.json({ error: "يجب رفع صورة إشعار التحويل" }, 400);
  }
  if (receiptImage.length > 7_000_000) {
    return c.json({ error: "حجم الصورة كبير جداً؛ الحد الأقصى 5MB" }, 400);
  }

  await sql`INSERT INTO wallets (phone) VALUES (${phone}) ON CONFLICT DO NOTHING`;
  const rows = await sql`
    INSERT INTO topups (phone, amount, receipt_image)
    VALUES (${phone}, ${amount}, ${receiptImage})
    RETURNING id, phone, amount, status, created_at
  `;

  void notifyAdminWhatsApp(
    `💰 طلب شحن محفظة جديد!\n📱 الهاتف: ${phone}\n💵 المبلغ: ${amount} ج.س\n🆔 رقم الطلب: ${rows[0].id}`,
  );

  return c.json(
    { topup: rows[0], message: "تم استلام طلب الشحن وسيُراجع قريباً" },
    201,
  );
});

storeRoutes.post("/coupons/check", async (c) => {
  const body = await c.req.json().catch(() => null);
  const code = String(body?.code ?? "").trim().toUpperCase();
  const subtotal = Number(body?.subtotal);

  if (!code) return c.json({ valid: false, message: "أدخل كود الخصم" });
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return c.json({ valid: false, message: "قيمة الطلب غير صالحة" });
  }

  const rows = await sql`
    SELECT code, type, value, min_order, expires_at, usage_limit, used_count, active
    FROM coupons WHERE code = ${code}
  `;
  if (rows.length === 0) {
    return c.json({ valid: false, message: "كود الخصم غير موجود" });
  }

  const coupon = rows[0];
  if (!coupon.active) {
    return c.json({ valid: false, message: "هذا الكوبون موقوف حالياً" });
  }
  if (coupon.expires_at && new Date(String(coupon.expires_at)) < new Date()) {
    return c.json({ valid: false, message: "انتهت صلاحية هذا الكوبون" });
  }
  if (
    coupon.usage_limit !== null &&
    Number(coupon.used_count) >= Number(coupon.usage_limit)
  ) {
    return c.json({ valid: false, message: "وصل الكوبون للحد الأقصى من الاستخدام" });
  }
  if (subtotal < Number(coupon.min_order)) {
    return c.json({
      valid: false,
      message: `الحد الأدنى لاستخدام الكوبون هو ${Number(coupon.min_order).toLocaleString()} ج.س`,
    });
  }

  const discount =
    coupon.type === "percentage"
      ? Math.min((subtotal * Number(coupon.value)) / 100, subtotal)
      : Math.min(Number(coupon.value), subtotal);

  return c.json({
    valid: true,
    message:
      coupon.type === "percentage"
        ? `تم تطبيق خصم ${Number(coupon.value)}% 🎉`
        : `تم تطبيق خصم ${Number(coupon.value).toLocaleString()} ج.س 🎉`,
    discount: Math.round(discount * 100) / 100,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      min_order: coupon.min_order,
    },
  });
});

storeRoutes.post("/orders", async (c) => {
  const body = await c.req.json().catch(() => null);
  const phone = String(body?.phone ?? "").trim();
  const productId = String(body?.productId ?? "");
  const quantity = Math.max(1, Math.min(99, Number(body?.quantity) || 1));
  const couponCode = String(body?.couponCode ?? "").trim().toUpperCase();
  const paymentMethod = body?.paymentMethod === "manual" ? "manual" : "wallet";
  const playerId = String(body?.playerId ?? "").trim().slice(0, 200);
  const notes = String(body?.notes ?? "").trim().slice(0, 500);

  if (!/^\+?\d{8,15}$/.test(phone)) {
    return c.json({ error: "رقم الهاتف غير صالح" }, 400);
  }

  const products = await sql`
    SELECT id, name, price, needs_player_id, player_id_label, active
    FROM products WHERE id = ${productId}
  `;
  if (products.length === 0 || !products[0].active) {
    return c.json({ error: "المنتج غير متوفر حالياً" }, 404);
  }

  const product = products[0];
  if (product.needs_player_id && !playerId) {
    return c.json(
      { error: `يرجى إدخال ${product.player_id_label || "معرّف الحساب"}` },
      400,
    );
  }

  const subtotal = Number(product.price) * quantity;
  let discount = 0;
  let couponId: string | null = null;

  if (couponCode) {
    const coupons = await sql`
      SELECT id, type, value, min_order, expires_at, usage_limit, used_count, active
      FROM coupons WHERE code = ${couponCode}
    `;
    if (coupons.length === 0) return c.json({ error: "كود الخصم غير موجود" }, 400);

    const coupon = coupons[0];
    if (!coupon.active) return c.json({ error: "هذا الكوبون موقوف حالياً" }, 400);
    if (coupon.expires_at && new Date(String(coupon.expires_at)) < new Date()) {
      return c.json({ error: "انتهت صلاحية هذا الكوبون" }, 400);
    }
    if (
      coupon.usage_limit !== null &&
      Number(coupon.used_count) >= Number(coupon.usage_limit)
    ) {
      return c.json({ error: "وصل الكوبون للحد الأقصى من الاستخدام" }, 400);
    }
    if (subtotal < Number(coupon.min_order)) {
      return c.json(
        { error: `الحد الأدنى لاستخدام الكوبون هو ${Number(coupon.min_order).toLocaleString()} ج.س` },
        400,
      );
    }

    discount =
      coupon.type === "percentage"
        ? Math.min((subtotal * Number(coupon.value)) / 100, subtotal)
        : Math.min(Number(coupon.value), subtotal);
    discount = Math.round(discount * 100) / 100;
    couponId = String(coupon.id);
  }

  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  if (paymentMethod === "wallet") {
    const result = await sql.transaction((tx) => [
      tx`
        UPDATE wallets SET balance = balance - ${total}, updated_at = now()
        WHERE phone = ${phone} AND balance >= ${total}
        RETURNING balance
      `,
    ]);
    if (!result[0]?.length) {
      return c.json(
        { error: "رصيد المحفظة غير كافٍ؛ اشحن رصيدك أو اختر الطلب اليدوي" },
        402,
      );
    }
  } else {
    await sql`INSERT INTO wallets (phone) VALUES (${phone}) ON CONFLICT DO NOTHING`;
  }

  const orderRows = await sql`
    INSERT INTO orders (
      phone, product_id, product_name, price, quantity, coupon_code,
      discount, total, payment_method, player_id, notes
    )
    VALUES (
      ${phone}, ${product.id}, ${product.name}, ${product.price}, ${quantity},
      ${couponCode || null}, ${discount}, ${total}, ${paymentMethod}, ${playerId}, ${notes}
    )
    RETURNING id, phone, product_name, quantity, discount, total,
              payment_method, status, created_at
  `;

  if (couponId) {
    await sql`UPDATE coupons SET used_count = used_count + 1 WHERE id = ${couponId}`;
  }

  void notifyAdminWhatsApp(
    `🛒 طلب جديد في أذكى متجر!\n📦 المنتج: ${product.name}\n🔢 الكمية: ${quantity}\n💵 الإجمالي: ${total} ج.س\n💳 الدفع: ${paymentMethod === "wallet" ? "المحفظة" : "طلب يدوي"}\n📱 الهاتف: ${phone}\n🆔 رقم الطلب: ${orderRows[0].id}`,
  );

  return c.json(
    { order: orderRows[0], message: "تم إنشاء طلبك بنجاح وسيُنفذ قريباً" },
    201,
  );
});
