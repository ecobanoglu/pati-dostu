import { type NextRequest, NextResponse } from "next/server"
import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"
import { API_URL } from "./lib/api"
import { filtersHref, parseFilters } from "./lib/listing-filters"
import { listingHref, parseListingNo } from "./lib/listing-href"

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

/** Yol şablonundaki parametreleri doldurur: ("/[slug]-sahiplendirme/[breed]", { slug, breed }) → adres. */
const fillPath = (template: string, params: Record<string, string | undefined>) =>
  Object.entries(params).reduce((path, [key, value]) => path.replace(`[${key}]`, value ?? ""), template)

/**
 * İlanın kısa adresinden (/ilan/{slug}-{ilanNo}: e-posta, bildirim, QR, eski bağlantılar) asıl adresi:
 * /kedi-sahiplendirme/{slug}-{ilanNo}. Tür adreste olmadığı için API'den okunur. Yayında olmayan ilanda ya da API'ye
 * ulaşılamazsa null — sayfa kendisi karar verir (sahibine önizleme, diğerlerine 404).
 */
async function permalinkRedirect(request: NextRequest): Promise<URL | null> {
  const { pathname } = request.nextUrl
  for (const locale of routing.locales) {
    const base = localizedPath("/listing-link/[slug]", locale).replace("[slug]", "")
    const slug = pathname.startsWith(base) ? pathname.slice(base.length) : ""
    const no = slug && !slug.includes("/") ? parseListingNo(slug) : null
    if (!no) continue
    try {
      const res = await fetch(`${API_URL}/api/v1/listings/${no}?locale=${locale}`, {
        signal: AbortSignal.timeout(3000),
      })
      if (!res.ok) return null
      const href = listingHref((await res.json()) as Parameters<typeof listingHref>[0])
      if (href.pathname === "/listing-link/[slug]") return null
      const url = new URL(request.url)
      url.pathname = fillPath(localizedPath(href.pathname, locale), href.params)
      return url
    } catch {
      return null
    }
  }
  return null
}

/** next-intl'in iç adresi: ırk sayfası (/tr/listings/kedi/…) ama son parça ilan numarasıyla bitiyor. */
const LISTING_REWRITE = /^(\/[a-z]{2}\/)listings(\/[^/]+\/(?:[^/]+-)?\d{6,9})$/

/**
 * İlan detayı ile ırk sayfasının adres biçimi aynıdır (/kedi-sahiplendirme/tekir ↔ /kedi-sahiplendirme/luna-104582);
 * next-intl ikisini de ırk sayfasına yollar. İlan numarasıyla biten adres ilan detayına çevrilir.
 */
function routeListingDetail(response: NextResponse): NextResponse {
  const target = response.headers.get("x-middleware-rewrite")
  if (!target) return response
  const url = new URL(target)
  if (LISTING_REWRITE.test(url.pathname)) {
    url.pathname = url.pathname.replace(LISTING_REWRITE, "$1listing$2")
    response.headers.set("x-middleware-rewrite", url.toString())
  }
  return response
}

/**
 * İlan listesinin eski ya da yinelenen adreslerinin yenisi; yönlendirme gerekmiyorsa null:
 * /ilanlar/kedi/izmir → /izmir-kedi-sahiplendirme, /ilanlar?sehir=izmir → /izmir-sahiplendirme (JavaScript'siz arama
 * formu da buraya gelir), /ilanlar/kedi?tip=kayip → /kedi-sahiplendirme?tip=kayip, /kedi-sahiplendirme?irk=tekir →
 * /kedi-sahiplendirme/tekir. Diğer sorgular (utm_… dahil) korunur.
 */
function adoptionRedirect(request: NextRequest): URL | null {
  const { pathname, searchParams } = request.nextUrl
  for (const locale of routing.locales) {
    const [start = "", end = ""] = localizedPath("/listings/[slug]", locale).split("[slug]")
    if (searchParams.has("irk") && pathname.startsWith(start) && pathname.endsWith(end)) {
      const { breed } = parseFilters(null, Object.fromEntries(searchParams))
      const url = new URL(request.url)
      url.searchParams.delete("irk")
      if (breed) url.pathname = `${pathname}/${breed}`
      return url
    }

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
    for (const key of ["tur", "sehir", "irk"]) url.searchParams.delete(key)
    url.pathname = fillPath(localizedPath(href.pathname, locale), href.params)
    return url
  }
  return null
}

/**
 * Next.js 16 proxy'si:
 * 1. Korumalı sayfaya oturum cookie'si olmadan gelen kullanıcıyı, dönüş adresiyle giriş sayfasına yönlendirir
 *    (/hesabim/ilanlarim → /giris?next=/hesabim/ilanlarim). Yalnızca cookie varlığına bakar; oturumun geçerliliği
 *    ve yetki kontrolü API'dedir (CLAUDE.md › Mimari kuralları).
 * 2. İlan listesinin eski tür / şehir adreslerini sahiplendirme sayfalarına, ilanın kısa adresini (/ilan/…) asıl
 *    adresine kalıcı (308) yönlendirir.
 * 3. next-intl: URL'den dili belirler, çevrilmiş adresleri doğru sayfaya yönlendirir, gereksiz /tr önekini kaldırır;
 *    ilan numarasıyla biten adresler ilan detayına gider.
 */
export default async function proxy(request: NextRequest) {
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

  const moved = adoptionRedirect(request) ?? (await permalinkRedirect(request))
  if (moved) return NextResponse.redirect(moved, 308)

  return routeListingDetail(intl(request))
}

export const config = {
  // api, _next, _vercel ve nokta içeren (dosya) yollar hariç her şey
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}
