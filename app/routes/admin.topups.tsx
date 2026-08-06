import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { Wallet, RefreshCw, Check, X, Eye, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "~/lib/admin";
import type { Topup, TopupStatus } from "~/lib/types";
import { TOPUP_STATUS_LABELS, formatMoney, formatDate } from "~/lib/types";

export const meta: MetaFunction = () => [
  { title: "طلبات الشحن — لوحة الأدمن" },
];

const FILTERS: { value: TopupStatus | "all"; label: string }[] = [
  { value: "all", label: "الكل" },
  { value: "pending", label: "قيد المراجعة" },
  { value: "approved", label: "تم الشحن" },
  { value: "rejected", label: "مرفوض" },
];

export default function AdminTopupsPage() {
  const [topups, setTopups] = useState<Topup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TopupStatus | "all">("all");
  const [busyId, setBusyId] = useState("");
  const [viewing, setViewing] = useState<Topup | null>(null);
  const [note, setNote] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === "all" ? "" : `?status=${filter}`;
      const data = await adminApi<{ topups: Topup[] }>(
        `/api/admin/topups${qs}`,
      );
      setTopups(data.topups);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "تعذر تحميل طلبات الشحن",
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const act = async (topup: Topup, action: "approve" | "reject") => {
    if (
      action === "approve" &&
      !confirm(
        `الموافقة ستضيف ${formatMoney(topup.amount)} تلقائياً لمحفظة ${topup.phone}. متابعة؟`,
      )
    ) {
      return;
    }
    setBusyId(topup.id);
    try {
      const res = await adminApi<{ message: string }>(
        `/api/admin/topups/${topup.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ action, adminNote: note }),
        },
      );
      toast.success(res.message);
      setViewing(null);
      setNote("");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل تنفيذ الإجراء");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Wallet className="h-6 w-6 text-brand-400" />
          طلبات شحن المحافظ
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-sm text-slate-400">
            {topups.length}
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
            onClick={() => setFilter(f.value)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              filter === f.value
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
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse-soft" />
          ))}
        </div>
      ) : topups.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          لا توجد طلبات شحن بهذه الحالة
        </div>
      ) : (
        <div className="space-y-3">
          {topups.map((t) => (
            <div key={t.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      setViewing(t);
                      setNote("");
                    }}
                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-700 transition hover:border-brand-500"
                    title="عرض الإشعار"
                  >
                    {t.receipt_image ? (
                      <img
                        src={t.receipt_image}
                        alt="إشعار"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-slate-800">
                        <ImageIcon className="h-5 w-5 text-slate-500" />
                      </span>
                    )}
                  </button>

                  <div>
                    <p className="text-lg font-black">
                      {formatMoney(t.amount)}
                    </p>
                    <p className="text-xs text-slate-400" dir="ltr">
                      📱 {t.phone}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(t.created_at)}
                    </p>
                    {t.admin_note && (
                      <p className="mt-1 text-xs text-slate-400">
                        📝 {t.admin_note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`badge-${t.status}`}>
                    {TOPUP_STATUS_LABELS[t.status]}
                  </span>
                  {t.status === "pending" && (
                    <>
                      <button
                        onClick={() => {
                          setViewing(t);
                          setNote("");
                        }}
                        className="btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        مراجعة
                      </button>
                      <button
                        onClick={() => act(t, "approve")}
                        disabled={busyId === t.id}
                        className="btn-success !px-3 !py-1.5 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                        موافقة
                      </button>
                      <button
                        onClick={() => act(t, "reject")}
                        disabled={busyId === t.id}
                        className="btn-danger !px-3 !py-1.5 text-xs"
                      >
                        <X className="h-3.5 w-3.5" />
                        رفض
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setViewing(null)}
        >
          <div
            className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black">
                  {formatMoney(viewing.amount)}
                </h3>
                <p className="text-xs text-slate-400" dir="ltr">
                  📱 {viewing.phone}
                </p>
              </div>
              <button
                onClick={() => setViewing(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <img
              src={viewing.receipt_image}
              alt="إشعار التحويل"
              className="w-full rounded-xl border border-slate-700 object-contain"
            />

            {viewing.status === "pending" && (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ملاحظة للعميل (اختياري)"
                  className="input"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => act(viewing, "approve")}
                    disabled={busyId === viewing.id}
                    className="btn-success flex-1"
                  >
                    <Check className="h-4 w-4" />
                    موافقة وإضافة الرصيد
                  </button>
                  <button
                    onClick={() => act(viewing, "reject")}
                    disabled={busyId === viewing.id}
                    className="btn-danger flex-1"
                  >
                    <X className="h-4 w-4" />
                    رفض الطلب
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
