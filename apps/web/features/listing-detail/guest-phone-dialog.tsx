"use client"

import { LoaderCircle, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import { Turnstile } from "@/components/form/turnstile"
import { Button } from "@/components/ui/button"
import { getPathname, Link } from "@/i18n/navigation"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

/** Bilgisayarın telefondan onay gelip gelmediğini sorma aralığı. */
const POLL_MS = 1500

type Props = { listingNo: number; next: string; onPhone: (phone: string) => void; onClose: () => void }

/** Dokunmatik cihaz mı (telefon / tablet): kendi ekranındaki QR'ı okutamaz, doğrudan kontrol gösterilir. */
const isTouchDevice = () => window.matchMedia("(hover: none) and (pointer: coarse)").matches

/**
 * Üye olmayanlara telefon numarası penceresi: bilgisayarda QR kod (telefonla okutulunca kendiliğinden kapanır ve numara
 * görünür), telefonda Turnstile. Her ikisinde de giriş yapma seçeneği vardır (telefonu yanında olmayan için).
 * Yalnız "Numarayı göster"e basılınca çizilir (tarayıcıda), bu yüzden cihaz türü ilk çizimde okunabilir.
 */
export function GuestPhoneDialog(props: Props) {
  const t = useTranslations("GuestPhone")
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [touch] = useState(isTouchDevice)

  // Açılınca odak pencereye geçer (yerel <dialog>: odak hapsi ve Esc tarayıcıdan).
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        props.onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && props.onClose()}
      className={cn(
        "m-0 w-full max-w-none bg-background p-0 text-heading backdrop:bg-heading/60",
        "max-sm:top-auto max-sm:bottom-0 max-sm:rounded-t-dialog sm:m-auto sm:max-w-md sm:rounded-dialog"
      )}
    >
      <div className="grid gap-4 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="pt-2 text-xl font-extrabold">
            {t("title")}
          </h2>
          <button
            type="button"
            onClick={props.onClose}
            aria-label={t("close")}
            className="-mt-1 -mr-2 grid size-tap shrink-0 place-items-center rounded-lg"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {touch ? <TouchCheck {...props} /> : <QrCheck {...props} />}
        <p className="border-t border-border pt-3 text-center text-sm text-body">
          {t.rich("signIn", {
            a: (c) => (
              <Link
                href={{ pathname: "/sign-in", query: { next: props.next } }}
                className="inline-flex min-h-tap items-center font-bold text-primary underline"
              >
                {c}
              </Link>
            ),
          })}
        </p>
      </div>
    </dialog>
  )
}

/** Hata metni + yeniden deneme düğmesi. */
function Failure({ message, label, onRetry }: { message: string; label: string; onRetry: () => void }) {
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <p role="alert" className="font-bold text-danger">
        {message}
      </p>
      <Button variant="outline-primary" onClick={onRetry}>
        {label}
      </Button>
    </div>
  )
}

/** Telefonda: Turnstile geçince numara doğrudan istenir. */
function TouchCheck({ listingNo, onPhone }: Props) {
  const t = useTranslations("GuestPhone")
  const errorMessage = useErrorMessage()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  /** Kontrol yanıtını numarayla değiştirir. */
  async function verify(captcha: string) {
    const { data, error: err } = await apiFetch<{ phone: string }>(`/listings/${listingNo}/phone/guest`, {
      method: "POST",
      body: JSON.stringify({ captcha }),
    })
    if (err) setError(errorMessage(err.code, err.details))
    else onPhone(data.phone)
  }

  if (error) {
    return (
      <Failure
        message={error}
        label={t("retry")}
        onRetry={() => {
          setError(null)
          setAttempt((n) => n + 1)
        }}
      />
    )
  }
  return (
    <>
      <p className="text-body">{t("touchText")}</p>
      <Turnstile key={attempt} onVerify={verify} onError={() => setError(errorMessage("CAPTCHA_FAILED"))} />
    </>
  )
}

type Challenge = { secret: string; qr: string }

/** Bilgisayarda: QR kodu gösterir, telefondan onay gelene kadar sorar; süresi dolunca yeni kod önerir. */
function QrCheck({ listingNo, onPhone }: Props) {
  const t = useTranslations("GuestPhone")
  const locale = useLocale()
  const errorMessage = useErrorMessage()
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [error, setError] = useState<{ code: string; details?: Record<string, unknown> } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const done = useRef(onPhone)
  useEffect(() => {
    done.current = onPhone
  })

  // Doğrulamayı başlat ve QR'ı çiz. Anahtar adresin # bölümünde: sunucu günlüklerine düşmez.
  useEffect(() => {
    let active = true
    /** Anahtarları alır ve telefonun açacağı adresi QR koda çevirir. */
    async function start() {
      const { data, error: err } = await apiFetch<{ token: string; secret: string }>(
        `/listings/${listingNo}/phone/challenge`,
        { method: "POST" }
      )
      if (!active) return
      if (err) return setError(err)
      const url = `${window.location.origin}${getPathname({ href: "/phone-check", locale })}#${data.token}`
      const { toDataURL } = await import("qrcode")
      const qr = await toDataURL(url, { margin: 2, width: 480 })
      if (active) setChallenge({ secret: data.secret, qr })
    }
    start().catch(() => active && setError({ code: "UNKNOWN" }))
    return () => {
      active = false
    }
  }, [listingNo, locale, attempt])

  // Onayı bekle: önceki yanıt gelmeden yenisi sorulmaz. Geçici ağ hatasında sormaya devam eder.
  const secret = challenge?.secret
  useEffect(() => {
    if (!secret) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    /** Tek sorgu; onaylandıysa numarayı verir, değilse sonrakini planlar. */
    async function poll() {
      const { data, error: err } = await apiFetch<{ phone: string | null }>("/phone-challenges/poll", {
        method: "POST",
        body: JSON.stringify({ secret }),
      })
      if (!active) return
      if (data?.phone) return done.current(data.phone)
      if (err && err.status !== 0 && err.status < 500) return setError(err)
      timer = setTimeout(poll, POLL_MS)
    }
    timer = setTimeout(poll, POLL_MS)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [secret])

  const retry = useCallback(() => {
    setChallenge(null)
    setError(null)
    setAttempt((n) => n + 1)
  }, [])

  if (error) {
    return <Failure message={errorMessage(error.code, error.details)} label={t("newCode")} onRetry={retry} />
  }
  return (
    <>
      <p className="text-body">{t("qrText")}</p>
      <div className="mx-auto grid size-60 place-items-center rounded-xl border border-border bg-white">
        {challenge ? (
          // eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen QR kod
          <img src={challenge.qr} alt={t("qrAlt")} className="size-full rounded-xl" />
        ) : (
          <LoaderCircle aria-hidden="true" className="size-8 animate-spin text-primary motion-reduce:animate-none" />
        )}
      </div>
      <p role="status" className="text-center text-sm font-bold text-body">
        {challenge ? t("waiting") : t("preparing")}
      </p>
    </>
  )
}
