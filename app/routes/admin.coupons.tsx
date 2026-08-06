import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { Ticket, Plus, RefreshCw, Trash2, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "~/lib/admin";
import type { Coupon } from "~/lib/types";
import { formatMoney, formatDate } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "الكوبونات — لوحة الأدمن" }];

const emptyForm = {
  code: "",
  type: "percentage" as "percentage" | "fixed",
  value: "",
  minOrder: "0",
  expiresAt: "",
  usageLimit: "",
  active: true,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi<{ coupons: Coupon[] }>("/api/admin/coupons");
      setCoupons(data.coupons);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تحميل الكوبونات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setEditing(c);
    setForm({
      code: c.code,
      type: c.type,
      value: String(Number(c.value)),
      minOrder: String(Number(c.min_order)),
      expiresAt: c.expires_at ? c.expires_at.slice(0, 10) : "",
      usageLimit: c.usage_limit === null ? "" : String(c.usage_limit),
      active: c.active,
    });
    setFormOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      code: form.code,
      type: form.type,
      value: Number(form.value),
      minOrder: Number(form.minOrder) || 0,
      expiresAt: form.expiresAt || null,
      usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      active: form.active,
    };
    try {
      if (editing) {
        await adminApi(`/api/admin/coupons/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("تم تحديث الكوبون ✅");
      } else {
        await adminApi("/api/admin/coupons", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("تم إنشاء الكوبون ✅");
      }
      setFormOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ الكوبون");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Coupon) => {
    if (!confirm(`حذف الكوبون ${c.code} نهائياً؟`)) return;
    try {
      await adminApi(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
      toast.success("تم حذف الكوبون");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل حذف الكوبون");
    }
  };

  const couponStatus = (c: Coupon) => {
    if (!c.active) return { label: "موقوف", cls: "badge-cancelled" };
    if (c.expires_at && new Date(c.expires_at) < new Date())
      return { label: "منتهي", cls: "badge-cancelled" };
    if (c.usage_limit !== null && c.used_count >= c.usage_limit)
      return { label: "مستنفد", cls: "badge-cancelled" };
    return { label: "نشط", cls: "badge-completed" };
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Ticket className="h-6 w-6 text-brand-400" />
          إدارة الكوبونات
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-sm text-slate-400">
            {coupons.length}
          </span>
        </h1>
        <div className="flex gap-2">
          <button
            onClick={refresh}
            className="btn-secondary !px-3 !py-2 text-xs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={openCreate}
            className="btn-primary !px-4 !py-2 text-sm"
          >
            <Plus className="h-4 w-4" />
            كوبون جديد
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse-soft" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          لا توجد كوبونات — أنشئ أول كوبون خصم
        </div>
      ) : (
        <div className="space-y-2">
          {coupons.map((c) => {
            const st = couponStatus(c);
            return (
              <div
                key={c.id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      className="rounded-lg bg-slate-800 px-3 py-1 font-mono text-sm font-black text-brand-300"
                    >
                      {c.code}
                    </span>
                    <span className={st.cls}>{st.label}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>
                      {c.type === "percentage"
                        ? `خصم ${Number(c.value)}%`
                        : `خصم ${formatMoney(Number(c.value))}`}
                    </span>
                    <span>الحد الأدنى: {formatMoney(Number(c.min_order))}</span>
                    <span>
                      الاستخدام: {c.used_count}
                      {c.usage_limit !== null ? ` / ${c.usage_limit}` : " / ∞"}
                    </span>
                    {c.expires_at && (
                      <span>ينتهي: {formatDate(c.expires_at)}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    className="btn-secondary !px-3 !py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    تعديل
                  </button>
                  <button
                    onClick={() => remove(c)}
                    className="btn-danger !px-3 !py-1.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* نافذة إنشاء/تعديل */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={save}
            className="card max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">
                {editing ? `تعديل ${editing.code}` : "كوبون جديد"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="label">كود الكوبون</label>
              <input
                dir="ltr"
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="SALE25"
                className="input font-mono"
                disabled={!!editing}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">نوع الخصم</label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value as "percentage" | "fixed",
                    })
                  }
                  className="input"
                  disabled={!!editing}
                >
                  <option value="percentage">نسبة مئوية %</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </div>
              <div>
                <label className="label">
                  {form.type === "percentage" ? "النسبة %" : "المبلغ"}
                </label>
                <input
                  type="number"
                  min="1"
                  max={form.type === "percentage" ? 100 : undefined}
                  step="0.01"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">الحد الأدنى للطلب</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.minOrder}
                  onChange={(e) =>
                    setForm({ ...form, minOrder: e.target.value })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="label">حد الاستخدام (فارغ = بلا حد)</label>
                <input
                  type="number"
                  min="1"
                  value={form.usageLimit}
                  onChange={(e) =>
                    setForm({ ...form, usageLimit: e.target.value })
                  }
                  className="input"
                  placeholder="∞"
                />
              </div>
            </div>

            <div>
              <label className="label">
                تاريخ الانتهاء (فارغ = بلا انتهاء)
              </label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) =>
                  setForm({ ...form, expiresAt: e.target.value })
                }
                className="input"
              />
            </div>

            {editing && (
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: e.target.checked })
                  }
                  className="h-4 w-4 accent-brand-500"
                />
                الكوبون نشط
              </label>
            )}

            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full"
            >
              {saving
                ? "جارٍ الحفظ…"
                : editing
                  ? "حفظ التعديلات"
                  : "إنشاء الكوبون"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
