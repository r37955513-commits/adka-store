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

## الإنتاج

```bash
npm install
npm run build
npm start
```

اضبط المتغيرات `DATABASE_URL` و`ADMIN_PASSWORD` و`ADMIN_SESSION_SECRET` قبل التشغيل.
راجع `DEPLOY_GITHUB_AR.md` للنشر من GitHub.
