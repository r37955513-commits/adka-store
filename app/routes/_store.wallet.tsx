import { useCallback, useEffect, useRef, useState } from "react";
import type { MetaFunction } from "react-router";
import {
  Wallet,
  Upload,
  RefreshCw,
  CircleCheck,
  Clock,
  CircleX,
  ReceiptText,
  ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "~/lib/api";
import type { Order, Topup } from "~/lib/types";
import {
  STATUS_LABELS,
  TOPUP_STATUS_LABELS,
  formatMoney,
  formatDate,
} from "~/lib/types";
import { PhoneGate } from "~/components/PhoneGate";

export const meta: MetaFunction = () => [{ title: "المحفظة — أذكى متجر" }];

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

export default function WalletPage() {
  return (
    <PhoneGate
      title="محفظتك الرقمية"
      description="أدخل رقم هاتفك لعرض رصيدك وشحن محفظتك"
    >
      {(phone) => <WalletContent phone={phone} />}
    </PhoneGate>
  );
}

function WalletContent({ phone }: { phone: string }) {
  const [balance, setBalance] = useState<number | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [loading, setLoading] = useState(true);

  // نموذج الشحن
  const [amount, setAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState("");
  const [receipt, setReceipt] = useState<string>("");
  const [receiptName, setReceiptName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      const [walletData, activityData] = await Promise.all([
        api.get<{ wallet: { balance: number } }>(
          `/api/wallet/${encodeURIComponent(phone)}`,
        ),
        api.get<{ orders: Order[]; topups: Topup[] }>(
          `/api/wallet/${encodeURIComponent(phone)}/activity`,
        ),
      ]);
      setBalance(Number(walletData.wallet.balance));
      setOrders(activityData.orders);
      setTopups(activityData.topups);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "تعذر تحميل بيانات المحفظة",
      );
    } finally {
      setLoading(false);
    }
  }, [phone]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("اختر ملف صورة فقط");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يجب ألا يتجاوز 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReceipt(String(reader.result));
      setReceiptName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const effectiveAmount = customAmount ? Number(customAmount) : amount;

  const submitTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(effectiveAmount) || effectiveAmount <= 0) {
      toast.error("اختر أو أدخل مبلغاً صحيحاً");
      return;
    }
    if (!receipt) {
      toast.error("ارفع صورة إشعار التحويل أولاً");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>("/api/topups", {
        phone,
        amount: effectiveAmount,
        receiptImage: receipt,
      });
      toast.success(res.message);
      setReceipt("");
      setReceiptName("");
      setCustomAmount("");
      if (fileRef.current) fileRef.current.value = "";
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل إرسال طلب الشحن");
    } finally {
      setSubmitting(false);
    }
  };

  const topupIcon = (status: Topup["status"]) =>
    status === "approved" ? (
      <CircleCheck className="h-4 w-4 text-emerald-400" />
    ) : status === "rejected" ? (
      <CircleX className="h-4 w-4 text-rose-400" />
    ) : (
      <Clock className="h-4 w-4 text-amber-400" />
    );

  return (
    <div className="space-y-8">
      {/* ── بطاقة الرصيد ── */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-brand-600/15 blur-3xl" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">رصيدك الحالي</p>
              <p className="mt-2 text-4xl font-black text-brand-300">
                {balance === null ? "…" : formatMoney(balance)}
              </p>
              <p className="mt-2 text-xs text-slate-500" dir="ltr">
                {phone}
              </p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600/15 text-brand-400">
                <Wallet className="h-7 w-7" />
              </span>
              <button
                onClick={() => {
                  setLoading(true);
                  refresh();
                }}
                className="btn-secondary !px-2.5 !py-1.5 text-xs"
                title="تحديث"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* ── نموذج طلب الشحن ── */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-black">
            <Upload className="h-5 w-5 text-brand-400" />
            طلب شحن رصيد
          </h2>
          <form onSubmit={submitTopup} className="space-y-4">
            <div>
              <label className="label">اختر المبلغ</label>
              <div className="flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setAmount(v);
                      setCustomAmount("");
                    }}
                    className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                      !customAmount && amount === v
                        ? "bg-brand-600 text-white"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                placeholder="أو أدخل مبلغاً مخصصاً"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="input mt-2"
              />
            </div>

            <div>
              <label className="label">صورة إشعار التحويل</label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={pickFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 px-4 py-6 text-sm text-slate-400 transition hover:border-brand-500 hover:text-brand-300"
              >
                {receipt ? (
                  <>
                    <ImageIcon className="h-5 w-5 text-emerald-400" />
                    <span className="truncate">{receiptName} ✅</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-5 w-5" />
                    اضغط لرفع صورة الإشعار (حد أقصى 5MB)
                  </>
                )}
              </button>
              {receipt && (
                <img
                  src={receipt}
                  alt="إشعار التحويل"
                  className="mt-3 max-h-40 rounded-xl border border-slate-700 object-contain"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full"
            >
              {submitting
                ? "جارٍ الإرسال…"
                : `إرسال طلب شحن ${effectiveAmount || ""} ج.س`}
            </button>
            <p className="text-center text-xs text-slate-500">
              سيُراجع طلبك من الإدارة ويُضاف الرصيد تلقائياً عند الموافقة
            </p>
          </form>
        </div>
      </div>

      {/* ── سجل طلبات الشحن ── */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-black">
          <ReceiptText className="h-5 w-5 text-brand-400" />
          طلبات الشحن السابقة
        </h2>
        {topups.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">
            لا توجد طلبات شحن بعد
          </div>
        ) : (
          <div className="space-y-2">
            {topups.map((t) => (
              <div
                key={t.id}
                className="card flex items-center justify-between p-4"
              >
                <div className="flex items-center gap-3">
                  {topupIcon(t.status)}
                  <div>
                    <p className="font-extrabold">{formatMoney(t.amount)}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(t.created_at)}
                    </p>
                    {t.admin_note && (
                      <p className="mt-1 text-xs text-slate-400">
                        ملاحظة: {t.admin_note}
                      </p>
                    )}
                  </div>
                </div>
                <span className={`badge-${t.status}`}>
                  {TOPUP_STATUS_LABELS[t.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── آخر الطلبات ── */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-black">
          <ReceiptText className="h-5 w-5 text-brand-400" />
          آخر طلباتك
        </h2>
        {orders.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">
            لا توجد طلبات بعد — تصفّح المنتجات واطلب الآن
          </div>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="card flex items-center justify-between p-4"
              >
                <div>
                  <p className="font-extrabold">
                    {o.product_name}{" "}
                    <span className="text-xs text-slate-500">
                      ×{o.quantity}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(o.created_at)}
                  </p>
                </div>
                <div className="text-left">
                  <p className="font-black text-brand-300">
                    {formatMoney(o.total)}
                  </p>
                  <span className={`badge-${o.status}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
