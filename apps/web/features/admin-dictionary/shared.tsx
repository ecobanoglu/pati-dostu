"use client"

import { ArrowDown, ArrowUp, GripVertical, LoaderCircle } from "lucide-react"
import { useTranslations } from "next-intl"
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react"

import { Field } from "@/components/form/field"
import { Input } from "@/components/form/input"
import { Button } from "@/components/ui/button"
import { useRouter } from "@/i18n/navigation"
import { refreshDictionaryCaches } from "@/lib/admin-actions"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

import type { Localized } from "./types"

/**
 * Sözlük yazma işlemleri: isteği gönderir; başarıda kısa bildirim, herkese açık önbellekler ve sayfa yenilenir. Hata
 * çevrilip döndürülür (pencere içinde gösterilir) ya da bildirim satırına yazılır.
 */
export function useDictionaryAction() {
  const router = useRouter()
  const errorMessage = useErrorMessage()
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  /** İsteği gönderir; hata metnini (yoksa null) döndürür. */
  const run = async (path: string, method: string, body: unknown, done: string): Promise<string | null> => {
    const { error } = await apiFetch(`/admin/dictionary${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (error) return errorMessage(error.code, error.details)
    setNotice({ ok: true, text: done })
    await refreshDictionaryCaches()
    router.refresh()
    return null
  }

  const status = (
    <p
      role="status"
      className={cn(
        "px-4 text-sm font-bold",
        notice ? "py-3" : "sr-only",
        notice?.ok ? "text-success-text" : "text-destructive"
      )}
    >
      {notice?.text}
    </p>
  )
  return { run, status, fail: (text: string) => setNotice({ ok: false, text }) }
}

/**
 * Sürükle-bırak ve ok düğmeleriyle sıralanabilir liste: sunucudan gelen liste (sıra ya da içerik) değişince yerel liste de güncellenir;
 * bırakınca / taşıyınca yeni sıra `save` ile kaydedilir (başarısızsa eski sıraya döner).
 */
export function useSortable<T extends { id: string }>(items: T[], save: (ids: string[]) => Promise<boolean>) {
  // Sunucudan gelen veri (sıra ya da içerik) değişince yerel liste sıfırlanır.
  const key = JSON.stringify(items)
  const [state, setState] = useState({ key, list: items })
  const [dragId, setDragId] = useState<string | null>(null)
  const list = state.key === key ? state.list : items
  if (state.key !== key) setState({ key, list: items })

  /** Yeni sırayı uygular ve kaydeder. */
  const commit = async (next: T[]) => {
    const before = list
    setState({ key, list: next })
    if (!(await save(next.map((i) => i.id)))) setState({ key, list: before })
  }

  /** Bir öğeyi `delta` kadar yukarı / aşağı taşır. */
  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= list.length) return
    const next = [...list]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item!)
    void commit(next)
  }

  /** Satıra verilecek sürükleme özellikleri. */
  const rowProps = (item: T) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      setDragId(item.id)
      e.dataTransfer.effectAllowed = "move"
    },
    onDragOver: (e: React.DragEvent) => {
      if (!dragId || dragId === item.id) return
      e.preventDefault()
      const from = list.findIndex((i) => i.id === dragId)
      const to = list.findIndex((i) => i.id === item.id)
      const next = [...list]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved!)
      setState({ key, list: next })
    },
    onDragEnd: () => {
      if (dragId) void commit(list)
      setDragId(null)
    },
    className: cn(dragId === item.id && "opacity-50"),
  })

  return { list, move, rowProps }
}

/** Sıralama tutamacı: sürükleme ikonu + klavye / dokunmatik için yukarı-aşağı düğmeleri. */
export function SortControls({
  name,
  index,
  count,
  onMove,
}: {
  name: string
  index: number
  count: number
  onMove: (index: number, delta: number) => void
}) {
  const t = useTranslations("AdminDictionary")
  const btn =
    "inline-flex size-8 items-center justify-center rounded-md text-body hover:bg-smoke-2 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-ring"
  return (
    <span className="flex items-center gap-0.5">
      <GripVertical aria-hidden="true" className="size-4 cursor-grab text-body max-lg:hidden" />
      <button
        type="button"
        className={btn}
        disabled={index === 0}
        onClick={() => onMove(index, -1)}
        aria-label={t("moveUp", { name })}
      >
        <ArrowUp aria-hidden="true" className="size-4" />
      </button>
      <button
        type="button"
        className={btn}
        disabled={index === count - 1}
        onClick={() => onMove(index, 1)}
        aria-label={t("moveDown", { name })}
      >
        <ArrowDown aria-hidden="true" className="size-4" />
      </button>
    </span>
  )
}

/**
 * Form penceresi (yerel <dialog>; masaüstü ortada, mobil alttan): başlık, alanlar, hata, Vazgeç / Kaydet. `onSubmit`
 * hata metni döndürürse pencere açık kalır.
 */
export function FormDialog({
  title,
  submitLabel,
  onClose,
  onSubmit,
  children,
}: {
  title: string
  submitLabel: string
  onClose: () => void
  onSubmit: () => Promise<string | null>
  children: ReactNode
}) {
  const t = useTranslations("AdminDictionary")
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  /** Gönderir; başarıda kapatır. */
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    const err = await onSubmit()
    setBusy(false)
    if (err) setError(err)
    else onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
      className={cn(
        "m-0 w-full max-w-none bg-background p-0 text-heading backdrop:bg-heading/60",
        "max-sm:top-auto max-sm:bottom-0 max-sm:rounded-t-dialog sm:m-auto sm:max-w-lg sm:rounded-dialog"
      )}
    >
      <form onSubmit={submit} noValidate className="grid gap-4 p-6">
        <h2 id={titleId} className="text-xl font-extrabold">
          {title}
        </h2>
        {children}
        {error && (
          <p role="alert" className="text-sm font-bold text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={busy}>
            {busy && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
            {submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  )
}

/** Türkçe (zorunlu) + İngilizce (isteğe bağlı) ad alanları. */
export function LocalizedFields({
  id,
  label,
  value,
  onChange,
  max = 60,
  autoFocus,
  required = true,
}: {
  id: string
  label: string
  value: Localized
  onChange: (value: Localized) => void
  max?: number
  autoFocus?: boolean
  /** Türkçe alan zorunlu mu (açıklamada değil). */
  required?: boolean
}) {
  const t = useTranslations("AdminDictionary")
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field id={`${id}-tr`} label={`${label} (${t("langTr")})`} required={required}>
        {(c) => (
          <Input
            {...c}
            autoFocus={autoFocus}
            value={value.tr}
            maxLength={max}
            onChange={(e) => onChange({ ...value, tr: e.target.value })}
          />
        )}
      </Field>
      <Field id={`${id}-en`} label={`${label} (${t("langEn")})`} description={t("enHint")}>
        {(c) => (
          <Input
            {...c}
            value={value.en ?? ""}
            maxLength={max}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
          />
        )}
      </Field>
    </div>
  )
}

/** Boş İngilizce alanını göndermez. */
export const cleanLocalized = (v: Localized): Localized =>
  v.en?.trim() ? { tr: v.tr.trim(), en: v.en.trim() } : { tr: v.tr.trim() }

/** Durum rozeti metni için: Aktif / Pasif. */
export function ActiveBadge({ active }: { active: boolean }) {
  const t = useTranslations("AdminDictionary")
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-extrabold",
        active ? "bg-success-soft text-success-text" : "bg-muted text-heading"
      )}
    >
      {active ? t("active") : t("inactive")}
    </span>
  )
}
