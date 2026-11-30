"use client"

import { ErrorView } from "@/features/static-pages/error-view"

/** Site düzeni dışındaki gruplarda beklenmeyen hata (ilan / konu detayı, editör, admin, giriş). */
export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh focus:outline-none">
      <ErrorView error={error} reset={reset} />
    </main>
  )
}
