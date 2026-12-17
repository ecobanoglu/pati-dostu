/** İstemcinin IP adresi (Vercel ya da vekil arkasında `x-forwarded-for` başlığının ilk değeri). */
export function clientIp(headers: Record<string, string | string[] | undefined>, fallback?: string): string {
  const forwarded = headers["x-forwarded-for"]
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim()
  return first || fallback || "unknown"
}
