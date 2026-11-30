"use client"

import { Pencil } from "lucide-react"
import { useTranslations } from "next-intl"
import { type FormEvent, useState } from "react"

import { Checkbox } from "@/components/form/checkbox"
import { Field } from "@/components/form/field"
import { Input } from "@/components/form/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  ActiveBadge,
  cleanLocalized,
  FormDialog,
  LocalizedFields,
  SortControls,
  useDictionaryAction,
  useSortable,
} from "./shared"
import type { AdminReason, Localized } from "./types"

/**
 * Sözlük › Red gerekçeleri: ilan reddinde / silmede seçilen hazır gerekçeler. Sıralanabilir; metin (TR + EN — ilan
 * sahibine kendi dilinde gider), aktif / pasif (pasif gerekçe seçilemez; eski kararlar etkilenmez, silme yok).
 */
export function ReasonsTab({ items }: { items: AdminReason[] }) {
  const t = useTranslations("AdminDictionary")
  const { run, status, fail } = useDictionaryAction()
  const sort = useSortable(items, async (ids) => {
    const err = await run("/rejection-reasons/order", "PUT", { ids }, t("orderSaved"))
    if (err) fail(err)
    return !err
  })
  const [editing, setEditing] = useState<AdminReason | null>(null)
  const [label, setLabel] = useState("")
  const [addError, setAddError] = useState<string | null>(null)

  /** Yeni gerekçe. */
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (label.trim().length < 3) return setAddError(t("reasonTooShort"))
    const err = await run(
      "/rejection-reasons",
      "POST",
      { label: { tr: label.trim() } },
      t("reasonAdded", { name: label.trim() })
    )
    if (err) return setAddError(err)
    setLabel("")
    setAddError(null)
  }

  return (
    <div className="min-w-0">
      <div className="p-4">
        <h2 className="text-xl font-extrabold text-heading">{t("reasonsTitle")}</h2>
        <p className="text-sm text-body">{t("reasonsHint")}</p>
      </div>
      <ul className="divide-y divide-border border-t border-border">
        {sort.list.map((r, i) => {
          const rp = sort.rowProps(r)
          return (
            <li key={r.id} {...rp} className={cn("flex items-center gap-3 px-3 py-2.5", rp.className)}>
              <SortControls name={r.label.tr} index={i} count={sort.list.length} onMove={sort.move} />
              <div className="min-w-0 flex-1">
                <p className={cn("font-extrabold", r.active ? "text-heading" : "text-body")}>{r.label.tr}</p>
                {r.label.en && <p className="text-sm text-body">{r.label.en}</p>}
              </div>
              <ActiveBadge active={r.active} />
              <button
                type="button"
                onClick={() => setEditing(r)}
                aria-label={t("editRow", { name: r.label.tr })}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
              >
                <Pencil aria-hidden="true" className="size-4" />
                <span className="max-sm:sr-only">{t("edit")}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <form
        onSubmit={add}
        noValidate
        className="grid gap-3 border-t border-border bg-canvas p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
      >
        <Field id="new-reason" label={t("newReason")} error={addError ?? undefined}>
          {(c) => (
            <Input
              {...c}
              value={label}
              maxLength={120}
              onChange={(e) => {
                setLabel(e.target.value)
                setAddError(null)
              }}
            />
          )}
        </Field>
        <Button type="submit" className={addError ? "sm:mb-7" : undefined}>
          {t("add")}
        </Button>
      </form>
      <p className="border-t border-border px-4 py-3 text-[13px] text-body">{t("reasonsNote")}</p>
      {status}
      {editing && <ReasonDialog reason={editing} onClose={() => setEditing(null)} run={run} />}
    </div>
  )
}

/** Gerekçe düzenle: metin (TR + EN), aktif. */
function ReasonDialog({
  reason,
  onClose,
  run,
}: {
  reason: AdminReason
  onClose: () => void
  run: ReturnType<typeof useDictionaryAction>["run"]
}) {
  const t = useTranslations("AdminDictionary")
  const [label, setLabel] = useState<Localized>(reason.label)
  const [active, setActive] = useState(reason.active)
  return (
    <FormDialog
      title={t("editReason")}
      submitLabel={t("save")}
      onClose={onClose}
      onSubmit={() =>
        run(`/rejection-reasons/${reason.id}`, "PATCH", { label: cleanLocalized(label), active }, t("saved"))
      }
    >
      <LocalizedFields
        id="reason-label"
        label={t("reasonText")}
        value={label}
        onChange={setLabel}
        max={120}
        autoFocus
      />
      <Checkbox
        id="reason-active"
        checked={active}
        onChange={(e) => setActive(e.target.checked)}
        label={t("reasonActiveLabel")}
      />
    </FormDialog>
  )
}
