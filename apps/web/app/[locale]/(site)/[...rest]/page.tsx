import { notFound } from "next/navigation"

/**
 * 404 rotası anında geçiş (instant navigation) garantisi vermez: tanımı gereği `notFound()` fırlattığı için Next'in
 * geliştirme modundaki doğrulaması bu sayfayı ön işleyemez ve hata kutusunda uyarı gösterirdi.
 */
export const instant = false

/** Eşleşmeyen her adres: site düzeni içinde 404 sayfası (`(site)/not-found.tsx`). */
export default function CatchAllPage() {
  notFound()
}
