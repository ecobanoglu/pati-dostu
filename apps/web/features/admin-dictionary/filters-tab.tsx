"use client"

import {
  BANNED_TERMS_IMPORT_MAX,
  bannedTermCategories,
  moderationAreaGroupList,
  type ModerationAreaGroup,
  termMatches,
} from "@pati-dostu/validators"
import { Pencil, Plus, Search, Trash2, Upload } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { type ChangeEvent, type FormEvent, useRef, useState } from "react"

import { ConfirmDialog } from "@/components/dialog/confirm-dialog"
import { Field } from "@/components/form/field"
import { Input, Select, Textarea } from "@/components/form/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Link, useRouter } from "@/i18n/navigation"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

import { dictionaryHref, type DictionaryState } from "./query"
import { FormDialog } from "./shared"
import type { BannedTermPage, ModerationOverview } from "./types"

type Category = (typeof bannedTermCategories)[number]
type Match = (typeof termMatches)[number]
type Term = BannedTermPage["items"][number]

/** Dosya başındaki UTF-8 bayt sırası işaretini (Excel ekler) atar. */
const stripBom = (s: string) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s)

/** CSV hücresindeki kategori yazımları (Türkçe / İngilizce, aksanlı / aksansız). */
const CATEGORY_ALIASES: Record<string, Category> = {
  hakaret: "insult",
  insult: "insult",
  satis: "sale",
  satış: "sale",
  sale: "sale",
  diger: "other",
  diğer: "other",
  other: "other",
}
/** CSV hücresindeki eşleşme yazımları. */
const MATCH_ALIASES: Record<string, Match> = {
  tam: "exact",
  "tam kelime": "exact",
  exact: "exact",
  icerir: "contains",
  içerir: "contains",
  contains: "contains",
}

/**
 * CSV metnini satırlara çözer: `kelime;kategori;eşleşme` (ayraç `;` ya da `,`; kategori ve eşleşme isteğe bağlı —
 * varsayılan Diğer / İçerir). Başlık satırı ("kelime" / "term") ve 2–60 karakter dışındaki kelimeler atlanır.
 */
export function parseTermsCsv(text: string): {
  rows: Array<{ term: string; category: Category; match: Match }>
  invalid: number
} {
  const rows: Array<{ term: string; category: Category; match: Match }> = []
  let invalid = 0
  for (const [i, line] of stripBom(text).split(/\r?\n/).entries()) {
    if (!line.trim()) continue
    const cells = line.split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ""))
    const term = cells[0] ?? ""
    if (i === 0 && ["kelime", "term", "kelime / ifade"].includes(term.toLocaleLowerCase("tr"))) continue
    if (term.length < 2 || term.length > 60) {
      invalid++
      continue
    }
    const category = CATEGORY_ALIASES[(cells[1] ?? "").toLocaleLowerCase("tr")] ?? "other"
    const match = MATCH_ALIASES[(cells[2] ?? "").toLocaleLowerCase("tr")] ?? "contains"
    rows.push({ term, category, match })
  }
  return { rows, invalid }
}

/**
 * Sözlük › İçerik filtreleri (tasarım 07-admin/09): "Nasıl çalışır?" şeridi; solda Kalıp kuralları (aç/kapat
 * anahtarı, alan çipleri — İlan, Yorum, Konu, Mesaj; son 7 gündeki engel sayısı) ve Yasaklı kelimeler (CSV içe
 * aktar, + Kelime ekle, arama, kategori çipleri, tablo, Düzenle / Sil); sağda Filtreyi dene ve Son 7 gün (karar:
 * yalnız engellenen sayılır). Değişiklik filtreye hemen yansır.
 */
export function FiltersTab({
  overview,
  terms,
  state,
}: {
  overview: ModerationOverview
  terms: BannedTermPage
  state: DictionaryState
}) {
  const t = useTranslations("AdminDictionary.filters")
  const format = useFormatter()
  const router = useRouter()
  const errorMessage = useErrorMessage()
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [editing, setEditing] = useState<Term | "new" | null>(null)
  const [q, setQ] = useState(state.termQuery)
  const fileRef = useRef<HTMLInputElement>(null)

  /** İstek gönderir; başarıda bildirim + sayfa yenileme, hatada çevrilmiş metin döner. */
  const send = async (path: string, method: string, body: unknown, done?: string): Promise<string | null> => {
    const { error } = await apiFetch(`/admin/moderation${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (error) return errorMessage(error.code, error.details)
    if (done) setNotice({ ok: true, text: done })
    router.refresh()
    return null
  }

  /** Kural anahtarı ya da alan çipi. */
  const patchRule = async (id: string, body: { enabled?: boolean; areas?: ModerationAreaGroup[] }, done: string) => {
    const err = await send(`/rules/${id}`, "PATCH", body, done)
    if (err) setNotice({ ok: false, text: err })
  }

  /** CSV dosyası seçildi: çözümle ve içe aktar. */
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    const { rows, invalid } = parseTermsCsv(await file.text())
    if (rows.length === 0) return setNotice({ ok: false, text: t("importEmpty") })
    if (rows.length > BANNED_TERMS_IMPORT_MAX) {
      return setNotice({ ok: false, text: t("importTooMany", { max: BANNED_TERMS_IMPORT_MAX }) })
    }
    const { data, error } = await apiFetch<{ added: number; skipped: number }>("/admin/moderation/terms/import", {
      method: "POST",
      body: JSON.stringify({ rows }),
    })
    if (error || !data) return setNotice({ ok: false, text: errorMessage(error?.code, error?.details) })
    setNotice({ ok: true, text: t("imported", { added: data.added, skipped: data.skipped + invalid }) })
    router.refresh()
  }

  const totalPages = Math.max(1, Math.ceil(terms.total / terms.pageSize))
  const allCount = terms.counts.insult + terms.counts.sale + terms.counts.other

  return (
    <div className="grid gap-5 bg-canvas p-4 lg:p-5">
      <p className="rounded-card bg-smoke px-4 py-3 text-[15px] text-heading">
        <span className="font-extrabold">{t("howTitle")}</span> {t("howText")}
      </p>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 gap-5">
          {/* Kalıp kuralları */}
          <section
            aria-labelledby="rules-title"
            className="overflow-hidden rounded-card border border-border bg-background"
          >
            <div className="p-4">
              <h2 id="rules-title" className="text-xl font-extrabold text-heading">
                {t("rulesTitle")}
              </h2>
              <p className="text-sm text-body">{t("rulesHint")}</p>
            </div>
            <table className="w-full text-left text-[15px]">
              <caption className="sr-only">{t("rulesTitle")}</caption>
              <thead className="bg-canvas text-[13px] font-extrabold text-body">
                <tr>
                  <th scope="col" className="w-20 py-3 pr-4 pl-4">
                    {t("colOn")}
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    {t("colRule")}
                  </th>
                  <th scope="col" className="py-3 pr-4 max-md:sr-only">
                    {t("colAreas")}
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right">
                    {t("col7d")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {overview.rules.map((r) => {
                  const name = t(`rules.${r.kind}.name`)
                  return (
                    <tr key={r.id} className="align-top md:align-middle">
                      <td className="w-20 py-3 pr-4 pl-4">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={r.enabled}
                          aria-label={t("toggleRule", { name })}
                          onClick={() =>
                            void patchRule(r.id, { enabled: !r.enabled }, t(r.enabled ? "ruleOff" : "ruleOn", { name }))
                          }
                          className={cn(
                            "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                            r.enabled ? "bg-primary" : "bg-input/60"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "inline-block size-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none",
                              r.enabled ? "translate-x-6" : "translate-x-1"
                            )}
                          />
                        </button>
                      </td>
                      <td className="py-3 pr-4">
                        <p className={cn("font-extrabold", r.enabled ? "text-heading" : "text-body")}>{name}</p>
                        <p className="text-sm text-body">{t(`rules.${r.kind}.hint`)}</p>
                        <AreaChips className="mt-2 md:hidden" rule={r} onToggle={patchRule} />
                      </td>
                      <td className="py-3 pr-4 max-md:hidden">
                        <AreaChips rule={r} onToggle={patchRule} />
                      </td>
                      <td className="py-3 pr-4 text-right font-extrabold tabular-nums">{format.number(r.hits7d)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>

          {/* Yasaklı kelimeler */}
          <section
            aria-labelledby="terms-title"
            className="overflow-hidden rounded-card border border-border bg-background"
          >
            <div className="grid gap-3 p-4">
              <div>
                <h2 id="terms-title" className="text-xl font-extrabold text-heading">
                  {t("termsTitle")}
                </h2>
                <p className="text-sm text-body">{t("termsHint")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload aria-hidden="true" />
                  {t("importCsv")}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  aria-label={t("importCsv")}
                  tabIndex={-1}
                  onChange={(e) => void onFile(e)}
                />
                <Button
                  type="button"
                  variant="outline-primary"
                  className="border-dashed"
                  onClick={() => setEditing("new")}
                >
                  <Plus aria-hidden="true" />
                  {t("addTerm")}
                </Button>
              </div>
              <p className="text-xs text-body">{t("csvHint")}</p>
              <form
                role="search"
                className="relative"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault()
                  router.push(dictionaryHref({ ...state, termQuery: q.trim(), termPage: 1 }))
                }}
              >
                <label htmlFor="term-search" className="sr-only">
                  {t("searchTerm")}
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-body"
                />
                <Input
                  id="term-search"
                  type="search"
                  value={q}
                  maxLength={60}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("searchTerm")}
                  className="pl-10"
                />
              </form>
              <nav aria-label={t("categoryFilter")}>
                <ul className="flex flex-wrap gap-1.5">
                  {([null, ...bannedTermCategories] as Array<Category | null>).map((c) => {
                    const active = state.termCategory === c
                    return (
                      <li key={c ?? "all"}>
                        <Link
                          href={dictionaryHref({ ...state, termCategory: c, termPage: 1 })}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "inline-flex min-h-tap items-center gap-1 rounded-full px-4 text-sm font-extrabold",
                            active ? "bg-primary text-primary-foreground" : "bg-smoke text-heading hover:bg-smoke-2"
                          )}
                        >
                          {c ? t(`categories.${c}`) : t("allCategories")}{" "}
                          <span className={active ? undefined : "text-body"}>{c ? terms.counts[c] : allCount}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </div>
            {terms.items.length === 0 ? (
              <p className="border-t border-border px-4 py-8 text-center text-body">{t("noTerms")}</p>
            ) : (
              <table className="w-full text-left text-[15px]">
                <caption className="sr-only">{t("termsTitle")}</caption>
                <thead className="bg-canvas text-[13px] font-extrabold text-body">
                  <tr>
                    <th scope="col" className="py-3 pl-4">
                      {t("colTerm")}
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      {t("colCategory")}
                    </th>
                    <th scope="col" className="py-3 pr-4 max-sm:hidden">
                      {t("colMatch")}
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      <span className="sr-only">{t("colActions")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {terms.items.map((x) => (
                    <tr key={x.id}>
                      <td className="py-2.5 pl-4 font-mono font-bold break-all text-heading">{x.label}</td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-extrabold text-heading">
                          {t(`categories.${x.category}`)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-body max-sm:hidden">{t(`matches.${x.match}`)}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => setEditing(x)}
                          aria-label={t("editTermRow", { term: x.label })}
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                          <span className="max-sm:sr-only">{t("edit")}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {totalPages > 1 && (
              <nav
                aria-label={t("pagination")}
                className="flex items-center justify-between border-t border-border px-4 py-3"
              >
                <span className="text-sm text-body">{t("pageOf", { page: state.termPage, total: totalPages })}</span>
                <span className="flex gap-2">
                  {state.termPage > 1 && (
                    <Link
                      href={dictionaryHref({ ...state, termPage: state.termPage - 1 })}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {t("previous")}
                    </Link>
                  )}
                  {state.termPage < totalPages && (
                    <Link
                      href={dictionaryHref({ ...state, termPage: state.termPage + 1 })}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {t("next")}
                    </Link>
                  )}
                </span>
              </nav>
            )}
          </section>
          <p
            role="status"
            className={cn(
              "text-sm font-bold",
              notice ? "" : "sr-only",
              notice?.ok ? "text-success-text" : "text-destructive"
            )}
          >
            {notice?.text}
          </p>
        </div>

        <div className="grid min-w-0 gap-5">
          <TryBox />
          <section aria-labelledby="stats-title" className="rounded-card border border-border bg-background p-5">
            <h2 id="stats-title" className="text-xl font-extrabold text-heading">
              {t("statsTitle")}
            </h2>
            <dl className="mt-3 divide-y divide-border border-t border-border">
              <div className="flex items-center justify-between py-3">
                <dt className="text-body">{t("statBlocked")}</dt>
                <dd className="font-extrabold text-heading tabular-nums">{format.number(overview.blocked7d)}</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-body">{t("statTerms")}</dt>
                <dd className="font-extrabold text-heading tabular-nums">{format.number(overview.termHits7d)}</dd>
              </div>
            </dl>
            <p className="text-[13px] text-body">{t("statsNote")}</p>
          </section>
        </div>
      </div>

      {editing && (
        <TermDialog
          term={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          send={send}
          onDeleted={(text) => setNotice({ ok: true, text })}
        />
      )}
    </div>
  )
}

/** Kuralın alan çipleri: basılınca alan açılır / kapanır (aria-pressed). */
function AreaChips({
  rule,
  onToggle,
  className,
}: {
  rule: ModerationOverview["rules"][number]
  onToggle: (id: string, body: { areas: ModerationAreaGroup[] }, done: string) => Promise<void>
  className?: string
}) {
  const t = useTranslations("AdminDictionary.filters")
  const name = t(`rules.${rule.kind}.name`)
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {moderationAreaGroupList.map((a) => {
        const on = rule.areas.includes(a)
        const next = on ? rule.areas.filter((x) => x !== a) : [...rule.areas, a]
        return (
          <button
            key={a}
            type="button"
            aria-pressed={on}
            aria-label={t("toggleArea", { rule: name, area: t(`areas.${a}`) })}
            onClick={() =>
              void onToggle(
                rule.id,
                { areas: next },
                t(on ? "areaOff" : "areaOn", { rule: name, area: t(`areas.${a}`) })
              )
            }
            className={cn(
              "inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-extrabold",
              on
                ? "border-transparent bg-smoke text-primary"
                : "border-dashed border-input text-body hover:border-primary"
            )}
          >
            {t(`areas.${a}`)}
          </button>
        )
      })}
    </span>
  )
}

/**
 * "Filtreyi dene": alan seçimi + metin; kurallar kaydetmeden ve saymadan denenir. Engellenirse eşleşen kural (yasaklı
 * kelimede kelimenin kendisi) ve kullanıcıya gösterilecek mesaj (web çevirisinden — karar) gösterilir.
 */
function TryBox() {
  const t = useTranslations("AdminDictionary.filters")
  const te = useTranslations("Errors")
  const errorMessage = useErrorMessage()
  const [text, setText] = useState("")
  const [area, setArea] = useState<ModerationAreaGroup>("comment")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ blocked: boolean; reason: string | null; term: string | null } | null>(null)
  const [error, setError] = useState<string | null>(null)

  /** Dener. */
  const run = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return setError(t("tryEmpty"))
    setBusy(true)
    const { data, error: err } = await apiFetch<{ blocked: boolean; reason: string | null; term: string | null }>(
      "/admin/moderation/test",
      { method: "POST", body: JSON.stringify({ text, area }) }
    )
    setBusy(false)
    if (err || !data) return setError(errorMessage(err?.code))
    setError(null)
    setResult(data)
  }

  const reasonKey = result?.reason ? `CONTENT_BLOCKED_${result.reason.toUpperCase()}` : null
  return (
    <section aria-labelledby="try-title" className="rounded-card border border-border bg-background p-5">
      <h2 id="try-title" className="text-xl font-extrabold text-heading">
        {t("tryTitle")}
      </h2>
      <form onSubmit={run} noValidate className="mt-3 grid gap-3">
        <Field id="try-area" label={t("tryArea")}>
          {(c) => (
            <Select {...c} value={area} onChange={(e) => setArea(e.target.value as ModerationAreaGroup)}>
              {moderationAreaGroupList.map((a) => (
                <option key={a} value={a}>
                  {t(`areas.${a}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="try-text" label={t("tryText")} error={error ?? undefined}>
          {(c) => (
            <Textarea
              {...c}
              value={text}
              maxLength={5000}
              className="min-h-24"
              placeholder={t("tryPlaceholder")}
              onChange={(e) => {
                setText(e.target.value)
                setResult(null)
                setError(null)
              }}
            />
          )}
        </Field>
        <Button type="submit" disabled={busy}>
          {t("tryButton")}
        </Button>
      </form>
      <div aria-live="polite">
        {result && (
          <div
            className={cn(
              "mt-3 grid gap-1 rounded-xl px-4 py-3 text-sm",
              result.blocked ? "bg-danger-soft text-heading" : "bg-success-soft text-success-text"
            )}
          >
            <p className="font-extrabold">{result.blocked ? t("resultBlocked") : t("resultAllowed")}</p>
            {result.blocked && result.reason && (
              <>
                <p>
                  {t("matchedRule")}{" "}
                  <span className="font-bold">
                    {result.reason === "banned_term" ? t("bannedTerm") : t(`rules.${result.reason}.name` as never)}
                  </span>
                  {result.term && <> → “{result.term}”</>}
                </p>
                <p>
                  {t("userMessage")} “
                  {reasonKey && te.has(reasonKey as never) ? te(reasonKey as never) : te("CONTENT_BLOCKED")}”
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/** Kelime ekle / düzenle (düzenlemede sil — onaylı). */
function TermDialog({
  term,
  onClose,
  send,
  onDeleted,
}: {
  term: Term | null
  onClose: () => void
  send: (path: string, method: string, body: unknown, done?: string) => Promise<string | null>
  onDeleted: (text: string) => void
}) {
  const t = useTranslations("AdminDictionary.filters")
  const [value, setValue] = useState(term?.label ?? "")
  const [category, setCategory] = useState<Category>(term?.category ?? "sale")
  const [match, setMatch] = useState<Match>(term?.match ?? "contains")
  const [confirm, setConfirm] = useState(false)
  const [removing, setRemoving] = useState(false)
  return (
    <>
      <FormDialog
        title={term ? t("editTerm", { term: term.label }) : t("addTerm")}
        submitLabel={term ? t("save") : t("add")}
        onClose={onClose}
        onSubmit={() => {
          if (value.trim().length < 2) return Promise.resolve(t("termTooShort"))
          const body = { term: value.trim(), category, match }
          return term
            ? send(`/terms/${term.id}`, "PUT", body, t("termSaved", { term: value.trim() }))
            : send("/terms", "POST", body, t("termAdded", { term: value.trim() }))
        }}
      >
        <Field id="term-value" label={t("colTerm")} required description={t("termHint")}>
          {(c) => <Input {...c} autoFocus value={value} maxLength={60} onChange={(e) => setValue(e.target.value)} />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="term-category" label={t("colCategory")}>
            {(c) => (
              <Select {...c} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {bannedTermCategories.map((x) => (
                  <option key={x} value={x}>
                    {t(`categories.${x}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field id="term-match" label={t("colMatch")}>
            {(c) => (
              <Select {...c} value={match} onChange={(e) => setMatch(e.target.value as Match)}>
                {termMatches.map((x) => (
                  <option key={x} value={x}>
                    {t(`matches.${x}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <p className="text-sm text-body">{t("matchHint")}</p>
        {term && (
          <Button
            type="button"
            variant="destructive-ghost"
            className="justify-self-start"
            onClick={() => setConfirm(true)}
          >
            <Trash2 aria-hidden="true" />
            {t("deleteTerm")}
          </Button>
        )}
      </FormDialog>
      {term && (
        <ConfirmDialog
          open={confirm}
          title={t("deleteTermTitle")}
          text={t("deleteTermText", { term: term.label })}
          confirmLabel={t("delete")}
          cancelLabel={t("cancel")}
          destructive
          pending={removing}
          onConfirm={async () => {
            setRemoving(true)
            const err = await send(`/terms/${term.id}`, "DELETE", undefined)
            setRemoving(false)
            setConfirm(false)
            if (!err) {
              onDeleted(t("termDeleted", { term: term.label }))
              onClose()
            }
          }}
          onCancel={() => setConfirm(false)}
        />
      )}
    </>
  )
}
