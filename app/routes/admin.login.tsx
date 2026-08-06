import { useState } from "react";
import type { MetaFunction } from "react-router";
import { useNavigate, Link } from "react-router";
import { ShieldCheck, Lock, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { api } from "~/lib/api";
import { setAdminToken } from "~/lib/admin";

export const meta: MetaFunction = () => [{ title: "دخول الأدمن — أذكى متجر" }];

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    try {
      const res = await api.post<{ token: string }>("/api/admin/login", {
        password,
      });
      setAdminToken(res.token);
      toast.success("تم تسجيل الدخول بنجاح ✅");
      navigate("/admin");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md animate-slide-up p-8">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-brand-300"
        >
          <ArrowRight className="h-4 w-4" />
          العودة للمتجر
        </Link>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/15 text-brand-400">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black">لوحة تحكم الأدمن</h1>
          <p className="mt-2 text-sm text-slate-400">
            أدخل كلمة المرور للوصول إلى لوحة التحكم
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة المرور"
              className="input !pr-10"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "جارٍ التحقق…" : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
