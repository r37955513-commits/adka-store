/**
 * إدارة هوية المستخدم (رقم الهاتف) في المتصفح
 * رقم الهاتف هو مفتاح المحفظة في قاعدة البيانات
 */

const PHONE_KEY = "adka_phone";

export function getStoredPhone(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(PHONE_KEY) || "";
}

export function setStoredPhone(phone: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PHONE_KEY, phone.trim());
}

export function clearStoredPhone(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PHONE_KEY);
}

/** تحقق مبسّط من صيغة رقم الهاتف (8-15 رقم) */
export function isValidPhone(phone: string): boolean {
  return /^\+?\d{8,15}$/.test(phone.trim());
}
