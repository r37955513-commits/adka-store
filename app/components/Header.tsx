import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import {
  Sparkles,
  Wallet,
  ReceiptText,
  Home,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { getStoredPhone, clearStoredPhone } from "~/lib/session";

/**
 * ترويسة المتجر — الشعار + التنقل + رقم الهاتف المحفوظ
 */
export function Header() {
  const [phone, setPhone] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setPhone(getStoredPhone());
  }, []);

  const logout = () => {
    clearStoredPhone();
    setPhone("");
    setMenuOpen(false);
    navigate("/");
    window.location.reload();
  };

  const navItems = [
    { to: "/", label: "الرئيسية", icon: Home },
    { to: "/wallet", label: "المحفظة", icon: Wallet },
    { to: "/orders", label: "طلباتي", icon: ReceiptText },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-600/30">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <span className="text-lg font-black">
            أذكى <span className="text-brand-400">متجر</span>
          </span>
        </Link>

        {/* تنقل سطح المكتب */}
        <nav className="hidden items-center gap-1 sm:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold transition ${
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

        <div className="flex items-center gap-2">
          {phone ? (
            <button
              onClick={logout}
              title="تسجيل الخروج"
              className="hidden items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm font-bold text-slate-300 transition hover:bg-slate-700 sm:flex"
              dir="ltr"
            >
              <LogOut className="h-4 w-4 text-rose-400" />
              {phone}
            </button>
          ) : (
            <Link
              to="/wallet"
              className="btn-primary hidden !px-3 !py-2 text-xs sm:inline-flex"
            >
              دخول برقم الهاتف
            </Link>
          )}

          {/* زر قائمة الجوال */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-xl p-2 text-slate-300 hover:bg-slate-800 sm:hidden"
            aria-label="القائمة"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* قائمة الجوال */}
      {menuOpen && (
        <nav className="animate-fade-in border-t border-slate-800 bg-slate-950 px-4 py-3 sm:hidden">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `mb-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold ${
                  isActive ? "bg-brand-600/15 text-brand-300" : "text-slate-300"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
          {phone && (
            <button
              onClick={logout}
              className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-rose-400"
            >
              <LogOut className="h-4 w-4" />
              تسجيل الخروج ({phone})
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
