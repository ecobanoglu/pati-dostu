import { contactStatuses } from "@pati-dostu/validators"
import { ArrowLeft, ArrowRight, ExternalLink, Mail } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getTranslations } from "next-intl/server"

import { AdminTopBar } from "@/components/layout/admin/admin-top-bar"
import { Badge } from "@/components/ui/badge"
import { Link } from "@/i18n/navigation"
import { requireAdmin } from "@/lib/admin"
import { apiServer } from "@/lib/server-api"
import { cn } from "@/lib/utils"

import { ContactActions } from "./contact-actions"
import { contactHref, type ContactInboxState, parseContactQuery } from "./query"
import type { ContactDetail, ContactPage, ContactRow } from "./types"

type SearchParams = Record<string, string | string[] | undefined>

/** Sekme başlığı: "İletişim". */
export async function contactInboxMetadata(): Promise<Metadata> {
  const t = await getTranslations("AdminContact")
  return { title: t("title") }
}

/**
 * Admin › İletişim (tasarım yok — Kurum başvuruları düzeninde; karar: e-posta + admin kutusu). Solda mesajlar (Yeni /
 * Okundu / Yanıtlandı sekmeleri, en yeni önce; satırda gönderen, konu, üye / misafir, ilgili ilan, mesajın başı,
 * tarih), sağda seçili mesaj: gönderen, konu, tarih, ilgili ilan ve üye bağlantıları, mesajın tamamı, işlemler.
 * Kendiliğinden seçim yok: mesaj açılınca "okundu" olduğu için yalnız tıklanan mesaj açılır. Mobilde liste ve
 * ayrıntı ayrı ekran. Oturum ve adres okuduğu için <Suspense> içinde.
 */
export async function ContactInboxView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin()
  const state = parseContactQuery(await searchParams)
  // Önce ayrıntı: yeni mesaj açılınca "okundu" olur; liste sayıları bundan sonra okunsun.
  const detail = state.selected ? await apiServer<ContactDetail>(`/admin/contact/${state.selected}`) : null
  const [t, page] = await Promise.all([
    getTranslations("AdminContact"),
    apiServer<ContactPage>(`/admin/contact?status=${state.status}&page=${state.page}`),
  ])
  if (!page) throw new Error("İletişim mesajları okunamadı")
  const pages = Math.max(1, Math.ceil(page.total / page.pageSize))

  return (
    <>
      <AdminTopBar title={t("title")} crumbs={[{ label: t("title") }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 px-4 py-5 lg:grid-cols-[420px_minmax(0,1fr)] lg:px-7 lg:py-6">
        <section
          aria-labelledby="contact-list-title"
          className={cn(
            "overflow-hidden rounded-card border border-border bg-background lg:sticky lg:top-24",
            state.selected && "max-lg:hidden"
          )}
        >
          <h2 id="contact-list-title" className="sr-only">
            {t("listTitle")}
          </h2>
          <nav aria-label={t("statusFilter")} className="overflow-x-auto border-b border-border">
            <ul className="flex min-w-max gap-1 px-3">
              {contactStatuses.map((s) => (
                <li key={s}>
                  <Link
                    href={contactHref({ status: s, selected: null, page: 1 })}
                    aria-current={state.status === s ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-13 items-center gap-1.5 border-b-3 px-3 font-extrabold",
                      state.status === s
                        ? "border-primary text-primary"
                        : "border-transparent text-heading hover:text-primary"
                    )}
                  >
                    {t(`status.${s}`)}{" "}
                    <span className={state.status === s ? undefined : "text-body"}>{page.counts[s]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {page.items.length === 0 ? (
            <p className="p-5 text-body">{t(`empty.${state.status}`)}</p>
          ) : (
            <ul className="divide-y divide-border">
              {page.items.map((item) => (
                <Row key={item.id} item={item} state={state} current={item.id === state.selected} />
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav
              aria-label={t("pagination")}
              className="flex items-center justify-between border-t border-border px-4 py-3 text-sm"
            >
              <span className="text-body">{t("pageOf", { page: state.page, pages })}</span>
              <span className="flex gap-2">
                {state.page > 1 && (
                  <Link
                    href={contactHref({ ...state, selected: null, page: state.page - 1 })}
                    aria-label={t("prev")}
                    className="inline-flex size-tap items-center justify-center rounded-lg border border-border hover:bg-smoke"
                  >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                  </Link>
                )}
                {state.page < pages && (
                  <Link
                    href={contactHref({ ...state, selected: null, page: state.page + 1 })}
                    aria-label={t("next")}
                    className="inline-flex size-tap items-center justify-center rounded-lg border border-border hover:bg-smoke"
                  >
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </span>
            </nav>
          )}
        </section>

        <div className={cn("grid gap-4", !state.selected && "max-lg:hidden")}>
          {state.selected && (
            <Link
              href={contactHref({ ...state, selected: null })}
              className="inline-flex min-h-tap items-center gap-1.5 font-extrabold text-primary lg:hidden"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t("backToList")}
            </Link>
          )}
          {detail ? (
            <Detail data={detail} state={state} />
          ) : (
            <div className="grid justify-items-center gap-3 rounded-card border border-border bg-background px-6 py-16 text-center">
              <Mail aria-hidden="true" className="size-12 text-body/50" />
              <p className="text-lg font-extrabold text-heading">
                {state.selected ? t("notFound") : t("selectMessage")}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/** Liste satırı: tamamı mesaja bağlantı. */
async function Row({ item, state, current }: { item: ContactRow; state: ContactInboxState; current: boolean }) {
  const [t, format] = await Promise.all([getTranslations("AdminContact"), getFormatter()])
  return (
    <li>
      <Link
        href={contactHref({ ...state, selected: item.id })}
        aria-current={current ? "true" : undefined}
        className={cn(
          "grid gap-1 px-4 py-3.5 hover:bg-smoke/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          current && "bg-smoke"
        )}
      >
        <span className="flex items-center justify-between gap-3">
          <span className="truncate font-extrabold text-heading">{item.name}</span>
          <time dateTime={item.createdAt} className="shrink-0 text-xs text-body">
            {format.dateTime(new Date(item.createdAt), {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge variant="soft">{t(`topics.${item.topic}`)}</Badge>
          <Badge variant="neutral">{item.member ? t("member") : t("guest")}</Badge>
          {item.listingNo && <Badge variant="outline">PD-{item.listingNo}</Badge>}
        </span>
        <span className="line-clamp-2 text-sm text-body">{item.excerpt}</span>
      </Link>
    </li>
  )
}

/** Seçili mesajın ayrıntısı ve işlemleri. */
async function Detail({ data, state }: { data: ContactDetail; state: ContactInboxState }) {
  const [t, format] = await Promise.all([getTranslations("AdminContact"), getFormatter()])
  const topic = t(`topics.${data.topic}`)
  return (
    <article
      aria-labelledby="contact-detail-title"
      className="grid gap-5 rounded-card border border-border bg-background p-5 lg:p-6"
    >
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="soft">{topic}</Badge>
          <Badge variant={data.status === "replied" ? "success" : "neutral"}>{t(`status.${data.status}`)}</Badge>
        </div>
        <h2 id="contact-detail-title" className="text-h4 font-extrabold text-heading">
          {data.name}
        </h2>
        <p className="text-sm text-body">
          <a href={`mailto:${data.email}`} className="font-bold text-primary underline">
            {data.email}
          </a>{" "}
          · {format.dateTime(new Date(data.createdAt), { dateStyle: "long", timeStyle: "short" })}
        </p>
      </header>

      <dl className="grid gap-2 rounded-xl bg-smoke-2 p-4 text-sm sm:grid-cols-[140px_minmax(0,1fr)]">
        <dt className="font-extrabold text-heading">{t("sender")}</dt>
        <dd className="text-heading">
          {data.user ? (
            <Link
              href={{ pathname: "/admin/users", query: { kullanici: data.user.id } }}
              className="font-bold text-primary underline"
            >
              {t("openUser", { name: data.user.name })}
            </Link>
          ) : data.member ? (
            t("deletedMember")
          ) : (
            t("guest")
          )}
        </dd>
        {data.listingNo && (
          <>
            <dt className="font-extrabold text-heading">{t("listing")}</dt>
            <dd className="flex flex-wrap gap-x-3 gap-y-1 text-heading">
              {data.listing ? (
                <>
                  <span>
                    PD-{data.listing.no} · {data.listing.title ?? t("untitled")}
                  </span>
                  {data.listing.slug && (
                    <Link
                      href={{
                        pathname: "/listing-link/[slug]",
                        params: { slug: `${data.listing.slug}-${data.listing.no}` },
                      }}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-bold text-primary underline"
                    >
                      {t("openListing")}
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                      <span className="sr-only">{t("newTab")}</span>
                    </Link>
                  )}
                  <Link
                    href={{ pathname: "/admin/listings", query: { ara: `PD-${data.listing.no}` } }}
                    className="font-bold text-primary underline"
                  >
                    {t("openInAdmin")}
                  </Link>
                </>
              ) : (
                <span>
                  PD-{data.listingNo} · {t("listingMissing")}
                </span>
              )}
            </dd>
          </>
        )}
      </dl>

      <section aria-label={t("messageLabel")} className="leading-7 whitespace-pre-wrap text-heading">
        {data.message}
      </section>

      <ContactActions
        id={data.id}
        email={data.email}
        subject={`Pati Dostu – ${topic}`}
        status={data.status}
        state={state}
      />
    </article>
  )
}
