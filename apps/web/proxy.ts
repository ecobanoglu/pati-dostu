import { type NextRequest, NextResponse } from "next/server"
import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"
import { filtersHref, parseFilters } from "./lib/listing-filters"

const intl = createMiddleware(routing)

/** Better Auth oturum cookie'si (cookiePrefix "pati-dostu"; HTTPS'te __Secure- önekiyle). */
const SESSION_COOKIES = ["pati-dostu.session_token", "__Secure-pati-dostu.session_token"]

/** Giriş gerektiren bölümler (iç yollar; alt sayfaları da kapsar). */
const PROTECTED = ["/account", "/organization", "/post-listing", "/community/ask"] as const

/** Admin paneli: tüm dillerde /admin önekiyle başlar (alt adresler çevrilse de önek aynı). */
const ADMIN_PATH = /^(\/[a-z]{2})?\/admin(\/|$)/

/** Dil öneki: Türkçe öneksiz, diğerleri /en gibi. */
const prefix = (locale: string) => (locale === routing.defaultLocale ? "" : `/${locale}`)

/** Bir iç yolun dildeki kullanıcı adresi: ("/account", "tr") → "/hesabim", ("/account", "en") → "/en/account". */
function localizedPath(internal: keyof typeof routing.pathnames, locale: string): string {
  const entry = routing.pathnames[internal] as string | Record<string, string>
  return prefix(locale) + (typeof entry === "string" ? entry : (entry[locale] ?? internal))
}

/** Korumalı adreslerin her açık dildeki karşılığı (ör. /hesabim, /kurum, /ilan-ver, /en/account …). */
const protectedPaths = routing.locales.flatMap((locale) => PROTECTED.map((p) => localizedPath(p, locale)))

/**
 * İlan listesinin eski ya da yinelenen adreslerinin yenisi; yönlendirme gerekmiyorsa null:
 * /ilanlar/kedi/izmir → /izmir-kedi-sahiplendirme, /ilanlar?sehir=izmir → /izmir-sahiplendirme (JavaScript'siz arama
 * formu da buraya gelir), /ilanlar/kedi?tip=kayip → /kedi-sahiplendirme?tip=kayip. Diğer sorgular (utm_… dahil) korunur.
 */
function adoptionRedirect(request: NextRequest): URL | null {
  const { pathname, searchParams } = request.nextUrl
  for (const locale of routing.locales) {
    const base = localizedPath("/listings", locale)
    if (pathname !== base && !pathname.startsWith(`${base}/`)) continue
    const parts = pathname.slice(base.length).split("/").filter(Boolean)
    if (parts.length > 2) return null
    const search = Object.fromEntries(searchParams)
    if (parts[0]) search.tur = parts[0]
    if (parts[1]) search.sehir = parts[1]
    const href = filtersHref(parseFilters(null, search))
    if (href.pathname === "/listings") return null
    const url = new URL(request.url)
    url.searchParams.delete("tur")
    url.searchParams.delete("sehir")
    url.pathname = localizedPath(href.pathname, locale).replace("[slug]", href.params.slug)
    return url
  }
  return null
}

/**
 * Next.js 16 proxy'si:
 * 1. Korumalı sayfaya oturum cookie'si olmadan gelen kullanıcıyı, dönüş adresiyle giriş sayfasına yönlendirir
 *    (/hesabim/ilanlarim → /giris?next=/hesabim/ilanlarim). Yalnızca cookie varlığına bakar; oturumun geçerliliği
 *    ve yetki kontrolü API'dedir (CLAUDE.md › Mimari kuralları).
 * 2. İlan listesinin eski tür / şehir adreslerini sahiplendirme sayfalarına kalıcı (308) yönlendirir.
 * 3. next-intl: URL'den dili belirler, çevrilmiş adresleri doğru sayfaya yönlendirir, gereksiz /tr önekini kaldırır.
 */
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isProtected =
    ADMIN_PATH.test(pathname) || protectedPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name))

  if (isProtected && !hasSession) {
    const locale = routing.locales.find((l) => l !== routing.defaultLocale && pathname.startsWith(`/${l}/`))
    const signIn = new URL(localizedPath("/sign-in", locale ?? routing.defaultLocale), request.url)
    signIn.searchParams.set("next", pathname + search)
    return NextResponse.redirect(signIn)
  }

  const moved = adoptionRedirect(request)
  if (moved) return NextResponse.redirect(moved, 308)

  return intl(request)
}

export const config = {
  // api, _next, _vercel ve nokta içeren (dosya) yollar hariç her şey
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}
