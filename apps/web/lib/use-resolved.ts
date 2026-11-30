"use client"

import { useEffect, useState } from "react"

/**
 * Sunucu bileşeninden beklenmeden geçirilen bir sözü (promise), bileşeni askıya almadan çözer: söz gelene kadar
 * `initial` döner, gelince değer. Neden: `<Suspense fallback={<Form />}>` düzeninde veri gelince yedek form gerçeğiyle
 * değiştirilir ve kullanıcının o arada yazdıkları kaybolur (yavaş bağlantı). Form bir kez çizilir, veri sonradan dolar.
 */
export function useResolved<T>(promise: Promise<T> | undefined, initial: T): T {
  const [value, setValue] = useState(initial)
  useEffect(() => {
    if (!promise) return
    let active = true
    promise.then(
      (v) => active && setValue(v),
      () => {} // Veri gelmezse form boş varsayılanlarla kullanılmaya devam eder.
    )
    return () => {
      active = false
    }
  }, [promise])
  return value
}
