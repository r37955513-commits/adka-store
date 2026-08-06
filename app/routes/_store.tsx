import { Outlet } from "react-router";
import { MessageCircle } from "lucide-react";
import { Header } from "~/components/Header";

export default function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 px-4 py-7 text-center text-sm text-slate-500">
        <p>⚡ أذكى متجر — خدمات رقمية فورية بأفضل الأسعار</p>
        <p className="mt-1 text-xs">
          بنكك • أوكاش • فوري • Binance Pay • USDT • Bybit • OKX
        </p>
        <a
          href="https://wa.me/447441922326"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 font-bold text-emerald-400 hover:text-emerald-300"
        >
          <MessageCircle className="h-4 w-4" />
          004447441922326
        </a>
      </footer>
    </div>
  );
}
