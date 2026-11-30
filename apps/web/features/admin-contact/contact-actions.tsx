"use client"

import type { ContactStatus } from "@pati-dostu/validators"
import { Check, Mail, MailOpen, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { ConfirmDialog } from "@/components/dialog/confirm-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { useRouter } from "@/i18n/navigation"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"
import { refreshAdminCounts } from "@/lib/use-admin-counts"
import { cn } from "@/lib/utils"

import { contactHref, type ContactInboxState } from "./query"

/**
 * İletişim mesajı işlemleri: "E-postayla yanıtla" (e-posta istemcisi gönderene açılır; konu "Re: …"), "Yanıtlandı
 * olarak işaretle", "Okunmadı yap" (kutuda yeniden yeni sayılır) ve "Sil" (onay penceresiyle; listeye döner).
 * Her işlemden sonra (ve mesaj açılınca) menü rozeti, işlemlerden sonra sayfa yenilenir.
 */
export function ContactActions({
  id,
  email,
  subject,
  status,
  state,
}: {
  id: string
  email: string
  subject: string
  status: ContactStatus
  state: ContactInboxState
}) {
  const t = useTranslations("AdminContact")
  const router = useRouter()
  const errorMessage = useErrorMessage()
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  /** Durumu değiştirir. */
  const setStatus = async (next: ContactStatus) => {
    setBusy(true)
    const { error } = await apiFetch(`/admin/contact/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    })
    setBusy(false)
    if (error) return setNotice({ ok: false, text: errorMessage(error.code, error.details) })
    setNotice({ ok: true, text: t(`statusChanged.${next}`) })
    await refreshAdminCounts()
    router.refresh()
  }

  /** Siler ve listeye döner. */
  const remove = async () => {
    setBusy(true)
    const { error } = await apiFetch(`/admin/contact/${id}`, { method: "DELETE" })
    setBusy(false)
    if (error) {
      setConfirm(false)
      return setNotice({ ok: false, text: errorMessage(error.code, error.details) })
    }
    setConfirm(false)
    await refreshAdminCounts()
    router.push(contactHref({ ...state, selected: null }))
    router.refresh()
  }

  // Mesaj açılınca sunucu onu "okundu" yapar: kenar çubuğu rozeti beklemeden güncellensin.
  useEffect(() => {
    void refreshAdminCounts()
  }, [id])

  const mailto = `mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}`
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2.5">
        <a href={mailto} className={cn(buttonVariants(), "gap-2")}>
          <Mail aria-hidden="true" className="size-4" />
          {t("reply")}
        </a>
        {status !== "replied" && (
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            disabled={busy}
            onClick={() => setStatus("replied")}
          >
            <Check aria-hidden="true" className="size-4" />
            {t("markReplied")}
          </Button>
        )}
        {status !== "new" && (
          <Button type="button" variant="outline" className="gap-2" disabled={busy} onClick={() => setStatus("new")}>
            <MailOpen aria-hidden="true" className="size-4" />
            {t("markUnread")}
          </Button>
        )}
        <Button
          type="button"
          variant="destructive-ghost"
          className="gap-2"
          disabled={busy}
          onClick={() => setConfirm(true)}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t("delete")}
        </Button>
      </div>
      <p className="text-sm text-body">{t("replyHint")}</p>
      {notice && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={cn("text-sm font-bold", notice.ok ? "text-success-text" : "text-destructive")}
        >
          {notice.text}
        </p>
      )}
      <ConfirmDialog
        open={confirm}
        title={t("deleteTitle")}
        text={t("deleteText")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        destructive
        pending={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </div>
  )
}
