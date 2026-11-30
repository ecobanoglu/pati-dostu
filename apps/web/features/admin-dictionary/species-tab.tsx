"use client"

import { breedSizes, speciesIcons } from "@pati-dostu/validators"
import { Pencil, Plus, Search, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { type FormEvent, useState } from "react"

import { ConfirmDialog } from "@/components/dialog/confirm-dialog"
import { Checkbox } from "@/components/form/checkbox"
import { Field } from "@/components/form/field"
import { Input, Select } from "@/components/form/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

import { dictionaryHref } from "./query"
import {
  ActiveBadge,
  cleanLocalized,
  FormDialog,
  LocalizedFields,
  SortControls,
  useDictionaryAction,
  useSortable,
} from "./shared"
import type { AdminBreed, AdminSpecies, Localized } from "./types"

type Size = (typeof breedSizes)[number]

/**
 * Sözlük › Türler ve ırklar (tasarım 07-admin/07): solda türler (ırk sayısıyla; sıralanabilir; "+ Tür ekle"), sağda
 * seçili türün ırkları — arama, sürükleyerek / oklarla sıralama (sıra ilan formundaki listeyi belirler), adres
 * parçası, varsayılan boyut, ilan sayısı, durum, Düzenle; "Melez / Bilinmiyor" sabit satır; altta "Yeni ırk" formu.
 * İlanı olan ırk silinemez, pasife alınır.
 */
export function SpeciesTab({
  species,
  selected,
  breeds,
}: {
  species: AdminSpecies[]
  selected: AdminSpecies | null
  breeds: AdminBreed[]
}) {
  const t = useTranslations("AdminDictionary")
  const tl = useTranslations("Listing")
  const { run, status, fail } = useDictionaryAction()
  const [query, setQuery] = useState("")
  const [speciesDialog, setSpeciesDialog] = useState<"new" | AdminSpecies | null>(null)
  const [editing, setEditing] = useState<AdminBreed | null>(null)
  const [newName, setNewName] = useState("")
  const [newSize, setNewSize] = useState<Size | "">("")
  const [addError, setAddError] = useState<string | null>(null)

  const speciesSort = useSortable(species, async (ids) => {
    const err = await run("/species/order", "PUT", { ids }, t("orderSaved"))
    if (err) fail(err)
    return !err
  })
  const mixed = breeds.filter((b) => b.isMixed)
  const breedSort = useSortable(
    breeds.filter((b) => !b.isMixed),
    async (ids) => {
      if (!selected) return false
      const err = await run(`/species/${selected.id}/breeds/order`, "PUT", { ids }, t("orderSaved"))
      if (err) fail(err)
      return !err
    }
  )
  const q = query.trim().toLocaleLowerCase("tr")
  const visible = q
    ? breedSort.list.filter((b) =>
        [b.name.tr, b.name.en ?? "", b.slug].some((x) => x.toLocaleLowerCase("tr").includes(q))
      )
    : breedSort.list
  const sizeLabel = (s: Size | null) => (s ? tl(`size.${s}`) : "—")

  /** "Yeni ırk" formu. */
  const addBreed = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selected) return
    if (newName.trim().length < 2) return setAddError(t("nameTooShort"))
    const err = await run(
      `/species/${selected.id}/breeds`,
      "POST",
      { name: { tr: newName.trim() }, size: newSize || null },
      t("breedAdded", { name: newName.trim() })
    )
    if (err) return setAddError(err)
    setNewName("")
    setNewSize("")
    setAddError(null)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)]">
      {/* Türler */}
      <section aria-labelledby="species-title" className="border-border p-4 lg:border-r">
        <h2 id="species-title" className="px-2 pb-2 text-sm font-extrabold text-body">
          {t("speciesTitle")}
        </h2>
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:gap-1 lg:overflow-visible">
          {speciesSort.list.map((s, i) => {
            const active = selected?.id === s.id
            return (
              <li
                key={s.id}
                {...speciesSort.rowProps(s)}
                className={cn("flex shrink-0 items-center gap-1 lg:pr-1", speciesSort.rowProps(s).className)}
              >
                <Link
                  href={dictionaryHref({ tab: "species", species: s.slug })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-tap flex-1 items-center justify-between gap-3 rounded-xl px-3 font-extrabold whitespace-nowrap",
                    active ? "bg-smoke text-primary" : "text-heading hover:bg-canvas"
                  )}
                >
                  {s.name.tr}
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-heading">
                    {t("breedCount", { count: s.breedCount })}
                  </span>
                </Link>
                <span className="max-lg:hidden">
                  <SortControls name={s.name.tr} index={i} count={species.length} onMove={speciesSort.move} />
                </span>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          onClick={() => setSpeciesDialog("new")}
          className="mt-3 flex min-h-tap w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary font-extrabold text-primary hover:bg-smoke"
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("addSpecies")}
        </button>
      </section>

      {/* Irklar */}
      {selected ? (
        <section aria-labelledby="breeds-title" className="min-w-0 border-t border-border lg:border-t-0">
          <div className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <h2 id="breeds-title" className="text-xl font-extrabold text-heading">
                {t("breedsTitle", { species: selected.name.tr })}
              </h2>
              <p className="text-sm text-body">{t("breedsHint")}</p>
              <button
                type="button"
                onClick={() => setSpeciesDialog(selected)}
                className="mt-1 inline-flex min-h-tap items-center gap-1.5 text-sm font-extrabold text-primary hover:underline"
              >
                <Pencil aria-hidden="true" className="size-4" />
                {t("editSpecies", { species: selected.name.tr })}
              </button>
            </div>
            <div className="relative w-full sm:w-56">
              <label htmlFor="breed-search" className="sr-only">
                {t("searchBreed")}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-body"
              />
              <Input
                id="breed-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchBreed")}
                className="pl-10"
              />
            </div>
          </div>

          <table className="w-full text-left text-[15px]">
            <caption className="sr-only">{t("breedsTitle", { species: selected.name.tr })}</caption>
            <thead className="bg-canvas text-[13px] font-extrabold text-body">
              <tr>
                <th scope="col" className="w-24 py-3 pl-3">
                  <span className="sr-only">{t("colOrder")}</span>
                </th>
                <th scope="col" className="py-3 pr-4">
                  {t("colBreed")}
                </th>
                <th scope="col" className="py-3 pr-4 max-md:hidden">
                  {t("colSlug")}
                </th>
                <th scope="col" className="py-3 pr-4 max-md:hidden">
                  {t("colSize")}
                </th>
                <th scope="col" className="py-3 pr-4 text-right">
                  {t("colListings")}
                </th>
                <th scope="col" className="py-3 pr-4 max-sm:hidden">
                  {t("colStatus")}
                </th>
                <th scope="col" className="py-3 pr-3">
                  <span className="sr-only">{t("colActions")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((b) => {
                const index = breedSort.list.indexOf(b)
                const rp = breedSort.rowProps(b)
                return (
                  <tr key={b.id} {...(q ? {} : rp)} className={cn(!q && rp.className)}>
                    <td className="py-2 pl-3">
                      {!q && (
                        <SortControls
                          name={b.name.tr}
                          index={index}
                          count={breedSort.list.length}
                          onMove={breedSort.move}
                        />
                      )}
                    </td>
                    <td className="py-2 pr-4 font-extrabold text-heading">
                      {b.name.tr}
                      {b.name.en && <span className="block text-xs font-bold text-body">{b.name.en}</span>}
                    </td>
                    <td className="py-2 pr-4 font-mono text-sm text-body max-md:hidden">{b.slug}</td>
                    <td className="py-2 pr-4 text-body max-md:hidden">{sizeLabel(b.size)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{b.listingCount}</td>
                    <td className="py-2 pr-4 max-sm:hidden">
                      <ActiveBadge active={b.active} />
                    </td>
                    <td className="py-2 pr-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(b)}
                        aria-label={t("editRow", { name: b.name.tr })}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        <span className="max-sm:sr-only">{t("edit")}</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
              {mixed.map((b) => (
                <tr key={b.id} className="bg-canvas/60">
                  <td />
                  <td className="py-3 pr-4 font-extrabold text-heading">
                    {b.name.tr}{" "}
                    <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs text-heading">{t("fixed")}</span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-sm text-body max-md:hidden">{b.slug}</td>
                  <td className="py-3 pr-4 text-body max-md:hidden">—</td>
                  <td className="py-3 pr-4 text-right tabular-nums">{b.listingCount}</td>
                  <td className="py-3 pr-4 max-sm:hidden">
                    <ActiveBadge active />
                  </td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
          {q && visible.length === 0 && <p className="px-4 py-6 text-body">{t("noBreedMatch")}</p>}

          <form
            onSubmit={addBreed}
            noValidate
            className="grid gap-3 border-t border-border bg-canvas p-4 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-end"
          >
            <Field id="new-breed" label={t("newBreed")} error={addError ?? undefined}>
              {(c) => (
                <Input
                  {...c}
                  value={newName}
                  maxLength={60}
                  placeholder={t("newBreedPlaceholder")}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    setAddError(null)
                  }}
                />
              )}
            </Field>
            <Field id="new-breed-size" label={t("defaultSize")}>
              {(c) => (
                <Select {...c} value={newSize} onChange={(e) => setNewSize(e.target.value as Size | "")}>
                  <option value="">—</option>
                  {breedSizes.map((s) => (
                    <option key={s} value={s}>
                      {tl(`size.${s}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Button type="submit" className={addError ? "sm:mb-7" : undefined}>
              {t("add")}
            </Button>
          </form>
          <p className="border-t border-border px-4 py-3 text-[13px] text-body">{t("breedsNote")}</p>
        </section>
      ) : (
        <p className="p-6 text-body">{t("noSpecies")}</p>
      )}

      {status}

      {speciesDialog && (
        <SpeciesDialog
          species={speciesDialog === "new" ? null : speciesDialog}
          onClose={() => setSpeciesDialog(null)}
          run={run}
        />
      )}
      {editing && <BreedDialog breed={editing} onClose={() => setEditing(null)} run={run} />}
    </div>
  )
}

type Run = ReturnType<typeof useDictionaryAction>["run"]

/** Tür ekle / düzenle: ad (TR + EN), ikon; eklerken isteğe bağlı adres parçası. */
function SpeciesDialog({ species, onClose, run }: { species: AdminSpecies | null; onClose: () => void; run: Run }) {
  const t = useTranslations("AdminDictionary")
  const [name, setName] = useState<Localized>(species?.name ?? { tr: "" })
  const [icon, setIcon] = useState(species?.icon ?? "paw-print")
  const [slug, setSlug] = useState("")
  return (
    <FormDialog
      title={species ? t("editSpecies", { species: species.name.tr }) : t("addSpecies")}
      submitLabel={species ? t("save") : t("add")}
      onClose={onClose}
      onSubmit={() =>
        species
          ? run(`/species/${species.id}`, "PATCH", { name: cleanLocalized(name), icon }, t("saved"))
          : run(
              "/species",
              "POST",
              { name: cleanLocalized(name), icon, ...(slug.trim() ? { slug: slug.trim() } : {}) },
              t("speciesAdded", { name: name.tr.trim() })
            )
      }
    >
      <LocalizedFields id="species-name" label={t("name")} value={name} onChange={setName} autoFocus />
      <Field id="species-icon" label={t("icon")}>
        {(c) => (
          <Select {...c} value={icon} onChange={(e) => setIcon(e.target.value)}>
            {speciesIcons.map((i) => (
              <option key={i} value={i}>
                {t(`icons.${i}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {species ? (
        <p className="text-sm text-body">{t("slugFixed", { slug: species.slug })}</p>
      ) : (
        <Field id="species-slug" label={t("slug")} description={t("slugHint")}>
          {(c) => <Input {...c} value={slug} maxLength={60} onChange={(e) => setSlug(e.target.value)} />}
        </Field>
      )}
    </FormDialog>
  )
}

/** Irk düzenle: ad (TR + EN), varsayılan boyut, aktif; ilanı yoksa silinebilir (onaylı). */
function BreedDialog({ breed, onClose, run }: { breed: AdminBreed; onClose: () => void; run: Run }) {
  const t = useTranslations("AdminDictionary")
  const tl = useTranslations("Listing")
  const [name, setName] = useState<Localized>(breed.name)
  const [size, setSize] = useState<Size | "">(breed.size ?? "")
  const [active, setActive] = useState(breed.active)
  const [confirm, setConfirm] = useState(false)
  const [removing, setRemoving] = useState(false)
  return (
    <>
      <FormDialog
        title={t("editBreed", { name: breed.name.tr })}
        submitLabel={t("save")}
        onClose={onClose}
        onSubmit={() =>
          run(`/breeds/${breed.id}`, "PATCH", { name: cleanLocalized(name), size: size || null, active }, t("saved"))
        }
      >
        <LocalizedFields id="breed-name" label={t("name")} value={name} onChange={setName} autoFocus />
        <Field id="breed-size" label={t("defaultSize")}>
          {(c) => (
            <Select {...c} value={size} onChange={(e) => setSize(e.target.value as Size | "")}>
              <option value="">—</option>
              {breedSizes.map((s) => (
                <option key={s} value={s}>
                  {tl(`size.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Checkbox
          id="breed-active"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          label={t("activeLabel")}
        />
        <p className="text-sm text-body">{t("slugFixed", { slug: breed.slug })}</p>
        {breed.listingCount === 0 ? (
          <Button
            type="button"
            variant="destructive-ghost"
            className="justify-self-start"
            onClick={() => setConfirm(true)}
          >
            <Trash2 aria-hidden="true" />
            {t("deleteBreed")}
          </Button>
        ) : (
          <p className="text-sm text-body">{t("breedInUse", { count: breed.listingCount })}</p>
        )}
      </FormDialog>
      <ConfirmDialog
        open={confirm}
        title={t("deleteBreedTitle")}
        text={t("deleteBreedText", { name: breed.name.tr })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        destructive
        pending={removing}
        onConfirm={async () => {
          setRemoving(true)
          await run(`/breeds/${breed.id}`, "DELETE", undefined, t("breedDeleted", { name: breed.name.tr }))
          setRemoving(false)
          setConfirm(false)
          onClose()
        }}
        onCancel={() => setConfirm(false)}
      />
    </>
  )
}
