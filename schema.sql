CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL UNIQUE,
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('games','apps','cards','social')),
  price NUMERIC(12,2) NOT NULL CHECK (price > 0),
  old_price NUMERIC(12,2),
  description TEXT DEFAULT '',
  image TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  needs_player_id BOOLEAN NOT NULL DEFAULT false,
  player_id_label TEXT DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
);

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
);

CREATE TABLE IF NOT EXISTS topups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL REFERENCES wallets(phone) ON UPDATE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  receipt_image TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_topups_phone ON topups(phone);
CREATE INDEX IF NOT EXISTS idx_topups_status ON topups(status);
CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category, active);

INSERT INTO products (name, category, price, old_price, description, image, badge, needs_player_id, player_id_label, sort_order) VALUES
  ('شدات ببجي موبايل 60 UC','games',55,65,'شحن فوري لحسابك في PUBG Mobile','🎮','الأكثر مبيعاً',true,'ID اللاعب',1),
  ('شدات ببجي موبايل 325 UC','games',270,300,'شحن فوري لحسابك في PUBG Mobile','🎮','',true,'ID اللاعب',2),
  ('جواهر فري فاير 100','games',50,NULL,'شحن جواهر Free Fire فوراً','💎','',true,'ID اللاعب',3),
  ('اشتراك شاهد VIP شهر','apps',80,120,'اشتراك شهر كامل في منصة شاهد VIP','📺','الأكثر مبيعاً',false,'',1),
  ('اشتراك نتفليكس شهر','apps',120,NULL,'حساب نتفليكس بريميوم لمدة شهر','🎬','',false,'',2),
  ('بطاقة جوجل بلاي 10$','cards',175,NULL,'بطاقة هدايا Google Play أمريكية','🎁','',false,'',1),
  ('متابعين انستقرام 1000','social',90,120,'متابعين مع ضمان التعويض','📸','الأكثر مبيعاً',true,'رابط الحساب',1)
ON CONFLICT DO NOTHING;

INSERT INTO coupons (code, type, value, min_order) VALUES
  ('WELCOME10','percentage',10,50),
  ('SAVE20','fixed',20,100)
ON CONFLICT (code) DO NOTHING;
