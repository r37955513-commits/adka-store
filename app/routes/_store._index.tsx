import { useEffect, useState } from "react";
import type { MetaFunction } from "react-router";
import {
  Gamepad2,
  Smartphone,
  Gift,
  TrendingUp,
  Zap,
  ShieldCheck,
  Wallet,
  Headset,
} from "lucide-react";
import { api } from "~/lib/api";
import type { Product, Category } from "~/lib/types";
import { CATEGORY_LABELS } from "~/lib/types";
import { ProductCard } from "~/components/ProductCard";

export const meta: MetaFunction = () => [
  { title: "أذكى متجر — خدمات رقمية فورية" },
  {
    name: "description",
    content:
      "شحن ألعاب، بطاقات هدايا، اشتراكات وسوشيال ميديا بأفضل الأسعار مع محفظة رقمية ذكية",
  },
];

const CATEGORY_ICONS: Record<Category, typeof Gamepad2> = {
  games: Gamepad2,
  apps: Smartphone,
  cards: Gift,
  social: TrendingUp,
};

const FEATURES = [
  { icon: Zap, title: "تنفيذ فوري", desc: "طلباتك تُنفذ بسرعة قياسية" },
  { icon: Wallet, title: "محفظة ذكية", desc: "اشحن رصيدك وادفع بضغطة واحدة" },
  { icon: ShieldCheck, title: "دفع آمن", desc: "معاملات محمية وموثوقة" },
  { icon: Headset, title: "دعم مستمر", desc: "فريق دعم جاهز لمساعدتك" },
];

export default function HomePage() {
  const [grouped, setGrouped] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<{ grouped: Record<string, Product[]> }>("/api/products")
      .then((data) => setGrouped(data.grouped))
      .catch(() =>
        setError("تعذر تحميل المنتجات — تأكد من تشغيل الخادم وقاعدة البيانات"),
      )
      .finally(() => setLoading(false));
  }, []);

  const categories = Object.keys(CATEGORY_LABELS) as Category[];

  return (
    <div className="space-y-14">
      {/* ── البطل (Hero) ── */}
      <section className="relative overflow-hidden rounded-3xl border border-brand-800/40 bg-gradient-to-bl from-brand-950 via-slate-900 to-slate-950 px-6 py-14 text-center sm:py-20">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-600/20 blur-3xl" />
        <h1 className="animate-slide-up text-3xl font-black leading-relaxed sm:text-5xl">
          أذكى{" "}
          <span className="bg-gradient-to-l from-brand-300 to-brand-500 bg-clip-text text-transparent">
            متجر
          </span>{" "}
          للخدمات الرقمية ⚡
        </h1>
        <p className="mx-auto mt-4 max-w-xl animate-slide-up text-sm text-slate-400 sm:text-base">
          شحن ألعاب، بطاقات هدايا، اشتراكات منصات، وخدمات سوشيال ميديا — كل ما
          تحتاجه في مكان واحد وبضغطة واحدة من محفظتك
        </p>
        <div className="mt-8 flex animate-slide-up flex-wrap items-center justify-center gap-3">
          <a href="#categories" className="btn-primary">
            تصفّح المنتجات
          </a>
          <a href="/wallet" className="btn-secondary">
            <Wallet className="h-4 w-4" />
            اشحن محفظتك
          </a>
        </div>
      </section>

      {/* ── المزايا ── */}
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

      {/* ── المنتجات حسب الفئات ── */}
      <section id="categories" className="space-y-10 scroll-mt-24">
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card h-52 animate-pulse-soft p-5">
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
          </div>
        )}

        {!loading &&
          !error &&
          categories.map((cat) => {
            const items = grouped[cat];
            if (!items?.length) return null;
            const Icon = CATEGORY_ICONS[cat];
            return (
              <div key={cat} className="animate-fade-in">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600/15 text-brand-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-xl font-black">{CATEGORY_LABELS[cat]}</h2>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-400">
                    {items.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            );
          })}
      </section>
    </div>
  );
}
