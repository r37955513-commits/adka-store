# أذكى متجر

متجر خدمات رقمية متكامل مبني باستخدام React Router 7 وHono وPostgreSQL/Neon.

## المزايا

- منتجات مصنفة إلى ألعاب وتطبيقات وبطاقات وسوشيال ميديا.
- محفظة لكل مستخدم مرتبطة برقم الهاتف.
- طلب شحن مع رفع صورة إشعار التحويل.
- شراء من المحفظة أو إنشاء طلب يدوي.
- كوبونات بنسبة مئوية أو مبلغ ثابت.
- لوحة إدارة للطلبات والشحن والكوبونات والمنتجات.
- استرداد تلقائي للرصيد عند إلغاء الطلب المدفوع من المحفظة.
- جاهز للنشر على Vercel باستخدام React Router Preset.
- تعمل مسارات `/api/*` عبر Hono داخل تطبيق React Router نفسه على Vercel.

## التشغيل المحلي

```bash
npm install
cp .env.example .env
npm run db:push
npm run dev
```

الواجهة: `http://localhost:5173`  
الخادم: `http://localhost:3000/api/health`  
لوحة الإدارة: `http://localhost:5173/admin/login`

## متغيرات البيئة المطلوبة

- `DATABASE_URL`
- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET`

## البناء

```bash
npm install
npm run typecheck
npm run build
```

## النشر على Vercel

اربط المستودع بمشروع Vercel، ثم أضف متغيرات البيئة الثلاثة السابقة إلى Production وPreview. يستخدم المشروع `@vercel/react-router`، لذلك لا يحتاج إلى خادم Node دائم.
