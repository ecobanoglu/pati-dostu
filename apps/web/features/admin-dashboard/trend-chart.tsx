"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useState, useSyncExternalStore } from "react"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import type { AdminDashboard } from "./types"

type Point = AdminDashboard["series"]["points"][number]
type Series = { key: "newListings" | "adopted"; color: string; textClass: string }

const SERIES: Series[] = [
  { key: "newListings", color: "var(--color-chart-1)", textClass: "text-primary" },
  { key: "adopted", color: "var(--color-chart-2)", textClass: "text-orange-text" },
]

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

/** Hareket azaltma tercihini dinler (useSyncExternalStore aboneliği). */
function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}

/** Kullanıcı hareket azaltmayı seçtiyse true (grafik çizim animasyonu kapanır); sunucuda true (animasyonsuz başlar). */
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true
  )
}

/**
 * "Yeni ilanlar ve sahiplendirmeler" grafiği (tasarım 07-admin/01): iki çizgi (yeni ilan mor, sahiplendirildi
 * turuncu), son noktada "Yeni ilan · 38" etiketi, üzerine gelince gün ve iki değer. "Tablo olarak gör" aynı veriyi
 * tabloyla gösterir (ekran okuyucu ve klavye için de). Aralık tek günse saatlik dilimler.
 */
export function TrendChart({ series }: { series: AdminDashboard["series"] }) {
  const t = useTranslations("AdminStats")
  const format = useFormatter()
  const reduced = useReducedMotion()
  const [asTable, setAsTable] = useState(false)
  const hourly = series.bucket === "hour"

  /** Eksen ve tablo etiketi: günlükte "10 Kas", saatlikte "14:00". */
  const label = (at: string) =>
    hourly
      ? format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit" })
      : format.dateTime(new Date(at), { day: "numeric", month: "short" })
  /** Araç ipucu başlığı: günlükte "10 Kasım Salı", saatlikte "14:00–15:00". */
  const longLabel = (at: string) =>
    hourly
      ? `${label(at)}–${format.dateTime(new Date(Date.parse(at) + 3_600_000), { hour: "2-digit", minute: "2-digit" })}`
      : format.dateTime(new Date(at), { day: "numeric", month: "long", weekday: "long" })

  const last = series.points.at(-1)
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-extrabold text-heading">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1 w-4 rounded-full" style={{ background: s.color }} />
            {t(`series.${s.key}`)}
          </span>
        ))}
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="min-h-tap font-extrabold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {asTable ? t("showChart") : t("showTable")}
        </button>
      </div>

      {asTable ? (
        <div className="max-h-80 overflow-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">{t("chartTitle")}</caption>
            <thead className="sticky top-0 bg-smoke text-left text-xs font-extrabold text-heading">
              <tr>
                <th scope="col" className="px-3 py-2">
                  {hourly ? t("colHour") : t("colDay")}
                </th>
                {SERIES.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-2 text-right">
                    {t(`series.${s.key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {series.points.map((p) => (
                <tr key={p.at}>
                  <th scope="row" className="px-3 py-2 text-left font-bold text-heading">
                    {longLabel(p.at)}
                  </th>
                  <td className="px-3 py-2 text-right text-body tabular-nums">{p.newListings}</td>
                  <td className="px-3 py-2 text-right text-body tabular-nums">{p.adopted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure className="grid gap-2">
          <div aria-hidden="true" className="h-60 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                accessibilityLayer={false}
                data={series.points}
                margin={{ top: 12, right: 8, bottom: 0, left: -16 }}
              >
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="at"
                  tickFormatter={label}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                  tick={{ fill: "var(--color-body)", fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tick={{ fill: "var(--color-body)", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ stroke: "var(--color-border)" }}
                  content={({ active, payload }) => {
                    const point = active ? (payload?.[0]?.payload as Point | undefined) : undefined
                    if (!point) return null
                    return (
                      <div className="rounded-lg bg-heading px-3 py-2 text-sm text-white shadow-pop">
                        <p className="font-extrabold">{longLabel(point.at)}</p>
                        <p>{t("tooltip", { listings: point.newListings, adopted: point.adopted })}</p>
                      </div>
                    )
                  }}
                />
                {SERIES.map((s) => (
                  <Line
                    key={s.key}
                    type="linear"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={2.5}
                    dot={series.points.length === 1 ? { r: 4, fill: s.color } : false}
                    activeDot={{ r: 5 }}
                    isAnimationActive={!reduced}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Son değerler (tasarımdaki çizgi sonu etiketleri) — grafik okunamayan durumda da metin olarak. */}
          {last && (
            <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-extrabold">
              {SERIES.map((s) => (
                <span key={s.key} className={s.textClass}>
                  {t("lastValue", { series: t(`series.${s.key}`), value: last[s.key], when: label(last.at) })}
                </span>
              ))}
            </figcaption>
          )}
        </figure>
      )}
    </div>
  )
}
