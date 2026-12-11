/** "+905321234567" → "0532 123 45 67" (Türkiye cep numarası; başka biçimde olduğu gibi döner). */
export function formatPhone(e164: string): string {
  const d = e164.replace(/\D/g, "").replace(/^90/, "")
  return d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : e164
}
