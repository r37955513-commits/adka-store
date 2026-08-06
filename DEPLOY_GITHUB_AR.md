# نشر أذكى متجر من GitHub

المشروع يحتاج خادم Node.js وقاعدة PostgreSQL، لذلك لا يعمل كاملًا على GitHub Pages.

## Render

1. أنشئ قاعدة PostgreSQL على Neon وطبّق محتوى `schema.sql` من Neon SQL Editor.
2. افتح Render واختر **New Blueprint**.
3. اربط مستودع `r37955513-commits/adka-store`.
4. أدخل متغيرات البيئة المطلوبة عند الطلب:
   - `DATABASE_URL`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET`
5. ابدأ النشر. ملف `render.yaml` يضبط أوامر البناء والتشغيل والفحص الصحي تلقائيًا.

بعد النشر افتح `/api/health` للتحقق، ثم `/admin/login` للدخول إلى الإدارة.
