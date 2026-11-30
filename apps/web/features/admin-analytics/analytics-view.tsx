import { Download } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getLocale, getTranslations } from "next-intl/server"
import { connection } from "next/server"

import { RangePicker } from "@/components/admin/range-picker"
import { parseStatsRange, rangeApiQuery } from "@/components/admin/stats-range"
import { AdminTopBar } from "@/components/layout/admin/admin-top-bar"
import { buttonVariants } from "@/components/ui/button"
import { requireAdmin } from "@/lib/admin"
import { PUBLIC_API_URL } from "@/lib/api"
import { apiServer } from "@/lib/server-api"
import { cn } from "@/lib/utils"

import { CsvButton } from "./csv-button"
import type { AdminReport, BreakdownRow } from "./types"

type SearchParams = Record<string, string | string[] | undefined>
type Metric = { label: string; value: number }

/** Sekme başlığı: "Raporlar". */
export async function analyticsMetadata(): Promise<Metadata> {
  const t = await getTranslations("AdminStats")
  return { title: t("reportsTitle") }
}

/**
 * Admin › Raporlar (tasarım yok — karar: özet tablolar + CSV). Seçili aralıkta (varsayılan 30 gün): ilanlar (ilan
 * türü, hayvan türü ve şehir kırılımı — yayına giren, sonuçlanan, şu an yayında), admin ilan kararları, üyeler,
 * etkileşim, içerik ve moderasyon (şikayet nedenleri). Her tablo "CSV" ile indirilir (tarayıcıda, ekrandaki dilde);
 * "Özet (CSV)" tüm sayıları, "İlan listesi (CSV)" aralıkta yayına giren ilanları (API'den) indirir. Oturum ve adres
 * okuduğu için <Suspense> içinde.
 */
export async function AnalyticsView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin()
  // "Şu an" istek anında hesaplanır (Cache Components ön işlemede new Date() kullanılamaz).
  await connection()
  const state = parseStatsRange(await searchParams, "30d")
  const locale = await getLocale()
  const [t, tl, trp, format, report] = await Promise.all([
    getTranslations("AdminStats"),
    getTranslations("Listing"),
    getTranslations("Reports"),
    getFormatter(),
    apiServer<AdminReport>(`/admin/stats/report?${rangeApiQuery(state)}&locale=${locale}`),
  ])
  if (!report) throw new Error("Rapor okunamadı")
  const period = `${state.from}_${state.to}`
  const rangeText = t("rangeText", {
    from: format.dateTime(new Date(`${state.from}T12:00:00+03:00`), { dateStyle: "long" }),
    to: format.dateTime(new Date(`${state.to}T12:00:00+03:00`), { dateStyle: "long" }),
  })

  const { decisions } = report.listings
  const groups: Array<{ id: string; title: string; metrics: Metric[] }> = [
    {
      id: "decisions",
      title: t("groupDecisions"),
      metrics: [
        { label: t("m.approved"), value: decisions.approved },
        { label: t("m.changesRequested"), value: decisions.changesRequested },
        { label: t("m.rejected"), value: decisions.rejected },
        { label: t("m.closed"), value: decisions.closed },
        { label: t("m.removed"), value: decisions.removed },
      ],
    },
    {
      id: "users",
      title: t("groupUsers"),
      metrics: [
        { label: t("m.registered"), value: report.users.registered },
        { label: t("m.verified"), value: report.users.verified },
        { label: t("m.orgApplications"), value: report.users.orgApplications },
        { label: t("m.orgApproved"), value: report.users.orgApproved },
        { label: t("m.orgRejected"), value: report.users.orgRejected },
        { label: t("m.warned"), value: report.users.warned },
        { label: t("m.banned"), value: report.users.banned },
      ],
    },
    {
      id: "engagement",
      title: t("groupEngagement"),
      metrics: [
        { label: t("m.conversations"), value: report.engagement.conversations },
        { label: t("m.messages"), value: report.engagement.messages },
        { label: t("m.favorites"), value: report.engagement.favorites },
        { label: t("m.comments"), value: report.engagement.comments },
      ],
    },
    {
      id: "content",
      title: t("groupContent"),
      metrics: [
        { label: t("m.topics"), value: report.content.topics },
        { label: t("m.replies"), value: report.content.replies },
        { label: t("m.blogPosts"), value: report.content.blogPosts },
        { label: t("m.newsPosts"), value: report.content.newsPosts },
      ],
    },
    {
      id: "moderation",
      title: t("groupModeration"),
      metrics: [
        { label: t("m.reportsReceived"), value: report.moderation.reportsReceived },
        { label: t("m.casesResolved"), value: report.moderation.casesResolved },
        { label: t("m.casesDismissed"), value: report.moderation.casesDismissed },
        { label: t("m.blocked"), value: report.moderation.blocked },
      ],
    },
  ]
  const typeLabel = (key: string) =>
    tl.has(`type.${key}` as "type.adoption") ? tl(`type.${key}` as "type.adoption") : key
  const breakdowns: Array<{ id: string; title: string; head: string; rows: BreakdownRow[] }> = [
    {
      id: "by-type",
      title: t("byType"),
      head: t("colType"),
      rows: report.listings.byType.map((r) => ({ ...r, label: typeLabel(r.key) })),
    },
    { id: "by-species", title: t("bySpecies"), head: t("colSpecies"), rows: report.listings.bySpecies },
    { id: "by-city", title: t("byCity"), head: t("colCity"), rows: report.listings.byCity },
  ]
  const reasonLabel = (r: string) =>
    trp.has(`reasons.${r}` as "reasons.other") ? trp(`reasons.${r}` as "reasons.other") : r
  const breakdownCsv = (head: string, rows: BreakdownRow[]) => [
    [head, t("colPublished"), t("colConcluded"), t("colActive")],
    ...rows.map((r) => [r.label, r.published, r.concluded, r.active]),
  ]
  const summaryCsv = [
    [t("colGroup"), t("colMetric"), t("colValue")],
    ...groups.flatMap((g) => g.metrics.map((m) => [g.title, m.label, m.value])),
    ...report.moderation.byReason.map((r) => [t("reasonsTitle"), reasonLabel(r.reason), r.count]),
  ]

  return (
    <>
      <AdminTopBar title={t("reportsTitle")} crumbs={[{ label: t("reportsTitle") }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 py-5 lg:px-7 lg:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RangePicker pathname="/admin/analytics" state={state} />
          <div className="flex flex-wrap gap-2">
            <CsvButton
              filename={`ozet_${period}.csv`}
              rows={summaryCsv}
              label={t("summaryCsv")}
              srLabel={t("summaryCsv")}
            />
            <a
              href={`${PUBLIC_API_URL}/api/v1/admin/stats/listings.csv?${rangeApiQuery(state)}`}
              download
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-tap gap-1.5")}
            >
              <Download aria-hidden="true" className="size-4" />
              {t("listingsCsv")}
            </a>
          </div>
        </div>
        <p className="text-sm text-body">
          {rangeText} · {t("definitions")}
        </p>

        <section aria-labelledby="listings-title" className="grid gap-4">
          <h2 id="listings-title" className="text-h4 font-extrabold text-heading">
            {t("groupListings")}
          </h2>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-3">
            {breakdowns.map((b) => (
              <div key={b.id} className="overflow-hidden rounded-card border border-border bg-background">
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <h3 id={`${b.id}-title`} className="text-lg font-extrabold text-heading">
                    {b.title}
                  </h3>
                  <CsvButton
                    filename={`${b.id}_${period}.csv`}
                    rows={breakdownCsv(b.head, b.rows)}
                    label="CSV"
                    srLabel={t("csvFor", { name: b.title })}
                  />
                </div>
                {b.rows.length === 0 ? (
                  <p className="border-t border-border px-4 py-8 text-center text-body">{t("noData")}</p>
                ) : (
                  <div className="max-h-[26rem] overflow-auto border-t border-border">
                    <table aria-labelledby={`${b.id}-title`} className="w-full text-sm">
                      <thead className="sticky top-0 bg-smoke text-left text-xs font-extrabold text-heading">
                        <tr>
                          <th scope="col" className="px-4 py-2">
                            {b.head}
                          </th>
                          <th scope="col" className="px-2 py-2 text-right">
                            {t("colPublished")}
                          </th>
                          <th scope="col" className="px-2 py-2 text-right">
                            {t("colConcluded")}
                          </th>
                          <th scope="col" className="px-4 py-2 text-right">
                            {t("colActive")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {b.rows.map((r) => (
                          <tr key={r.key}>
                            <th scope="row" className="px-4 py-2 text-left font-bold text-heading">
                              {r.label}
                            </th>
                            <td className="px-2 py-2 text-right text-body tabular-nums">
                              {format.number(r.published)}
                            </td>
                            <td className="px-2 py-2 text-right text-body tabular-nums">
                              {format.number(r.concluded)}
                            </td>
                            <td className="px-4 py-2 text-right text-body tabular-nums">{format.number(r.active)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          {groups.map((g) => (
            <section
              key={g.id}
              aria-labelledby={`${g.id}-title`}
              className="grid content-start gap-3 rounded-card border border-border bg-background p-4 lg:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id={`${g.id}-title`} className="text-h4 font-extrabold text-heading">
                  {g.title}
                </h2>
                <CsvButton
                  filename={`${g.id}_${period}.csv`}
                  rows={[[t("colMetric"), t("colValue")], ...g.metrics.map((m) => [m.label, m.value])]}
                  label="CSV"
                  srLabel={t("csvFor", { name: g.title })}
                />
              </div>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {g.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="flex flex-col-reverse justify-end gap-0.5 rounded-xl bg-smoke px-3 py-2.5"
                  >
                    <dt className="text-sm text-body">{m.label}</dt>
                    <dd className="text-h3 font-extrabold text-heading tabular-nums">{format.number(m.value)}</dd>
                  </div>
                ))}
              </dl>
              {g.id === "moderation" && (
                <div className="grid gap-2 pt-2">
                  <h3 className="text-lg font-extrabold text-heading">{t("reasonsTitle")}</h3>
                  {report.moderation.byReason.length === 0 ? (
                    <p className="text-body">{t("noReports")}</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {report.moderation.byReason.map((r) => (
                        <li key={r.reason} className="flex justify-between gap-3 py-2 text-sm">
                          <span className="text-heading">{reasonLabel(r.reason)}</span>
                          <span className="font-extrabold text-heading tabular-nums">{format.number(r.count)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  )
}
