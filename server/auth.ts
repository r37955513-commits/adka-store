import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function configuredSecret(): string | null {
  const value = process.env.ADMIN_SESSION_SECRET?.trim();
  if (value) return value;
  return process.env.NODE_ENV === "production" ? null : "adka-dev-secret-change-me";
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) return process.env.NODE_ENV !== "production" && password === "admin123";
  try {
    return timingSafeEqual(Buffer.from(password), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function createAdminToken(): string {
  const secret = configuredSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET غير مضبوط");
  const payload = `admin.${Date.now()}`;
  const sig = createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string): boolean {
  const secret = configuredSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, ts, sig] = parts;
  if (role !== "admin") return false;
  const issuedAt = Number(ts);
  if (Number.isNaN(issuedAt) || Date.now() - issuedAt > TOKEN_TTL_MS) return false;
  const expected = createHmac("sha256", secret)
    .update(`${role}.${ts}`)
    .digest("hex");
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function extractToken(header: string | undefined): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}
