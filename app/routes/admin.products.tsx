import { useCallback, useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import { Package, Plus, RefreshCw, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "~/lib/admin";
import {
  CATEGORY_LABELS,
  formatMoney,
  type Category,
  type Product,
} from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "المنتجات — لوحة الأدمن" }];

const emptyForm = {
  name: "",
  category: "games" as Category,
  price: "",
  oldPrice: "",
  description: "",
  image: "🛍️",
  badge: "",
  needsPlayerId: false,
  playerIdLabel: "معرّف اللاعب",
  active: true,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi<{ products: Product[] }>("/api/admin/products");
      setProducts(data.products);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تحميل المنتجات");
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

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name,
      category: product.category,
      price: String(Number(product.price)),
      oldPrice: product.old_price === null ? "" : String(Number(product.old_price)),
      description: product.description || "",
      image: product.image || "🛍️",
      badge: product.badge || "",
      needsPlayerId: product.needs_player_id,
      playerIdLabel: product.player_id_label || "معرّف اللاعب",
      active: product.active,
    });
    setFormOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      oldPrice: form.oldPrice === "" ? null : Number(form.oldPrice),
      description: form.description,
      image: form.image || "🛍️",
      badge: form.badge,
      needsPlayerId: form.needsPlayerId,
      playerIdLabel: form.playerIdLabel,
      active: form.active,
    };

    try {
      if (editing) {
        await adminApi(`/api/admin/products/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("تم تحديث المنتج ✅");
      } else {
        await adminApi("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("تم إنشاء المنتج ✅");
      }
      setFormOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ المنتج");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product: Product) => {
    if (!confirm(`حذف المنتج «${product.name}» نهائيًا؟`)) return;
    try {
      await adminApi(`/api/admin/products/${product.id}`, { method: "DELETE" });
      toast.success("تم حذف المنتج");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل حذف المنتج");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Package className="h-6 w-6 text-brand-400" />
          إدارة المنتجات
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-sm text-slate-400">
            {products.length}
          </span>
        </h1>
        <div className="flex gap-2">
          <button onClick={refresh} className="btn-secondary !px-3 !py-2 text-xs">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button onClick={openCreate} className="btn-primary !px-4 !py-2 text-sm">
            <Plus className="h-4 w-4" />
            منتج جديد
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card h-44 animate-pulse-soft" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          لا توجد منتجات — أضف أول منتج إلى المتجر
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-2xl">
                    {product.image || "🛍️"}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-black">{product.name}</h2>
                    <p className="text-xs text-slate-400">
                      {CATEGORY_LABELS[product.category]}
                    </p>
                  </div>
                </div>
                <span className={product.active ? "badge-completed" : "badge-cancelled"}>
                  {product.active ? "نشط" : "موقوف"}
                </span>
              </div>

              <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-400">
                {product.description || "لا يوجد وصف"}
              </p>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  {product.old_price !== null && Number(product.old_price) > Number(product.price) && (
                    <s className="block text-xs text-slate-500">
                      {formatMoney(product.old_price)}
                    </s>
                  )}
                  <strong className="text-brand-300">{formatMoney(product.price)}</strong>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(product)}
                    className="btn-secondary !px-3 !py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    تعديل
                  </button>
                  <button
                    onClick={() => remove(product)}
                    className="btn-danger !px-3 !py-1.5 text-xs"
                    aria-label={`حذف ${product.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={save}
            className="card max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">
                {editing ? `تعديل ${editing.name}` : "منتج جديد"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">اسم المنتج</label>
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">الفئة</label>
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value as Category })
                  }
                  className="input"
                >
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">الأيقونة أو رابط الصورة</label>
                <input
                  value={form.image}
                  onChange={(event) => setForm({ ...form, image: event.target.value })}
                  className="input"
                  placeholder="🎮"
                />
              </div>
              <div>
                <label className="label">السعر</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">السعر القديم (اختياري)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.oldPrice}
                  onChange={(event) => setForm({ ...form, oldPrice: event.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">شارة العرض</label>
                <input
                  value={form.badge}
                  onChange={(event) => setForm({ ...form, badge: event.target.value })}
                  className="input"
                  placeholder="الأكثر طلبًا"
                />
              </div>
              <div>
                <label className="label">اسم حقل المعرّف</label>
                <input
                  value={form.playerIdLabel}
                  onChange={(event) =>
                    setForm({ ...form, playerIdLabel: event.target.value })
                  }
                  className="input"
                  disabled={!form.needsPlayerId}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">الوصف</label>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  className="input min-h-24 resize-y"
                  maxLength={500}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 rounded-xl bg-slate-800/60 p-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.needsPlayerId}
                  onChange={(event) =>
                    setForm({ ...form, needsPlayerId: event.target.checked })
                  }
                />
                يحتاج معرّف لاعب/حساب
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm({ ...form, active: event.target.checked })}
                />
                المنتج نشط
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="btn-secondary"
              >
                إلغاء
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "إضافة المنتج"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
