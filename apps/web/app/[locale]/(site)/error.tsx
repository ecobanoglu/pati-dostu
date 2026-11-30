"use client"

import { ErrorView } from "@/features/static-pages/error-view"

/** Site sayfalarında beklenmeyen hata: düzen (menü, footer) korunur, içerik yerine hata sayfası. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} reset={reset} />
}
