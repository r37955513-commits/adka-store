import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { useSearchParams } from "react-router";
import { ReceiptText, RefreshCw, Check, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "~/lib/admin";
import type { Order, OrderStatus } from "~/lib/types";
import { STATUS_LABELS, formatMoney, formatDate } from "~/lib/types";

export const meta: MetaFunction = () => [
  { title: "إدارة الطلبات — لوحة الأدمن" },
];

const FILTERS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "الكل" },
  { value: "pending", label: "قيد الانتظار" },
  { value: "completed", label: "مكتمل" },
  { value: "cancelled", label: "ملغي" },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get("status");
  const status: OrderStatus | "all" =
    rawStatus === "pending" || rawStatus === "completed" || rawStatus === "cancelled"
      ? rawStatus
      : "all";

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const qs = status === "all" ? "" : `?status=${status}`;
      const data = await adminApi<{ orders: Order[] }>(
        `/api/admin/orders${qs}`,
      );
      setOrders(data.orders);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تحميل الطلبات");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setStatus = async (
    order: Order,
    newStatus: "completed" | "cancelled",
  ) => {
    if (
      newStatus === "cancelled" &&
      order.payment_method === "wallet" &&
      !confirm(
        `إلغاء هذا الطلب سيعيد ${formatMoney(order.total)} لمحفظة العميل. متابعة؟`,
      )
    ) {
      return;
    }
    setBusyId(order.id);
    try {
      await adminApi(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(
        newStatus === "completed"
          ? "تم إكمال الطلب ✅"
          : "تم إلغاء الطلب واسترداد المبلغ",
      );
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث الطلب");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <ReceiptText className="h-6 w-6 text-brand-400" />
          إدارة الطلبات
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-sm text-slate-400">
            {orders.length}
          </span>
        </h1>
        <button onClick={refresh} className="btn-secondary !px-3 !py-2 text-xs">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          تحديث
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() =>
              setSearchParams(f.value === "all" ? {} : { status: f.value })
            }
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              status === f.value
                ? "bg-brand-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse-soft" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          لا توجد طلبات بهذه الحالة
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold">
                    {o.product_name}
                    <span className="mr-2 text-xs font-normal text-slate-500">
                      ×{o.quantity}
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span dir="ltr">📱 {o.phone}</span>
                    <span>{formatDate(o.created_at)}</span>
                    <span>
                      {o.payment_method === "wallet" ? "💳 محفظة" : "🤝 يدوي"}
                    </span>
                    {o.player_id && <span>🎯 {o.player_id}</span>}
                    {o.coupon_code && (
                      <span className="text-emerald-400">
                        🎟️ {o.coupon_code} (−{formatMoney(o.discount)})
                      </span>
                    )}
                  </div>
                  {o.notes && (
                    <p className="mt-1.5 text-xs text-slate-500">
                      📝 {o.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-brand-300">
                      {formatMoney(o.total)}
                    </span>
                    <span className={`badge-${o.status}`}>
                      {STATUS_LABELS[o.status]}
                    </span>
                  </div>

                  {o.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setStatus(o, "completed")}
                        disabled={busyId === o.id}
                        className="btn-success !px-3 !py-1.5 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                        إكمال
                      </button>
                      <button
                        onClick={() => setStatus(o, "cancelled")}
                        disabled={busyId === o.id}
                        className="btn-danger !px-3 !py-1.5 text-xs"
                      >
                        <X className="h-3.5 w-3.5" />
                        إلغاء
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
