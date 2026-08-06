import { useEffect, useMemo, useState } from "react";
import type { MetaFunction } from "react-router";
import { Link, useNavigate, useParams } from "react-router";
import {
  ShoppingCart,
  Ticket,
  Wallet,
  HandCoins,
  Minus,
  Plus,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "~/lib/api";
import type { Product, CouponCheckResult } from "~/lib/types";
import { CATEGORY_LABELS, formatMoney } from "~/lib/types";
import { PhoneGate } from "~/components/PhoneGate";

export const meta: MetaFunction = () => [{ title: "إتمام الشراء — أذكى متجر" }];

export default function CheckoutPage() {
  const { productId } = useParams();
  return (
    <PhoneGate
      title="أدخل رقم هاتفك لإتمام الشراء"
      description="سيُربط طلبك ومحفظتك بهذا الرقم"
    >
      {(phone) => <CheckoutForm phone={phone} productId={productId!} />}
    </PhoneGate>
  );
}

function CheckoutForm({
  phone,
  productId,
}: {
  phone: string;
  productId: string;
}) {
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [loadError, setLoadError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [playerId, setPlayerId] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "manual">(
    "wallet",
  );
  const [balance, setBalance] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // الكوبون
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<CouponCheckResult | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    api
      .get<{ product: Product }>(`/api/products/${productId}`)
      .then((d) => setProduct(d.product))
      .catch(() => setLoadError("المنتج غير موجود أو لم يعد متوفراً"));

    api
      .get<{ wallet: { balance: number } }>(
        `/api/wallet/${encodeURIComponent(phone)}`,
      )
      .then((d) => setBalance(Number(d.wallet.balance)))
      .catch(() => setBalance(0));
  }, [productId, phone]);

  const subtotal = useMemo(
    () => (product ? Number(product.price) * quantity : 0),
    [product, quantity],
  );
  const discount = coupon?.valid ? (coupon.discount ?? 0) : 0;
  const total = Math.max(0, subtotal - discount);
  const insufficientBalance =
    paymentMethod === "wallet" && balance !== null && balance < total;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCheckingCoupon(true);
    try {
      const result = await api.post<CouponCheckResult>("/api/coupons/check", {
        code: couponCode,
        subtotal,
      });
      setCoupon(result);
      if (result.valid) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch {
      setCoupon(null);
      toast.error("تعذر التحقق من الكوبون");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (product.needs_player_id && !playerId.trim()) {
      toast.error(`أدخل ${product.player_id_label || "معرّف الحساب"}`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>("/api/orders", {
        phone,
        productId: product.id,
        quantity,
        couponCode: coupon?.valid ? couponCode : "",
        paymentMethod,
        playerId,
        notes,
      });
      toast.success(res.message);
      navigate("/orders");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        toast.error(err.message);
        setPaymentMethod("manual");
      } else {
        toast.error(err instanceof Error ? err.message : "فشل إنشاء الطلب");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-rose-400">{loadError}</p>
        <Link to="/" className="btn-primary mt-6">
          <ArrowRight className="h-4 w-4" />
          العودة للمتجر
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-brand-300"
      >
        <ArrowRight className="h-4 w-4" />
        العودة للمتجر
      </Link>

      <div className="grid gap-6 md:grid-cols-5">
        {/* ── ملخص المنتج ── */}
        <div className="card h-fit p-6 md:col-span-2">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-4xl">
            {product.image || "🛍️"}
          </div>
          <span className="mb-2 inline-block rounded-full bg-brand-600/15 px-3 py-0.5 text-xs font-bold text-brand-300">
            {CATEGORY_LABELS[product.category]}
          </span>
          <h1 className="text-xl font-black">{product.name}</h1>
          {product.description && (
            <p className="mt-2 text-sm text-slate-400">{product.description}</p>
          )}
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-2xl font-black text-brand-300">
              {formatMoney(product.price)}
            </span>
            {product.old_price &&
              Number(product.old_price) > Number(product.price) && (
                <s className="text-sm text-slate-500">
                  {formatMoney(product.old_price)}
                </s>
              )}
          </div>
        </div>

        {/* ── نموذج الطلب ── */}
        <form
          onSubmit={submitOrder}
          className="card space-y-5 p-6 md:col-span-3"
        >
          {/* الكمية */}
          <div>
            <label className="label">الكمية</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="btn-secondary !px-3"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-lg font-black">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                className="btn-secondary !px-3"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* معرّف اللاعب */}
          {product.needs_player_id && (
            <div>
              <label className="label">
                {product.player_id_label || "معرّف الحساب"}{" "}
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                placeholder={`أدخل ${product.player_id_label || "معرّف الحساب"}`}
                className="input"
                required
              />
            </div>
          )}

          {/* الكوبون */}
          <div>
            <label className="label">كود الخصم (اختياري)</label>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase());
                  setCoupon(null);
                }}
                placeholder="WELCOME10"
                className="input flex-1"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={checkingCoupon || !couponCode.trim()}
                className="btn-secondary"
              >
                <Ticket className="h-4 w-4" />
                {checkingCoupon ? "…" : "تطبيق"}
              </button>
            </div>
            {coupon?.valid && (
              <p className="mt-2 text-sm font-bold text-emerald-400">
                {coupon.message}
              </p>
            )}
          </div>

          {/* طريقة الدفع */}
          <div>
            <label className="label">طريقة الدفع</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("wallet")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                  paymentMethod === "wallet"
                    ? "border-brand-500 bg-brand-600/15 text-brand-300"
                    : "border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600"
                }`}
              >
                <Wallet className="h-4 w-4" />
                من المحفظة
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("manual")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                  paymentMethod === "manual"
                    ? "border-brand-500 bg-brand-600/15 text-brand-300"
                    : "border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600"
                }`}
              >
                <HandCoins className="h-4 w-4" />
                طلب يدوي
              </button>
            </div>
            {paymentMethod === "wallet" && (
              <p
                className={`mt-2 text-xs font-bold ${
                  insufficientBalance ? "text-rose-400" : "text-slate-400"
                }`}
              >
                رصيدك الحالي: {balance === null ? "…" : formatMoney(balance)}
                {insufficientBalance &&
                  " — غير كافٍ! اشحن محفظتك أو اختر الطلب اليدوي"}
              </p>
            )}
          </div>

          {/* ملاحظات */}
          <div>
            <label className="label">ملاحظات (اختياري)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="أي تفاصيل إضافية للطلب…"
              className="input resize-none"
            />
          </div>

          {/* الملخص */}
          <div className="space-y-2 rounded-xl bg-slate-800/50 p-4 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>المجموع الفرعي</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between font-bold text-emerald-400">
                <span>الخصم ({couponCode})</span>
                <span>−{formatMoney(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-700 pt-2 text-lg font-black">
              <span>الإجمالي</span>
              <span className="text-brand-300">{formatMoney(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={
              submitting || (paymentMethod === "wallet" && insufficientBalance)
            }
            className="btn-primary w-full !py-3 text-base"
          >
            <ShoppingCart className="h-5 w-5" />
            {submitting ? "جارٍ تنفيذ الطلب…" : "تأكيد الطلب"}
          </button>
        </form>
      </div>
    </div>
  );
}
