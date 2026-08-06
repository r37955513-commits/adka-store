import { Link } from "react-router";
import { BadgePercent, ShoppingCart } from "lucide-react";
import type { Product } from "~/lib/types";
import { formatMoney, formatUsd } from "~/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const hasDiscount =
    product.old_price !== null && Number(product.old_price) > Number(product.price);

  return (
    <Link
      to={`/checkout/${product.id}`}
      className="card group relative flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-600/50 hover:shadow-xl hover:shadow-brand-600/10"
    >
      {product.badge && (
        <span className="absolute -top-2.5 right-4 z-10 rounded-full bg-gradient-to-l from-amber-500 to-orange-500 px-3 py-0.5 text-xs font-black text-white shadow-lg">
          {product.badge}
        </span>
      )}

      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-4xl transition-transform duration-300 group-hover:scale-110">
        {product.image || "🛍️"}
      </div>

      <h3 className="mb-1 font-extrabold leading-snug">{product.name}</h3>
      {product.description && (
        <p className="mb-3 line-clamp-2 text-xs text-slate-400">
          {product.description}
        </p>
      )}

      <div className="mt-auto flex items-end justify-between border-t border-slate-800 pt-3">
        <div>
          {hasDiscount && (
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <BadgePercent className="h-3.5 w-3.5 text-emerald-400" />
              <s>{formatMoney(product.old_price!)}</s>
            </div>
          )}
          <div className="text-lg font-black text-brand-300">
            {formatMoney(product.price)}
          </div>
          {product.usd_price !== null && (
            <div className="mt-0.5 text-xs font-bold text-emerald-400" dir="ltr">
              ≈ {formatUsd(product.usd_price)}
            </div>
          )}
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600/15 text-brand-400 transition group-hover:bg-brand-600 group-hover:text-white">
          <ShoppingCart className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
