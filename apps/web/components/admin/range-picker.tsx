"use client"

import { STATS_MAX_DAYS } from "@pati-dostu/validators"
import { useTranslations } from "next-intl"
import { type FormEvent, useState } from "react"

import { Button } from "@/components/ui/button"
import { Link, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

import { istanbulToday, type RangePreset, rangeQuery, type StatsRangeState } from "./stats-range"

type RangePath = "/admin" | "/admin/analytics"

const PRESETS: RangePreset[] = ["today", "7d", "14d", "30d", "custom"]

/**
 * Tarih aralığı seçici (tasarım 07-admin/01): Bugün / 7 gün / 14 gün / 30 gün / Özel bağlantıları (seçili olan mor).
 * "Özel" seçiliyken başlangıç ve bitiş tarihi alanları ve "Uygula" görünür; geçersiz aralıkta (bitiş başlangıçtan önce,
 * gelecekte ya da {@link STATS_MAX_DAYS} günden uzun) alanların altında hata yazar. Seçim adreste tutulur.
 */
export function RangePicker({ pathname, state }: { pathname: RangePath; state: StatsRangeState }) {
  const t = useTranslations("AdminStats")
  return (
    <div className="flex flex-wrap items-center gap-3">
      <nav aria-label={t("rangeLabel")}>
        <ul className="flex flex-wrap overflow-hidden rounded-xl border border-border bg-background">
          {PRESETS.map((preset) => {
            const current = state.preset === preset
            return (
              <li key={preset}>
                <Link
                  href={{ pathname, query: rangeQuery({ preset, from: state.from, to: state.to }) }}
                  aria-current={current ? "true" : undefined}
                  scroll={false}
                  className={cn(
                    "flex min-h-tap items-center px-3.5 text-sm font-extrabold transition-colors sm:px-4",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    current ? "bg-primary text-primary-foreground" : "text-heading hover:bg-smoke"
                  )}
                >
                  {t(`preset.${preset}`)}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      {state.preset === "custom" && <CustomRange key={`${state.from}|${state.to}`} pathname={pathname} state={state} />}
    </div>
  )
}

/** Özel aralık formu: iki tarih alanı + "Uygula"; doğrulama tarayıcıda, sonra adres değişir. */
function CustomRange({ pathname, state }: { pathname: RangePath; state: StatsRangeState }) {
  const t = useTranslations("AdminStats")
  const router = useRouter()
  const [from, setFrom] = useState(state.from)
  const [to, setTo] = useState(state.to)
  const [error, setError] = useState<string | null>(null)
  const today = istanbulToday()

  /** Aralığı doğrular ve adrese yazar. */
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
    if (!from || !to || days < 1 || to > today) return setError(t("rangeInvalid"))
    if (days > STATS_MAX_DAYS) return setError(t("rangeTooLong", { max: STATS_MAX_DAYS }))
    setError(null)
    router.push({ pathname, query: rangeQuery({ preset: "custom", from, to }) }, { scroll: false })
  }

  const field =
    "h-11 rounded-lg border border-input bg-background px-3 text-base text-heading focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive"
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-1">
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm font-extrabold text-heading">
          {t("from")}
          <input
            type="date"
            value={from}
            max={today}
            onChange={(e) => setFrom(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "range-error" : undefined}
            className={field}
          />
        </label>
        <label className="grid gap-1 text-sm font-extrabold text-heading">
          {t("to")}
          <input
            type="date"
            value={to}
            max={today}
            onChange={(e) => setTo(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "range-error" : undefined}
            className={field}
          />
        </label>
        <Button type="submit" variant="outline" className="h-11">
          {t("apply")}
        </Button>
      </div>
      {error && (
        <p id="range-error" role="alert" className="text-sm font-bold text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
