import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { Link } from "react-router";
import {
  Banknote,
  ReceiptText,
  Clock,
  CircleCheck,
  Wallet,
  Users,
  Ticket,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "~/lib/admin";
import type { AdminStats } from "~/lib/types";
import { formatMoney } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "الإحصائيات — لوحة الأدمن" }];

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi<{ stats: AdminStats }>("/api/admin/stats");
      setStats(data.stats);
    } catch (err) {
      if (!(err instanceof Error && err.message.includes("الجلسة"))) {
        toast.error(
          err instanceof Error ? err.message : "تعذر تحميل الإحصائيات",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const cards = stats
    ? [
        {
          label: "إجمالي المبيعات",
          value: formatMoney(stats.totalSales),
          icon: Banknote,
          color: "text-emerald-400 bg-emerald-500/15",
        },
        {
          label: "عدد الطلبات",
          value: stats.ordersCount.toLocaleString("ar-EG"),
          icon: ReceiptText,
          color: "text-brand-300 bg-brand-600/15",
        },
        {
          label: "طلبات قيد الانتظار",
          value: stats.pendingOrders.toLocaleString("ar-EG"),
          icon: Clock,
          color: "text-amber-400 bg-amber-500/15",
          link: "/admin/orders?status=pending",
        },
        {
          label: "طلبات مكتملة",
          value: stats.completedOrders.toLocaleString("ar-EG"),
          icon: CircleCheck,
          color: "text-emerald-400 bg-emerald-500/15",
          link: "/admin/orders?status=completed",
        },
        {
          label: "شحنات بانتظار المراجعة",
          value: stats.pendingTopups.toLocaleString("ar-EG"),
          icon: Wallet,
          color: "text-orange-400 bg-orange-500/15",
          link: "/admin/topups",
        },
        {
          label: "المحافظ المسجلة",
          value: stats.walletsCount.toLocaleString("ar-EG"),
          icon: Users,
          color: "text-sky-400 bg-sky-500/15",
        },
        {
          label: "أرصدة المحافظ الإجمالية",
          value: formatMoney(stats.totalWalletBalance),
          icon: Banknote,
          color: "text-violet-400 bg-violet-500/15",
        },
        {
          label: "كوبونات نشطة",
          value: stats.activeCoupons.toLocaleString("ar-EG"),
          icon: Ticket,
          color: "text-pink-400 bg-pink-500/15",
          link: "/admin/coupons",
        },
      ]
    : [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-black">نظرة عامة</h1>
        <button onClick={refresh} className="btn-secondary !px-3 !py-2 text-xs">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          تحديث
        </button>
      </div>

      {!stats && loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse-soft" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, color, link }) => {
            const body = (
              <div className="card flex h-full items-center gap-4 p-5 transition hover:border-slate-700">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs text-slate-400">{label}</p>
                  <p className="mt-1 truncate text-xl font-black">{value}</p>
                </div>
                {link && (
                  <ArrowLeft className="mr-auto h-4 w-4 shrink-0 text-slate-600" />
                )}
              </div>
            );
            return link ? (
              <Link key={label} to={link}>
                {body}
              </Link>
            ) : (
              <div key={label}>{body}</div>
            );
          })}
        </div>
      )}

      {/* إجراءات سريعة */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link
          to="/admin/orders"
          className="card group p-5 transition hover:border-brand-600/50"
        >
          <ReceiptText className="mb-3 h-6 w-6 text-brand-400" />
          <h3 className="font-black">مراجعة الطلبات</h3>
          <p className="mt-1 text-xs text-slate-400">
            أكمل أو ألغِ الطلبات المعلقة — الإلغاء يعيد الرصيد تلقائياً
          </p>
        </Link>
        <Link
          to="/admin/topups"
          className="card group p-5 transition hover:border-brand-600/50"
        >
          <Wallet className="mb-3 h-6 w-6 text-orange-400" />
          <h3 className="font-black">مراجعة طلبات الشحن</h3>
          <p className="mt-1 text-xs text-slate-400">
            عاين صور الإشعارات ووافق لإضافة الرصيد فوراً
          </p>
        </Link>
        <Link
          to="/admin/coupons"
          className="card group p-5 transition hover:border-brand-600/50"
        >
          <Ticket className="mb-3 h-6 w-6 text-pink-400" />
          <h3 className="font-black">إدارة الكوبونات</h3>
          <p className="mt-1 text-xs text-slate-400">
            أنشئ أكواد خصم بنسبة مئوية أو مبلغ ثابت
          </p>
        </Link>
      </div>
    </div>
  );
}
