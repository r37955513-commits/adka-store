/**
 * عميل API الخاص بلوحة الأدمن — يضيف توكن المصادقة تلقائياً
 */

const TOKEN_KEY = "adka_admin_token";

export function getAdminToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setAdminToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

export class AdminApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function adminApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAdminToken()}`,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    clearAdminToken();
    if (
      typeof window !== "undefined" &&
      window.location.pathname !== "/admin/login"
    ) {
      window.location.href = "/admin/login";
    }
    throw new AdminApiError(
      401,
      data.error || "انتهت الجلسة — سجّل الدخول مجدداً",
    );
  }
  if (!res.ok) {
    throw new AdminApiError(res.status, data.error || "حدث خطأ في الخادم");
  }
  return data as T;
}
