import { sql } from "./db.js";

const SCHEMA_VERSION = "2026-08-06-catalog-v2";
let initialization: Promise<void> | null = null;

export function ensureDatabase(): Promise<void> {
  if (!initialization) {
    initialization = initializeDatabase().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

async function initializeDatabase(): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;
  await sql`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  const version = await sql`
    SELECT value FROM app_meta WHERE key = 'schema_version' LIMIT 1
  `;
  if (version[0]?.value === SCHEMA_VERSION) return;

  await sql`
    CREATE TABLE IF NOT EXISTS wallets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      phone TEXT NOT NULL UNIQUE,
      balance NUMERIC(12,2) NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      slug TEXT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('games','apps','cards','social')),
      price NUMERIC(12,2) NOT NULL CHECK (price > 0),
      usd_price NUMERIC(12,2),
      old_price NUMERIC(12,2),
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      badge TEXT DEFAULT '',
      needs_player_id BOOLEAN NOT NULL DEFAULT false,
      player_id_label TEXT DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT true,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS slug TEXT`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS usd_price NUMERIC(12,2)`;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      phone TEXT NOT NULL REFERENCES wallets(phone) ON UPDATE CASCADE,
      product_id UUID REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      price NUMERIC(12,2) NOT NULL,
      quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
      coupon_code TEXT,
      discount NUMERIC(12,2) NOT NULL DEFAULT 0,
      total NUMERIC(12,2) NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'wallet' CHECK (payment_method IN ('wallet','manual')),
      player_id TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS coupons (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK (type IN ('percentage','fixed')),
      value NUMERIC(12,2) NOT NULL CHECK (value > 0),
      min_order NUMERIC(12,2) NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ,
      usage_limit INT,
      used_count INT NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS topups (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      phone TEXT NOT NULL REFERENCES wallets(phone) ON UPDATE CASCADE,
      amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
      receipt_image TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
      admin_note TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_topups_phone ON topups(phone)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_topups_status ON topups(status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category, active)`;

  await sql`
    DELETE FROM products
    WHERE slug IS NULL AND name IN (
      'شدات ببجي موبايل 60 UC',
      'شدات ببجي موبايل 325 UC',
      'جواهر فري فاير 100',
      'اشتراك شاهد VIP شهر',
      'اشتراك نتفليكس شهر',
      'بطاقة جوجل بلاي 10$',
      'متابعين انستقرام 1000'
    )
  `;

  await sql`
    INSERT INTO products
      (slug, name, category, price, usd_price, old_price, description, image, badge,
       needs_player_id, player_id_label, sort_order, active)
    VALUES
      ('facebook-verified', 'حساب فيسبوك موثّق', 'social', 19850, 5, NULL,
       'حساب فيسبوك جاهز بعلامة التوثيق الزرقاء.', '🔵', 'موثّق', false, '', 1, true),
      ('instagram-verified', 'حساب إنستغرام موثّق', 'social', 19850, 4, NULL,
       'حساب إنستغرام جاهز بعلامة التوثيق الزرقاء.', '📸', 'موثّق', false, '', 2, true),
      ('tiktok-10k', 'حساب تيك توك 10 آلاف متابع', 'social', 14200, 5, NULL,
       'حساب تيك توك جاهز بعدد 10 آلاف متابع.', '🎵', '', false, '', 3, true),
      ('tiktok-20k', 'حساب تيك توك 20 ألف متابع', 'social', 19850, 7, NULL,
       'حساب تيك توك جاهز بعدد 20 ألف متابع.', '🎵', 'الأكثر طلباً', false, '', 4, true),
      ('tiktok-50k', 'حساب تيك توك 50 ألف متابع', 'social', 42500, 15, NULL,
       'حساب تيك توك جاهز بعدد 50 ألف متابع.', '🎵', '', false, '', 5, true),

      ('pubg-63-uc', 'ببجي موبايل 63 UC', 'games', 2800, 1, NULL,
       'شحن 63 UC إلى حساب PUBG Mobile.', '🎮', '', true, 'ID اللاعب', 1, true),
      ('pubg-190-uc', 'ببجي موبايل 190 UC', 'games', 8000, 3, NULL,
       'شحن 190 UC إلى حساب PUBG Mobile.', '🎮', 'الأكثر طلباً', true, 'ID اللاعب', 2, true),
      ('pubg-690-uc', 'ببجي موبايل 690 UC', 'games', 25500, 9.5, NULL,
       'شحن 690 UC إلى حساب PUBG Mobile.', '🎮', '', true, 'ID اللاعب', 3, true),
      ('freefire-110', 'فري فاير 110 Diamonds', 'games', 3300, 1, NULL,
       'شحن 110 جوهرة إلى حساب Free Fire.', '💎', '', true, 'ID اللاعب', 4, true),
      ('freefire-231', 'فري فاير 231 Diamonds', 'games', 6500, 2, NULL,
       'شحن 231 جوهرة إلى حساب Free Fire.', '💎', '', true, 'ID اللاعب', 5, true),
      ('freefire-583', 'فري فاير 583 Diamonds', 'games', 15500, 5, NULL,
       'شحن 583 جوهرة إلى حساب Free Fire.', '💎', '', true, 'ID اللاعب', 6, true),
      ('ml-86', 'موبايل ليجند 86 Diamonds', 'games', 3800, 1.4, NULL,
       'شحن 86 جوهرة إلى حساب Mobile Legends.', '⚔️', '', true, 'ID اللاعب', 7, true),
      ('ml-172', 'موبايل ليجند 172 Diamonds', 'games', 7000, 2.6, NULL,
       'شحن 172 جوهرة إلى حساب Mobile Legends.', '⚔️', 'الأكثر طلباً', true, 'ID اللاعب', 8, true),
      ('ml-257', 'موبايل ليجند 257 Diamonds', 'games', 10000, 3.7, NULL,
       'شحن 257 جوهرة إلى حساب Mobile Legends.', '⚔️', '', true, 'ID اللاعب', 9, true),

      ('visa-redotpay', 'بطاقة فيزا RedotPay', 'cards', 28350, 10, NULL,
       'بطاقة فيزا رقمية من RedotPay.', '💳', '', false, '', 1, true),
      ('visa-bybit', 'بطاقة فيزا Bybit', 'cards', 16000, 5, NULL,
       'بطاقة فيزا رقمية من Bybit.', '💳', '', false, '', 2, true),
      ('visa-chicha', 'بطاقة فيزا Chicha', 'cards', 8500, 3, NULL,
       'بطاقة فيزا رقمية من Chicha.', '💳', '', false, '', 3, true),

      ('whatsapp-us-uk', 'رقم واتساب أمريكي أو بريطاني مع حساب', 'apps', 8500, 2, NULL,
       'رقم افتراضي أمريكي أو بريطاني مع حساب واتساب جاهز.', '🌐', '', false, '', 1, true),
      ('whatsapp-other', 'رقم واتساب كندي أو بولندي أو كويتي', 'apps', 2000, 0.7, NULL,
       'رقم افتراضي كندي أو بولندي أو كويتي لخدمة واتساب.', '🌍', 'سعر اقتصادي', false, '', 2, true),
      ('telegram-number', 'رقم تليجرام دولي', 'apps', 2000, 0.7, NULL,
       'رقم دولي افتراضي لخدمة تليجرام.', '✈️', '', false, '', 3, true)
    ON CONFLICT (slug) DO UPDATE SET
      name = EXCLUDED.name,
      category = EXCLUDED.category,
      price = EXCLUDED.price,
      usd_price = EXCLUDED.usd_price,
      old_price = EXCLUDED.old_price,
      description = EXCLUDED.description,
      image = EXCLUDED.image,
      badge = EXCLUDED.badge,
      needs_player_id = EXCLUDED.needs_player_id,
      player_id_label = EXCLUDED.player_id_label,
      sort_order = EXCLUDED.sort_order,
      active = EXCLUDED.active
  `;

  await sql`
    INSERT INTO coupons (code, type, value, min_order)
    VALUES ('WELCOME10', 'percentage', 10, 5000),
           ('SAVE2000', 'fixed', 2000, 15000)
    ON CONFLICT (code) DO NOTHING
  `;

  await sql`
    INSERT INTO app_meta (key, value, updated_at)
    VALUES ('schema_version', ${SCHEMA_VERSION}, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
  `;
}
