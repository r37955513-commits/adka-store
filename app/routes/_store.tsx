import { Outlet } from "react-router";
import { Header } from "~/components/Header";

/**
 * تخطيط واجهة المتجر العامة — ترويسة + محتوى + تذييل
 */
export default function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        <p>⚡ أذكى متجر — خدمات رقمية فورية بأفضل الأسعار</p>
        <p className="mt-1 text-xs">الدفع عبر المحفظة • دعم على مدار الساعة</p>
      </footer>
    </div>
  );
}
