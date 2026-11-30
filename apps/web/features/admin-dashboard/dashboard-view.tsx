import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import { connection } from "next/server"

import { RangePicker } from "@/components/admin/range-picker"
import { elapsed, FLAG_BADGE, shortName } from "@/components/admin/review-format"
import { parseStatsRange, rangeApiQuery, type StatsRangeState } from "@/components/admin/stats-range"
import { AdminTopBar } from "@/components/layout/admin/admin-top-bar"
import { Badge } from "@/components/ui/badge"
import { Link } from "@/i18n/navigation"
import { requireAdmin } from "@/lib/admin"
import { apiServer } from "@/lib/server-api"
import { cn } from "@/lib/utils"

import { TrendChart } from "./trend-chart"
import type { AdminDashboard, PendingQueue } from "./types"

type SearchParams = Record<string, string | string[] | undefined>

/** Dashboard'daki "Onay bekleyen ilanlar" tablosunda en fazla satır. */
const PENDING_ROWS = 5
/** Şehir çubuklarında gösterilen şehir sayısı (API ilk 5'i döndürür). */
const CITY_ROWS = 5

/** Sekme başlığı: "Dashboard". */
export async function dashboardMetadata(): Promise<Metadata> {
  const t = await getTranslations("AdminStats")
  return { title: t("dashboardTitle") }
}

/** Kartlardaki aralık eki: "(bugün)" ya da "(14 gün)". */
async function rangeSuffix(state: StatsRangeState) {
  const t = await getTranslations("AdminStats")
  return state.preset === "today" ? t("suffixToday") : t("suffixDays", { n: state.days })
}

/**
 * Admin › Dashboard (tasarım 07-admin/01): tarih aralığı (Bugün / 7 / 14 / 30 gün / Özel) ve son güncelleme; sayaç
 * kartları (bekleyen onay + en eskisinin bekleme süresi ve kuyruk bağlantısı, aktif ilan + aralıkta yayına giren, yeni
 * üye + kurum başvurusu, sahiplendirilen + ortalama yayında kalma, açık şikayet + 24 saati geçen); "Yeni ilanlar ve
 * sahiplendirmeler" grafiği (tablo görünümüyle), "Şehirlere göre aktif ilan" çubukları ve en eski 5 onay bekleyen ilan.
 * Grafikle kartlar seçili aralığa göre; aktif ilan, bekleyen onay, şehirler ve açık şikayet anlık. Mobilde kartlar
 * iki sütun, tablo yerine satır kartları. Oturum ve adres okuduğu için <Suspense> içinde.
 */
export async function DashboardView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin()
  // "Şu an" istek anında hesaplanır (Cache Components ön işlemede new Date() kullanılamaz).
  await connection()
  const state = parseStatsRange(await searchParams)
  const [t, tr, format, stats, queue, suffix] = await Promise.all([
    getTranslations("AdminStats"),
    getTranslations("AdminReview"),
    getFormatter(),
    apiServer<AdminDashboard>(`/admin/stats?${rangeApiQuery(state)}`),
    apiServer<PendingQueue>("/admin/listings/queue?sort=oldest"),
    rangeSuffix(state),
  ])
  if (!stats) throw new Error("Dashboard verisi okunamadı")
  const now = Date.parse(stats.generatedAt)
  const oldest = elapsed(stats.pending.oldestSubmittedAt, now)
  const pending = queue?.items.slice(0, PENDING_ROWS) ?? []
  const totalSeries = stats.series.points.reduce(
    (sum, p) => ({ listings: sum.listings + p.newListings, adopted: sum.adopted + p.adopted }),
    { listings: 0, adopted: 0 }
  )
  const cities = stats.cities.items.slice(0, CITY_ROWS)
  const maxCity = Math.max(1, ...cities.map((c) => c.count))
  const topTwo = cities.slice(0, 2)
  const topShare =
    stats.cities.total > 0 ? Math.round((topTwo.reduce((s, c) => s + c.count, 0) / stats.cities.total) * 100) : 0

  return (
    <>
      <AdminTopBar title={t("dashboardTitle")} crumbs={[{ label: t("dashboardTitle") }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 py-5 lg:px-7 lg:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RangePicker pathname="/admin" state={state} />
          <p className="text-sm text-body">
            {t("updatedAt", {
              date: format.dateTime(new Date(stats.generatedAt), { dateStyle: "long", timeStyle: "short" }),
            })}
          </p>
        </div>

        <h2 className="sr-only">{t("summaryTitle")}</h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5 xl:grid-cols-5">
          <StatCard label={t("cardPending")} value={format.number(stats.pending.count)}>
            {oldest ? (
              <p className="font-bold text-danger">{t("oldestWaiting", { time: tr(oldest.key, { n: oldest.n }) })}</p>
            ) : (
              <p className="text-body">{t("noPending")}</p>
            )}
            {stats.pending.count > 0 && (
              <Link
                href="/admin/listing-review"
                className="inline-flex items-center gap-1 font-extrabold text-primary hover:underline"
              >
                {t("goToQueue")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </StatCard>
          <StatCard label={t("cardActive")} value={format.number(stats.active.count)}>
            <p className="text-body">{t("publishedInRange", { n: stats.active.publishedInRange, suffix })}</p>
          </StatCard>
          <StatCard label={t("cardNewUsers", { suffix })} value={format.number(stats.newUsers.count)}>
            <p className="text-body">{t("orgApplications", { n: stats.newUsers.orgApplications })}</p>
          </StatCard>
          <StatCard label={t("cardAdopted", { suffix })} value={format.number(stats.adopted.count)}>
            {stats.adopted.avgDaysLive != null && (
              <p className="text-body">
                {t("avgDaysLive", { n: format.number(stats.adopted.avgDaysLive, { maximumFractionDigits: 0 }) })}
              </p>
            )}
            {stats.adopted.reunited > 0 && <p className="text-body">{t("reunited", { n: stats.adopted.reunited })}</p>}
          </StatCard>
          <StatCard label={t("cardReports")} value={format.number(stats.reports.open)} className="max-lg:col-span-2">
            {stats.reports.overdue > 0 ? (
              <p className="font-bold text-danger">{t("overdue", { n: stats.reports.overdue })}</p>
            ) : (
              <p className="text-body">{t("noOverdue")}</p>
            )}
            {stats.reports.open > 0 && (
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-1 font-extrabold text-primary hover:underline"
              >
                {t("goToReports")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </StatCard>
        </ul>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="trend-title"
            className="grid gap-4 rounded-card border border-border bg-background p-5 lg:p-6"
          >
            <div className="grid gap-1">
              <h2 id="trend-title" className="text-h4 font-extrabold text-heading">
                {t("chartTitle")}
              </h2>
              <p className="text-body">
                {t("chartSummary", { listings: totalSeries.listings, adopted: totalSeries.adopted, suffix })}
              </p>
            </div>
            <TrendChart series={stats.series} />
          </section>

          <section
            aria-labelledby="cities-title"
            className="grid content-start gap-5 rounded-card border border-border bg-background p-5 lg:p-6"
          >
            <div className="grid gap-1">
              <h2 id="cities-title" className="text-h4 font-extrabold text-heading">
                {t("citiesTitle")}
              </h2>
              <p className="text-body">
                {topTwo.length === 2
                  ? t("citiesShare", { a: topTwo[0]!.name, b: topTwo[1]!.name, p: topShare })
                  : t("citiesTotal", { n: stats.cities.total })}
              </p>
            </div>
            {cities.length === 0 ? (
              <p className="text-body">{t("noActive")}</p>
            ) : (
              <ul className="grid gap-4">
                {cities.map((c) => (
                  <li key={c.name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-3">
                    <span className="truncate font-extrabold text-heading">{c.name}</span>
                    <span aria-hidden="true" className="h-4 overflow-hidden rounded-sm">
                      <span
                        className="block h-full rounded-sm bg-primary"
                        style={{ width: `${Math.max(4, (c.count / maxCity) * 100)}%` }}
                      />
                    </span>
                    <span className="text-right font-extrabold text-heading tabular-nums">
                      {format.number(c.count)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section
          aria-labelledby="pending-title"
          className="overflow-hidden rounded-card border border-border bg-background"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 id="pending-title" className="text-h4 font-extrabold text-heading">
              {t("pendingTitle")}
            </h2>
            {stats.pending.count > 0 && (
              <Link
                href="/admin/listing-review"
                className="font-extrabold text-primary underline underline-offset-4 hover:no-underline"
              >
                {t("seeAll", { n: stats.pending.count })}
              </Link>
            )}
          </div>
          {pending.length === 0 ? (
            <p className="border-t border-border px-5 py-10 text-center font-extrabold text-heading">
              {t("noPending")}
            </p>
          ) : (
            <>
              {/* Masaüstü tablo */}
              <table className="w-full text-sm max-md:hidden">
                <thead className="bg-smoke text-left text-xs font-extrabold text-heading">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      {t("colNo")}
                    </th>
                    <th scope="col" className="px-3 py-3">
                      {t("colTitle")}
                    </th>
                    <th scope="col" className="px-3 py-3">
                      {t("colOwner")}
                    </th>
                    <th scope="col" className="px-3 py-3">
                      {t("colWaiting")}
                    </th>
                    <th scope="col" className="px-3 py-3">
                      {t("colFlags")}
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      <span className="sr-only">{t("colActions")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pending.map((item) => {
                    const wait = elapsed(item.submittedAt, now)
                    return (
                      <tr key={item.id}>
                        <td className="px-5 py-3 font-bold text-body">PD-{item.listingNo}</td>
                        <td className="px-3 py-3 font-extrabold text-heading">{item.title}</td>
                        <td className="px-3 py-3 text-body">{shortName(item.owner)}</td>
                        <td className="px-3 py-3 text-body">{wait ? tr(wait.key, { n: wait.n }) : "—"}</td>
                        <td className="px-3 py-3">
                          <Flags flags={item.flags} label={(f) => tr(`flag.${f}`)} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <ReviewLink
                            no={item.listingNo}
                            title={item.title}
                            label={t("review")}
                            srLabel={t("reviewListing", { title: item.title ?? `PD-${item.listingNo}` })}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {/* Mobil satır kartları */}
              <ul className="divide-y divide-border border-t border-border md:hidden">
                {pending.map((item) => {
                  const wait = elapsed(item.submittedAt, now)
                  return (
                    <li key={item.id} className="grid gap-1.5 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 font-extrabold text-heading">{item.title}</p>
                        <ReviewLink
                          no={item.listingNo}
                          title={item.title}
                          label={t("review")}
                          srLabel={t("reviewListing", { title: item.title ?? `PD-${item.listingNo}` })}
                        />
                      </div>
                      <p className="text-sm text-body">
                        PD-{item.listingNo} · {shortName(item.owner)}
                        {wait && ` · ${tr(wait.key, { n: wait.n })}`}
                      </p>
                      <Flags flags={item.flags} label={(f) => tr(`flag.${f}`)} />
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  )
}

/** Sayaç kartı: etiket, büyük sayı, altında açıklama satırları. */
function StatCard({
  label,
  value,
  children,
  className,
}: {
  label: string
  value: string
  children?: ReactNode
  className?: string
}) {
  return (
    <li
      className={cn(
        "grid content-start gap-1.5 rounded-card border border-border bg-background p-4 text-sm lg:p-5",
        className
      )}
    >
      <p className="font-extrabold text-heading lg:text-base">{label}</p>
      <p className="text-h2 leading-tight font-extrabold text-heading tabular-nums">{value}</p>
      {children}
    </li>
  )
}

/** İlan onayı işaret rozetleri (yoksa boş). */
function Flags({
  flags,
  label,
}: {
  flags: PendingQueue["items"][number]["flags"]
  label: (f: PendingQueue["items"][number]["flags"][number]) => string
}) {
  if (flags.length === 0) return null
  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <Badge key={f} variant={FLAG_BADGE[f]}>
          {label(f)}
        </Badge>
      ))}
    </span>
  )
}

/** "İncele" bağlantısı: İlan onayında o ilan seçili açılır. */
function ReviewLink({ no, label, srLabel }: { no: number; title: string | null; label: string; srLabel: string }) {
  return (
    <Link
      href={{ pathname: "/admin/listing-review", query: { ilan: String(no) } }}
      aria-label={srLabel}
      className="inline-flex min-h-tap items-center font-extrabold text-primary underline underline-offset-4 hover:no-underline"
    >
      {label}
    </Link>
  )
}
