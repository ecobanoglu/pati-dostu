"use client"

import { Pencil, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { type FormEvent, useState } from "react"

import { ConfirmDialog } from "@/components/dialog/confirm-dialog"
import { Field } from "@/components/form/field"
import { Input } from "@/components/form/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

import { dictionaryHref } from "./query"
import { cleanLocalized, FormDialog, LocalizedFields, SortControls, useDictionaryAction, useSortable } from "./shared"
import type { AdminCategory, Localized } from "./types"

/**
 * Sözlük › Topluluk kategorileri ve Blog kategorileri (aynı bileşen): sıralanabilir liste (sıra sitedeki çiplerin
 * sırası), ad (TR + EN), topluluk kategorisinde açıklama, adres parçası (sabit), içerik sayısı; Düzenle, içeriği
 * olmayan kategoride Sil; altta "Yeni kategori". Blogda Blog / Haber çipleri.
 */
export function CategoriesTab({
  kind,
  postType,
  items,
}: {
  kind: "forum" | "posts"
  postType: "blog" | "news"
  items: AdminCategory[]
}) {
  const t = useTranslations("AdminDictionary")
  const { run, status, fail } = useDictionaryAction()
  const base = kind === "forum" ? "/forum-categories" : "/post-categories"
  const typeQuery = kind === "posts" ? `?type=${postType}` : ""
  const sort = useSortable(items, async (ids) => {
    const err = await run(`${base}/order${typeQuery}`, "PUT", { ids }, t("orderSaved"))
    if (err) fail(err)
    return !err
  })
  const [editing, setEditing] = useState<AdminCategory | null>(null)
  const [removing, setRemoving] = useState<AdminCategory | null>(null)
  const [pending, setPending] = useState(false)
  const [name, setName] = useState("")
  const [addError, setAddError] = useState<string | null>(null)

  /** Yeni kategori. */
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (name.trim().length < 2) return setAddError(t("nameTooShort"))
    const body = kind === "forum" ? { name: { tr: name.trim() } } : { type: postType, name: { tr: name.trim() } }
    const err = await run(base, "POST", body, t("categoryAdded", { name: name.trim() }))
    if (err) return setAddError(err)
    setName("")
    setAddError(null)
  }

  const countLabel = (n: number) => (kind === "forum" ? t("topicCount", { count: n }) : t("postCount", { count: n }))

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div>
          <h2 className="text-xl font-extrabold text-heading">
            {kind === "forum" ? t("forumTitle") : postType === "blog" ? t("blogTitle") : t("newsTitle")}
          </h2>
          <p className="text-sm text-body">{kind === "forum" ? t("forumHint") : t("postsHint")}</p>
        </div>
        {kind === "posts" && (
          <nav aria-label={t("postTypeLabel")}>
            <ul className="flex gap-1.5">
              {(["blog", "news"] as const).map((type) => (
                <li key={type}>
                  <Link
                    href={dictionaryHref({ tab: "posts", postType: type })}
                    aria-current={postType === type ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-tap items-center rounded-full px-4 text-sm font-extrabold",
                      postType === type
                        ? "bg-primary text-primary-foreground"
                        : "bg-smoke text-heading hover:bg-smoke-2"
                    )}
                  >
                    {t(type === "blog" ? "typeBlog" : "typeNews")}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <ul className="divide-y divide-border border-t border-border">
        {sort.list.map((c, i) => {
          const rp = sort.rowProps(c)
          return (
            <li key={c.id} {...rp} className={cn("flex items-center gap-3 px-3 py-2.5", rp.className)}>
              <SortControls name={c.name.tr} index={i} count={sort.list.length} onMove={sort.move} />
              <div className="min-w-0 flex-1">
                <p className="font-extrabold text-heading">
                  {c.name.tr}
                  {c.name.en && <span className="ml-2 text-sm font-bold text-body">{c.name.en}</span>}
                </p>
                {c.description?.tr && <p className="truncate text-sm text-body">{c.description.tr}</p>}
                <p className="font-mono text-xs text-body">{c.slug}</p>
              </div>
              <span className="text-sm whitespace-nowrap text-body tabular-nums">{countLabel(c.count)}</span>
              <button
                type="button"
                onClick={() => setEditing(c)}
                aria-label={t("editRow", { name: c.name.tr })}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
              >
                <Pencil aria-hidden="true" className="size-4" />
                <span className="max-sm:sr-only">{t("edit")}</span>
              </button>
              {c.count === 0 ? (
                <button
                  type="button"
                  onClick={() => setRemoving(c)}
                  aria-label={t("deleteRow", { name: c.name.tr })}
                  className="inline-flex size-tap items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              ) : (
                <span className="size-tap" aria-hidden="true" />
              )}
            </li>
          )
        })}
      </ul>

      <form
        onSubmit={add}
        noValidate
        className="grid gap-3 border-t border-border bg-canvas p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
      >
        <Field id={`new-${kind}-category`} label={t("newCategory")} error={addError ?? undefined}>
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
      <p className="border-t border-border px-4 py-3 text-[13px] text-body">{t("categoriesNote")}</p>

      {status}

      {editing && (
        <CategoryDialog
          kind={kind}
          item={editing}
          onClose={() => setEditing(null)}
          onSubmit={(body) => run(`${base}/${editing.id}`, "PATCH", body, t("saved"))}
        />
      )}
      <ConfirmDialog
        open={removing !== null}
        title={t("deleteCategoryTitle")}
        text={t("deleteCategoryText", { name: removing?.name.tr ?? "" })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        destructive
        pending={pending}
        onConfirm={async () => {
          if (!removing) return
          setPending(true)
          const err = await run(
            `${base}/${removing.id}`,
            "DELETE",
            undefined,
            t("categoryDeleted", { name: removing.name.tr })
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

/** Kategori düzenle: ad (TR + EN); topluluk kategorisinde açıklama (TR + EN). */
function CategoryDialog({
  kind,
  item,
  onClose,
  onSubmit,
}: {
  kind: "forum" | "posts"
  item: AdminCategory
  onClose: () => void
  onSubmit: (body: object) => Promise<string | null>
}) {
  const t = useTranslations("AdminDictionary")
  const [name, setName] = useState<Localized>(item.name)
  const [desc, setDesc] = useState<Localized>(item.description ?? { tr: "" })
  return (
    <FormDialog
      title={t("editCategory", { name: item.name.tr })}
      submitLabel={t("save")}
      onClose={onClose}
      onSubmit={() =>
        onSubmit(
          kind === "forum"
            ? { name: cleanLocalized(name), description: desc.tr.trim() ? cleanLocalized(desc) : { tr: "" } }
            : { name: cleanLocalized(name) }
        )
      }
    >
      <LocalizedFields id="category-name" label={t("name")} value={name} onChange={setName} autoFocus />
      {kind === "forum" && (
        <LocalizedFields
          id="category-desc"
          label={t("description")}
          value={desc}
          onChange={setDesc}
          max={160}
          required={false}
        />
      )}
      <p className="text-sm text-body">{t("slugFixed", { slug: item.slug })}</p>
    </FormDialog>
  )
}
