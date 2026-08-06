import { useEffect, useState } from "react";
import { Smartphone, LogIn } from "lucide-react";
import { toast } from "sonner";
import { getStoredPhone, setStoredPhone, isValidPhone } from "~/lib/session";

interface PhoneGateProps {
  children: (phone: string) => React.ReactNode;
  title?: string;
  description?: string;
}

/**
 * بوابة رقم الهاتف — تطلب من المستخدم إدخال رقمه قبل استخدام
 * صفحات المحفظة والطلبات وإتمام الشراء (رقم الهاتف = هوية المحفظة)
 */
export function PhoneGate({ children, title, description }: PhoneGateProps) {
  const [phone, setPhone] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = getStoredPhone();
    if (saved) setPhone(saved);
  }, []);

  if (!mounted) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (phone) return <>{children(phone)}</>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim().replace(/\s/g, "");
    if (!isValidPhone(cleaned)) {
      toast.error("أدخل رقم هاتف صحيح (8-15 رقماً)");
      return;
    }
    setStoredPhone(cleaned);
    setPhone(cleaned);
    toast.success("تم حفظ رقم هاتفك ✅");
  };

  return (
    <div className="mx-auto max-w-md animate-slide-up">
      <div className="card p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/15 text-brand-400">
          <Smartphone className="h-8 w-8" />
        </div>
        <h2 className="mb-2 text-xl font-black">{title ?? "أدخل رقم هاتفك"}</h2>
        <p className="mb-6 text-sm text-slate-400">
          {description ??
            "رقم هاتفك هو هوية محفظتك في أذكى متجر — لا حاجة لكلمة مرور"}
        </p>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="tel"
            dir="ltr"
            inputMode="tel"
            placeholder="01xxxxxxxxx"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="input text-center text-lg tracking-wider"
            autoFocus
          />
          <button type="submit" className="btn-primary w-full">
            <LogIn className="h-4 w-4" />
            متابعة
          </button>
        </form>
      </div>
    </div>
  );
}
