import { Calendar, Eye, MapPin, Pencil } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Fragment } from "react"

import { ReportButton } from "@/components/dialog/report-dialog"
import { ViewTracker } from "@/components/tracking/view-tracker"
import { ListingTypeBadge } from "@/components/listing/listing-type-badge"
import { getPathname, Link, permanentRedirect } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { API_URL } from "@/lib/api"
import { getListing, getSimilarListings, type ListingDetailData } from "@/lib/listings"
import { apiServer } from "@/lib/server-api"
import { defaultTemplate, shareImagePath } from "@/lib/share-image"
import { getCurrentUser } from "@/lib/session"
import { getBreeds, getSpecies } from "@/lib/dictionary"
import { emptyFilters, filtersHref, shortBreedName } from "@/lib/listing-filters"
import { listingHref, parseListingNo } from "@/lib/listing-href"
import { localizedUrl, pageAlternates, SITE_URL } from "@/lib/seo"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbLd, plainText, publisherLd } from "@/lib/structured-data"

import { ContactCard, ContactCardCompact, type ContactProps } from "./contact-card"
import { Gallery } from "./gallery"
import { Comments, type CommentPage } from "./comments"
import { ListingDescription } from "./listing-description"
import { ListingShare } from "./listing-share"
import { FeaturesTable, FeatureTiles, SafeAdoptionNote } from "./listing-features"
import { MobileActionBar, MobileTopBar } from "./mobile-bars"
import { SimilarListingsAside, SimilarListingsStrip } from "./similar-listings"

/** Sekme başlığı ve paylaşım önizlemesi: ilan başlığı, açıklamanın ilk ~160 karakteri ve ilanın paylaşım görseli. */
export async function listingDetailMetadata(slug: string): Promise<Metadata> {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("ListingDetail")
  const no = parseListingNo(slug)
  const listing = no ? await getListing(no, locale) : null
  if (!listing) return { title: t("pageTitle"), robots: { index: false } }

  const title = listing.title ?? t("pageTitle")
  const text = (listing.description ?? "").replace(/\s+/g, " ").trim()
  const description = text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text
  // Paylaşım önizlemesi: ilanın paylaşım görseli (kayıp/bulunanda Afiş, diğerlerinde Klasik; 1080×1080).
  const image = shareImagePath(listing.listingNo, { template: defaultTemplate(listing.type), format: "post", locale })
  return {
    title,
    description,
    openGraph: { title, description, type: "article", images: [{ url: image, width: 1080, height: 1080 }] },
    alternates: await pageAlternates(listingHref(listing)),
  }
}

/**
 * Yayındaki ilanı (herkese açık, önbellekli) ya da — yayında değilse — sahibine/admin'e önizlemesini getirir.
 * Önizleme oturumla (cookie) ve önbelleksiz okunur.
 */
async function loadListing(no: number, locale: Locale, signedIn: boolean) {
  const live = await getListing(no, locale)
  if (live) return { listing: live, preview: false }
  if (!signedIn) return null
  const own = await apiServer<ListingDetailData>(`/listings/${no}?locale=${locale}`)
  return own ? { listing: own, preview: true } : null
}

/**
 * Yayındaki ilanın ilk yorum sayfası: önbelleksiz (yeni yorum hemen görünsün; detay zaten oturuma bakan dinamik
 * kısımda). Hata olursa yorumsuz devam edilir.
 */
async function loadComments(no: number): Promise<CommentPage> {
  try {
    const res = await fetch(`${API_URL}/api/v1/listings/${no}/comments?limit=10`, { cache: "no-store" })
    if (res.ok) return (await res.json()) as CommentPage
  } catch {
    // API'ye ulaşılamadı: yorumlar boş görünür.
  }
  return { items: [], total: 0, nextCursor: null }
}

/**
 * İlan detay sayfası (tasarım: 03-ilan-detay, 19-mobil-ilan-detay). Masaüstü üç sütun: başlık + galeri + açıklama ·
 * özellikler · ilan sahibi + benzer ilanlar. Mobilde sayfanın kendi üst çubuğu, kaydırmalı galeri, özellik
 * kutucukları ve altta sabit "Mesaj gönder". Yalnızca yayındaki ilan görünür (sahibi ve admin önizleyebilir);
 * eski/yanlış slug ya da tür (`species` yoksa kısa adres /ilan/…) kalıcı olarak doğru adrese yönlendirilir. Oturuma baktığı için <Suspense> içinde render edilir.
 * Açıklamanın altında yorumlar (önizlemede yok). Şikâyet: masaüstünde sahip kartında, mobilde sayfa sonunda.
 */
export async function ListingDetailView({ params }: { params: Promise<{ species?: string; slug: string }> }) {
  const { species, slug } = await params
  const locale = (await getLocale()) as Locale
  const no = parseListingNo(slug)
  if (!no) notFound()

  const user = await getCurrentUser()
  const loaded = await loadListing(no, locale, Boolean(user))
  if (!loaded) notFound()
  const { listing, preview } = loaded

  const href = listingHref(listing)
  const canonicalSpecies = "species" in href.params ? href.params.species : undefined
  if (decodeURIComponent(slug) !== href.params.slug || species !== canonicalSpecies) {
    permanentRedirect({ href, locale })
  }

  const [t, tp, tl, format, similar, comments] = await Promise.all([
    getTranslations("ListingDetail"),
    getTranslations("ListingsPage"),
    getTranslations("Listing"),
    getFormatter(),
    preview ? Promise.resolve([]) : getSimilarListings(no, locale),
    preview ? Promise.resolve(null) : loadComments(no),
  ])

  // Yorumların "3 gün önce" yazısı için şu an: istek anında hesaplanır (Cache Components ön işlemede new Date()
  // kullanılamaz; connection() bu bölümün isteğe bağlı olduğunu bildirir).
  await connection()
  const now = new Date().toISOString()
  const title = listing.title ?? tp("untitled")
  const place = [listing.city?.name, listing.district].filter(Boolean).join(", ")
  const date = new Date(listing.publishedAt ?? listing.createdAt)
  const contact: ContactProps = {
    listingNo: listing.listingNo,
    listingId: listing.id,
    type: listing.type,
    title,
    owner: listing.owner,
    contact: listing.contact,
    viewer: !user ? "guest" : user.id === listing.owner.id ? "owner" : "user",
    next: getPathname({ href, locale }),
    canFavorite: !preview && user?.id !== listing.owner.id,
  }

  // Yol izi adresle aynı sırada: Anasayfa › Kedi sahiplendirme › Tekir › başlık. Kayıp / bulunan ilanda tür ve ırk,
  // aynı tipteki ilanların listesine gider ("Kedi ilanları"). Pasife alınmış ırkın sayfası olmadığı için gösterilmez.
  const { species: animal, breed } = listing
  const lostOrFound = listing.type === "lost" || listing.type === "found"
  const trail: Array<{ name: string; href: ReturnType<typeof filtersHref> }> = []
  if (animal) {
    const base = { ...emptyFilters, species: animal.slug, type: lostOrFound ? [listing.type] : [] }
    trail.push({
      name: lostOrFound
        ? tp("titleSpecies", { species: animal.name })
        : tp("breadcrumbAdoption", { name: animal.name }),
      href: filtersHref(base),
    })
    const animalId = breed && (await getSpecies(locale)).find((s) => s.slug === animal.slug)?.id
    const breeds = animalId ? await getBreeds(animalId, locale) : []
    if (breed && breeds.some((b) => b.slug === breed.slug)) {
      trail.push({ name: shortBreedName(breed.name), href: filtersHref({ ...base, breed: breed.slug }) })
    }
  } else {
    trail.push({ name: tp("breadcrumbListings"), href: filtersHref(emptyFilters) })
  }
  const crumbs = [
    { name: tp("breadcrumbHome"), url: localizedUrl("/", locale) },
    ...trail.map(({ name, href: to }) => ({ name, url: localizedUrl(to, locale) })),
    { name: title, url: localizedUrl(href, locale) },
  ]

  // İlan sayfası (ItemPage): ürün / teklif şeması kullanılmaz (satış yok); konum yalnız il / ilçe düzeyinde.
  const pageLd = {
    "@context": "https://schema.org",
    "@type": "ItemPage",
    "@id": crumbs[crumbs.length - 1]!.url,
    url: crumbs[crumbs.length - 1]!.url,
    name: title,
    description: plainText(listing.description ?? "").slice(0, 300) || [title, place].filter(Boolean).join(" · "),
    inLanguage: locale,
    datePublished: date.toISOString(),
    ...(listing.images[0] ? { primaryImageOfPage: { "@type": "ImageObject", url: listing.images[0].url } } : {}),
    ...(listing.city
      ? {
          contentLocation: {
            "@type": "Place",
            name: place,
            address: {
              "@type": "PostalAddress",
              addressLocality: listing.district ?? listing.city.name,
              addressRegion: listing.city.name,
              addressCountry: "TR",
            },
          },
        }
      : {}),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: publisherLd(),
  }

  return (
    <>
      {!preview && <JsonLd data={pageLd} />}
      {!preview && <JsonLd data={breadcrumbLd(crumbs)} />}
      <MobileTopBar title={title} type={listing.type} listingNo={listing.listingNo} canFavorite={contact.canFavorite} />
      {!preview && <ViewTracker storageKey={String(listing.listingNo)} path={`/listings/${listing.listingNo}/views`} />}

      <div className="mx-auto max-w-site pb-28 lg:px-6 lg:py-8 lg:pb-16">
        {preview && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 bg-warning-soft px-4 py-3 text-sm font-bold text-heading lg:mb-6 lg:rounded-card lg:border-2 lg:border-warning"
          >
            {t("previewStatus", { status: tl(`status.${listing.status}` as never) })}
            {contact.viewer === "owner" && (
              <Link
                href={{ pathname: "/account/listings/[id]/edit", params: { id: listing.id } }}
                className="flex min-h-tap items-center gap-1.5 text-primary"
              >
                <Pencil aria-hidden="true" className="size-4" />
                {t("editListing")}
              </Link>
            )}
          </div>
        )}

        <nav aria-label="breadcrumb" className="mb-4 hidden text-sm lg:block">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="font-bold text-primary">
                {tp("breadcrumbHome")}
              </Link>
            </li>
            {trail.map(({ name, href: to }) => (
              <Fragment key={name}>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={to} className="font-bold text-primary">
                    {name}
                  </Link>
                </li>
              </Fragment>
            ))}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-bold text-heading">
              {title}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_280px_300px] lg:items-start">
          {/* Sol sütun (mobilde tüm sayfa sırası buradadır) */}
          <div className="flex flex-col gap-6">
            <div className="order-2 flex flex-col items-start gap-3 px-4 lg:order-1 lg:px-0">
              <ListingTypeBadge type={listing.type} className="justify-self-start" />
              <h1 className="text-h3 text-heading lg:text-h2">{title}</h1>
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 self-stretch text-sm text-body">
                {place && (
                  <li className="flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-4" />
                    {place}
                  </li>
                )}
                <li className="flex items-center gap-1.5">
                  <Calendar aria-hidden="true" className="size-4" />
                  <time dateTime={date.toISOString()}>{format.dateTime(date, { dateStyle: "long" })}</time>
                </li>
                <li className="max-lg:basis-full">
                  {t.rich("listingNo", {
                    no: listing.listingNo,
                    b: (chunks) => <b className="text-heading">{chunks}</b>,
                  })}
                </li>
                {!preview && (
                  <li className="flex items-center gap-1.5 max-lg:hidden">
                    <Eye aria-hidden="true" className="size-4" />
                    {t("views", { count: listing.viewCount })}
                  </li>
                )}
              </ul>
              <div className="mt-2 self-stretch lg:hidden">
                <ContactCardCompact {...contact} />
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <Gallery images={listing.images} title={title} />
            </div>

            <div className="order-3 flex flex-col gap-6 px-4 lg:px-0">
              <div className="lg:hidden">
                <FeatureTiles listing={listing} />
              </div>
              {listing.description && (
                <section
                  aria-labelledby="description-title"
                  className="lg:rounded-card lg:border lg:border-border lg:p-6"
                >
                  <h2 id="description-title" className="mb-2 text-xl font-extrabold text-heading lg:text-h3">
                    {t("description")}
                  </h2>
                  <ListingDescription text={listing.description} />
                </section>
              )}
              {!preview && (
                <div className="lg:hidden">
                  <ListingShare listingNo={listing.listingNo} title={title} type={listing.type} />
                </div>
              )}
              {comments && (
                <Comments
                  listingNo={listing.listingNo}
                  initial={comments}
                  viewer={
                    user
                      ? { id: user.id, isListingOwner: user.id === listing.owner.id, isAdmin: user.role === "admin" }
                      : null
                  }
                  next={`${contact.next}#comments`}
                  now={now}
                />
              )}
              <div className="lg:hidden">
                <SimilarListingsStrip items={similar} />
              </div>
              <div className="lg:hidden">
                <SafeAdoptionNote />
              </div>
              {!preview && contact.viewer !== "owner" && (
                <div className="flex justify-center lg:hidden">
                  <ReportButton
                    target="listing"
                    id={String(listing.listingNo)}
                    subject={title}
                    trigger="link"
                    signedIn={contact.viewer !== "guest"}
                    next={contact.next}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Orta sütun: özellikler */}
          <div className="hidden gap-6 lg:grid">
            <FeaturesTable listing={listing} />
            <SafeAdoptionNote />
          </div>

          {/* Sağ sütun: ilan sahibi + benzer ilanlar */}
          <div className="hidden gap-6 lg:grid">
            <ContactCard {...contact} />
            {!preview && <ListingShare listingNo={listing.listingNo} title={title} type={listing.type} />}
            <SimilarListingsAside items={similar} />
          </div>
        </div>
      </div>

      <MobileActionBar {...contact} />
    </>
  )
}

/** İlan detayı yüklenirken: galeri ve sütun iskeletleri. */
export function ListingDetailFallback() {
  return (
    // En az bir ekran boyu: içerik gelince footer görünür alanda aşağı itilmesin (düzen kayması — CLS).
    <div aria-hidden="true" className="mx-auto min-h-dvh max-w-site lg:px-6 lg:py-8">
      <div className="h-15 border-b border-border lg:hidden" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_280px_300px]">
        <div className="grid gap-4">
          <div className="mx-4 hidden h-10 w-3/4 rounded bg-smoke-2 lg:mx-0 lg:block" />
          <div className="aspect-[4/3] animate-pulse bg-smoke-2 lg:rounded-dialog" />
          <div className="mx-4 h-8 w-2/3 rounded bg-smoke-2 lg:hidden" />
        </div>
        <div className="hidden h-[520px] rounded-card bg-smoke-2 lg:block" />
        <div className="hidden h-[420px] rounded-card bg-smoke-2 lg:block" />
      </div>
    </div>
  )
}
