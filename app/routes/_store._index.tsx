import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { MetaFunction } from "react-router";
import {
  CircleDollarSign,
  CreditCard,
  Gamepad2,
  Gift,
  Globe2,
  Headset,
  Landmark,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { api } from "~/lib/api";
import type { Category, Product } from "~/lib/types";
import { CATEGORY_LABELS } from "~/lib/types";
import { ProductCard } from "~/components/ProductCard";

export const meta: MetaFunction = () => [
  { title: "أذكى متجر — خدمات رقمية فورية" },
  {
    name: "description",
    content:
      "شحن ألعاب، حسابات تواصل، بطاقات فيزا وأرقام دولية بأسعار واضحة بالجنيه السوداني والدولار.",
  },
];

const CATEGORY_ICONS: Record<Category, typeof Gamepad2> = {
  games: Gamepad2,
  apps: Globe2,
  cards: CreditCard,
  social: TrendingUp,
};

const FEATURES = [
  { icon: Zap, title: "تنفيذ فوري", desc: "تجهيز الطلبات بأسرع وقت ممكن" },
  { icon: Wallet, title: "محفظة ذكية", desc: "اشحن رصيدك وادفع بضغطة واحدة" },
  { icon: ShieldCheck, title: "دفع آمن", desc: "طلبات مسجلة وحالات واضحة" },
  { icon: Headset, title: "دعم مستمر", desc: "تواصل مباشر عبر واتساب" },
];

const LOCAL_PAYMENTS = ["بنكك", "أوكاش", "فوري"];
const DIGITAL_PAYMENTS = ["Binance Pay", "USDT (TRC20)", "Bybit", "OKX"];

export default function HomePage() {
  const [grouped, setGrouped] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get<{ grouped: Record<string, Product[]> }>("/api/products")
      .then((data) => setGrouped(data.grouped))
      .catch((reason) =>
        setError(
          reason instanceof Error
            ? reason.message
            : "تعذر تحميل المنتجات. حاول تحديث الصفحة.",
        ),
      )
      .finally(() => setLoading(false));
  }, [reloadKey]);

  const categories = Object.keys(CATEGORY_LABELS) as Category[];

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl border border-brand-800/40 bg-gradient-to-bl from-brand-950 via-slate-900 to-slate-950 px-6 py-14 text-center sm:py-20">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-600/20 blur-3xl" />
        <h1 className="animate-slide-up text-3xl font-black leading-relaxed sm:text-5xl">
          أذكى <span className="bg-gradient-to-l from-brand-300 to-brand-500 bg-clip-text text-transparent">متجر</span>{" "}
          للخدمات الرقمية ⚡
        </h1>
        <p className="mx-auto mt-4 max-w-2xl animate-slide-up text-sm text-slate-400 sm:text-base">
          شحن الألعاب، حسابات التواصل، البطاقات الرقمية والأرقام الدولية — بأسعار
          واضحة بالجنيه السوداني وما يعادلها بالدولار.
        </p>
        <div className="mt-8 flex animate-slide-up flex-wrap items-center justify-center gap-3">
          <a href="#categories" className="btn-primary">تصفّح المنتجات</a>
          <Link to="/wallet" className="btn-secondary">
            <Wallet className="h-4 w-4" />
            اشحن محفظتك
          </Link>
          <a
            href="https://wa.me/447441922326"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            <MessageCircle className="h-4 w-4 text-emerald-400" />
            تواصل عبر واتساب
          </a>
        </div>
      </section>

      <section className="card border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <CircleDollarSign className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <h2 className="font-black text-amber-300">ملاحظة الأسعار</h2>
            <p className="mt-1 text-sm leading-7 text-slate-300">
              القائمة المعروضة هي الأسعار التي زوّدتنا بها بتاريخ الخميس 10 يوليو 2025.
              السعر بالجنيه السوداني وبجانبه القيمة التقريبية بالدولار، وقد يتغير السعر
              قليلًا حسب حركة السوق اليومية.
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card flex items-start gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600/15 text-brand-400">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold">{title}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="categories" className="space-y-10 scroll-mt-24">
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="card h-56 animate-pulse-soft p-5">
                <div className="mb-4 h-16 w-16 rounded-2xl bg-slate-800" />
                <div className="mb-2 h-4 w-3/4 rounded bg-slate-800" />
                <div className="h-3 w-1/2 rounded bg-slate-800" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="card border-rose-500/30 p-8 text-center">
            <p className="text-rose-400">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="btn-secondary mt-5"
            >
              <RefreshCw className="h-4 w-4" />
              إعادة المحاولة
            </button>
          </div>
        )}

        {!loading && !error && categories.map((category) => {
          const items = grouped[category];
          if (!items?.length) return null;
          const Icon = CATEGORY_ICONS[category];
          return (
            <div key={category} className="animate-fade-in">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600/15 text-brand-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-xl font-black">{CATEGORY_LABELS[category]}</h2>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-400">
                  {items.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <Landmark className="h-5 w-5 text-brand-400" />
            بيع وشراء USDT
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-4 py-3">
              <span className="font-bold text-emerald-300">نشتري منك</span>
              <strong>5,400 ج.س لكل 1 USDT</strong>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-rose-500/10 px-4 py-3">
              <span className="font-bold text-rose-300">نبيع لك</span>
              <strong>5,900 ج.س لكل 1 USDT</strong>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <Gift className="h-5 w-5 text-brand-400" />
            طرق الدفع المتاحة
          </h2>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="mb-2 font-bold text-slate-300">محليًا</p>
              <div className="flex flex-wrap gap-2">
                {LOCAL_PAYMENTS.map((method) => (
                  <span key={method} className="rounded-full bg-slate-800 px-3 py-1.5 font-bold text-slate-300">{method}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 font-bold text-slate-300">رقميًا</p>
              <div className="flex flex-wrap gap-2" dir="ltr">
                {DIGITAL_PAYMENTS.map((method) => (
                  <span key={method} className="rounded-full bg-slate-800 px-3 py-1.5 font-bold text-slate-300">{method}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
