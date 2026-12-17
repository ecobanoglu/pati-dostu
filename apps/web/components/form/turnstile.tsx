"use client"

import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"

/** Cloudflare Turnstile site anahtarı (herkese açık). Boşsa misafire numara gösterme kapalıdır. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

type TurnstileApi = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string
      language: string
      theme: "light"
      callback: (token: string) => void
      "error-callback": () => boolean
    }
  ) => string
  remove: (id: string) => void
}

let loading: Promise<TurnstileApi> | null = null

/** Turnstile betiğini yalnız gerektiğinde ve bir kez yükler; yüklenemezse sonraki denemede yeniden ister. */
function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => {
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile
      if (api) resolve(api)
      else reject(new Error("turnstile"))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error("turnstile"))
    }
    document.head.append(script)
  }).catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}

/**
 * "Robot değilim" kontrolü (Cloudflare Turnstile): çoğu ziyaretçide kendiliğinden geçer, gerekirse bir dokunuş ister.
 * Geçince `onVerify` tek kullanımlık yanıtı verir; yüklenemez ya da geçilemezse `onError`. Yeniden denemek için
 * bileşen farklı `key` ile çizilir.
 */
export function Turnstile({ onVerify, onError }: { onVerify: (token: string) => void; onError: () => void }) {
  const locale = useLocale()
  const box = useRef<HTMLDivElement>(null)
  const handlers = useRef({ onVerify, onError })
  useEffect(() => {
    handlers.current = { onVerify, onError }
  })

  // Kutu bir kez çizilir; bileşen kalkınca kaldırılır.
  useEffect(() => {
    let active = true
    let widget: string | null = null
    let api: TurnstileApi | null = null
    loadTurnstile().then(
      (loaded) => {
        if (!active || !box.current || !TURNSTILE_SITE_KEY) return
        api = loaded
        widget = loaded.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: locale,
          theme: "light",
          callback: (token) => active && handlers.current.onVerify(token),
          "error-callback": () => {
            if (active) handlers.current.onError()
            return true
          },
        })
      },
      () => active && handlers.current.onError()
    )
    return () => {
      active = false
      if (api && widget) api.remove(widget)
    }
  }, [locale])

  return <div ref={box} className="flex min-h-[65px] justify-center" />
}
