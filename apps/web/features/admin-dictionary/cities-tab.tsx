"use client"

import { Pencil, Search, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { type FormEvent, useState } from "react"

import { ConfirmDialog } from "@/components/dialog/confirm-dialog"
import { Field } from "@/components/form/field"
import { Input } from "@/components/form/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

import { dictionaryHref } from "./query"
import { FormDialog, useDictionaryAction } from "./shared"
import type { AdminCity, AdminDistrict } from "./types"

/**
 * Sözlük › Şehir / ilçe (karar): 81 il salt okunur (plaka sırası, arama); seçili ilin ilçeleri — adres parçası, ilan
 * sayısı, "Adını düzelt" (adres parçası değişmez), ilanı olmayan ilçede Sil; altta "Yeni ilçe".
 */
export function CitiesTab({
  cities,
  selected,
  districts,
}: {
  cities: AdminCity[]
  selected: AdminCity | null
  districts: AdminDistrict[]
}) {
  const t = useTranslations("AdminDictionary")
  const { run, status, fail } = useDictionaryAction()
  const [query, setQuery] = useState("")
  const [renaming, setRenaming] = useState<AdminDistrict | null>(null)
  const [removing, setRemoving] = useState<AdminDistrict | null>(null)
  const [pending, setPending] = useState(false)
  const [name, setName] = useState("")
  const [addError, setAddError] = useState<string | null>(null)
  const q = query.trim().toLocaleLowerCase("tr")
  const shown = q
    ? cities.filter((c) => c.name.toLocaleLowerCase("tr").includes(q) || String(c.plateCode).padStart(2, "0") === q)
    : cities

  /** Yeni ilçe. */
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selected) return
    if (name.trim().length < 2) return setAddError(t("nameTooShort"))
    const err = await run(
      `/cities/${selected.id}/districts`,
      "POST",
      { name: name.trim() },
      t("districtAdded", { name: name.trim() })
    )
    if (err) return setAddError(err)
    setName("")
    setAddError(null)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)]">
      <section aria-labelledby="cities-title" className="border-border p-4 lg:border-r">
        <h2 id="cities-title" className="px-2 pb-2 text-sm font-extrabold text-body">
          {t("citiesTitle")}
        </h2>
        <label htmlFor="city-search" className="sr-only">
          {t("searchCity")}
        </label>
        <div className="relative mb-2">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-body"
          />
          <Input
            id="city-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchCity")}
            className="pl-10"
          />
        </div>
        <ul className="grid max-h-80 gap-0.5 overflow-y-auto lg:max-h-[560px]">
          {shown.map((c) => {
            const active = selected?.id === c.id
            return (
              <li key={c.id}>
                <Link
                  href={dictionaryHref({ tab: "cities", city: c.slug })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-tap items-center justify-between gap-3 rounded-xl px-3 font-bold",
                    active ? "bg-smoke text-primary" : "text-heading hover:bg-canvas"
                  )}
                >
                  <span>
                    <span className="mr-2 text-xs text-body tabular-nums">{String(c.plateCode).padStart(2, "0")}</span>
                    {c.name}
                  </span>
                  <span className="text-xs text-body">{t("districtCount", { count: c.districtCount })}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {selected ? (
        <section aria-labelledby="districts-title" className="min-w-0 border-t border-border lg:border-t-0">
          <div className="p-4">
            <h2 id="districts-title" className="text-xl font-extrabold text-heading">
              {t("districtsTitle", { city: selected.name })}
            </h2>
            <p className="text-sm text-body">{t("districtsHint")}</p>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            {districts.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-heading">{d.name}</p>
                  <p className="font-mono text-xs text-body">{d.slug}</p>
                </div>
                <span className="text-sm whitespace-nowrap text-body tabular-nums">
                  {t("listingCount", { count: d.listingCount })}
                </span>
                <button
                  type="button"
                  onClick={() => setRenaming(d)}
                  aria-label={t("renameRow", { name: d.name })}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  <span className="max-sm:sr-only">{t("rename")}</span>
                </button>
                {d.listingCount === 0 ? (
                  <button
                    type="button"
                    onClick={() => setRemoving(d)}
                    aria-label={t("deleteRow", { name: d.name })}
                    className="inline-flex size-tap items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                ) : (
                  <span className="size-tap" aria-hidden="true" />
                )}
              </li>
            ))}
          </ul>
          <form
            onSubmit={add}
            noValidate
            className="grid gap-3 border-t border-border bg-canvas p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
          >
            <Field id="new-district" label={t("newDistrict")} error={addError ?? undefined}>
              {(c) => (
                <Input
                  {...c}
                  value={name}
                  maxLength={60}
                  onChange={(e) => {
                    setName(e.target.value)
                    setAddError(null)
                  }}
                />
              )}
            </Field>
            <Button type="submit" className={addError ? "sm:mb-7" : undefined}>
              {t("add")}
            </Button>
          </form>
          <p className="border-t border-border px-4 py-3 text-[13px] text-body">{t("districtsNote")}</p>
        </section>
      ) : (
        <p className="p-6 text-body">{t("chooseCity")}</p>
      )}

      {status}

      {renaming && (
        <RenameDialog
          district={renaming}
          onClose={() => setRenaming(null)}
          onSubmit={(value) => run(`/districts/${renaming.id}`, "PATCH", { name: value }, t("saved"))}
        />
      )}
      <ConfirmDialog
        open={removing !== null}
        title={t("deleteDistrictTitle")}
        text={t("deleteDistrictText", { name: removing?.name ?? "" })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        destructive
        pending={pending}
        onConfirm={async () => {
          if (!removing) return
          setPending(true)
          const err = await run(
            `/districts/${removing.id}`,
            "DELETE",
            undefined,
            t("districtDeleted", { name: removing.name })
          )
          setPending(false)
          setRemoving(null)
          if (err) fail(err)
        }}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}

/** İlçe adını düzelt. */
function RenameDialog({
  district,
  onClose,
  onSubmit,
}: {
  district: AdminDistrict
  onClose: () => void
  onSubmit: (name: string) => Promise<string | null>
}) {
  const t = useTranslations("AdminDictionary")
  const [name, setName] = useState(district.name)
  return (
    <FormDialog
      title={t("renameTitle", { name: district.name })}
      submitLabel={t("save")}
      onClose={onClose}
      onSubmit={() => (name.trim().length < 2 ? Promise.resolve(t("nameTooShort")) : onSubmit(name.trim()))}
    >
      <Field id="district-name" label={t("name")} required>
        {(c) => <Input {...c} autoFocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <p className="text-sm text-body">{t("slugFixed", { slug: district.slug })}</p>
    </FormDialog>
  )
}
