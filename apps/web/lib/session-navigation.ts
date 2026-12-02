import { getPathname } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"

/**
 * Oturum değiştikten sonra (giriş, çıkış, hesap silme) hedefe **tam sayfa yüklemesiyle** gider; hedef yoksa aktif
 * dilde anasayfa. Neden istemci yönlendirmesi değil: `router.replace()` ardından gelen `router.refresh()` geçişi
 * iptal edip mevcut sayfada bırakıyordu (giriş sonrası `/giris`'te kalma). Tam yükleme ayrıca üst menüyü, favori ve
 * okunmamış sayısı depolarını yeni oturumla sıfırdan kurar.
 */
export function navigateAfterSessionChange(locale: Locale, target?: string | null): void {
  window.location.assign(target ?? getPathname({ href: "/", locale }))
}
