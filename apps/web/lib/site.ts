/** Sitenin sabit bilgileri: iletişim ve sosyal medya (taslak › Alınan kararlar; hesap adları uygunluğa göre değişebilir). */
export const site = {
  /** Alan adı (admin editöründe adres ve arama görünümü önizlemesi). */
  host: "patidostu.org",
  email: "iletisim@patidostu.org",
  socialHandle: "@pati_dostu",
  social: [
    { name: "Instagram", href: "https://www.instagram.com/pati_dostu" },
    { name: "X", href: "https://x.com/pati_dostu" },
    { name: "Facebook", href: "https://www.facebook.com/pati_dostu" },
    { name: "YouTube", href: "https://www.youtube.com/@pati_dostu" },
  ],
} as const

/**
 * Veteriner ve barınak dizini menülerde görünsün mü (karar: ilk klinikler eklenene kadar gizli)? `true` yapınca üst
 * menü, mobil menü ve alt bilgideki bağlantılar geri gelir; sayfaların kendisi ("Çok yakında") her durumda açık.
 */
export const SHOW_DIRECTORY: boolean = false

/** Ad soyaddan avatar baş harfleri: "Zeynep Demir" → "ZD" (aktif dilin büyük harf kuralıyla; Türkçede i → İ). */
export function initials(name: string, locale: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts
  return letters
    .map((p) => p?.[0] ?? "")
    .join("")
    .toLocaleUpperCase(locale)
}
