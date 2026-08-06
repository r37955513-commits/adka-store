import { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate, Link } from "react-router";
import {
  LayoutDashboard,
  ReceiptText,
  Wallet,
  Ticket,
  Package,
  LogOut,
  Sparkles,
  Store,
  Menu,
  X,
} from "lucide-react";
import { getAdminToken, clearAdminToken } from "~/lib/admin";

const NAV = [
  { to: "/admin", label: "الإحصائيات", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "الطلبات", icon: ReceiptText },
  { to: "/admin/topups", label: "طلبات الشحن", icon: Wallet },
  { to: "/admin/coupons", label: "الكوبونات", icon: Ticket },
  { to: "/admin/products", label: "المنتجات", icon: Package },
];

/**
 * تخطيط لوحة الأدمن — شريط جانبي + حارس جلسة (يتحقق من وجود التوكن،
 * والخادم يتحقق من صلاحيته في كل طلب)
 */
export default function AdminLayout() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate("/admin/login", { replace: true });
    } else {
      setReady(true);
    }
  }, [navigate]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  const logout = () => {
    clearAdminToken();
    navigate("/admin/login", { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
          <Sparkles className="h-5 w-5 text-white" />
        </span>
        <div>
          <p className="font-black leading-tight">أذكى متجر</p>
          <p className="text-xs text-slate-500">لوحة تحكم الأدمن</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                isActive
                  ? "bg-brand-600/15 text-brand-300"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-slate-800 p-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
        >
          <Store className="h-4 w-4" />
          عرض المتجر
        </Link>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* شريط جانبي — سطح المكتب */}
      <aside className="hidden w-60 shrink-0 border-l border-slate-800 bg-slate-900/50 lg:block">
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {/* شريط علوي — الجوال */}
      <div className="flex-1">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2 font-black">
            <Sparkles className="h-5 w-5 text-brand-400" />
            لوحة الأدمن
          </div>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-xl p-2 text-slate-300 hover:bg-slate-800"
            aria-label="القائمة"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {menuOpen && (
          <div className="animate-fade-in border-b border-slate-800 bg-slate-900/80 lg:hidden">
            {sidebar}
          </div>
        )}

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
