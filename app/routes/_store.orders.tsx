import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { Link } from "react-router";
import { ReceiptText, RefreshCw, PackageOpen } from "lucide-react";
import { toast } from "sonner";
import { api } from "~/lib/api";
import type { Order } from "~/lib/types";
import { STATUS_LABELS, formatMoney, formatDate } from "~/lib/types";
import { PhoneGate } from "~/components/PhoneGate";

export const meta: MetaFunction = () => [{ title: "طلباتي — أذكى متجر" }];

export default function OrdersPage() {
  return (
    <PhoneGate
      title="سجل طلباتك"
      description="أدخل رقم هاتفك لعرض جميع طلباتك وحالاتها"
    >
      {(phone) => <OrdersList phone={phone} />}
    </PhoneGate>
  );
}

function OrdersList({ phone }: { phone: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ orders: Order[] }>(
        `/api/wallet/${encodeURIComponent(phone)}/activity`,
      );
      setOrders(data.orders);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تحميل الطلبات");
    } finally {
      setLoading(false);
    }
  }, [phone]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <ReceiptText className="h-6 w-6 text-brand-400" />
          طلباتي
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-sm font-bold text-slate-400">
            {orders.length}
          </span>
        </h1>
        <button onClick={refresh} className="btn-secondary !px-3 !py-2 text-xs">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          تحديث
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse-soft" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <PackageOpen className="mx-auto mb-4 h-12 w-12 text-slate-600" />
          <p className="text-slate-400">لا توجد طلبات بعد</p>
          <Link to="/" className="btn-primary mt-6">
            تصفّح المنتجات
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <div key={o.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold">
                    {o.product_name}
                    <span className="mr-2 text-xs font-normal text-slate-500">
                      ×{o.quantity}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{formatDate(o.created_at)}</span>
                    <span>•</span>
                    <span>
                      {o.payment_method === "wallet"
                        ? "دفع من المحفظة"
                        : "طلب يدوي"}
                    </span>
                    {o.coupon_code && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400">
                          كوبون {o.coupon_code} (−{formatMoney(o.discount)})
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-black text-brand-300">
                    {formatMoney(o.total)}
                  </p>
                  <span className={`badge-${o.status}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
