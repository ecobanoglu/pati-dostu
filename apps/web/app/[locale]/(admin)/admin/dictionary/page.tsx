import type { Metadata } from "next"
import { Suspense } from "react"

import { DictionaryView, dictionaryMetadata } from "@/features/admin-dictionary/dictionary-view"

/** Sekme başlığı. */
export function generateMetadata(): Promise<Metadata> {
  return dictionaryMetadata()
}

/** Admin › Sözlük — /admin/sozluk (?sekme=topluluk|blog|sehir|red&tur=&yazi=haber&il=). */
export default function AdminDictionaryPage({ searchParams }: PageProps<"/[locale]/admin/dictionary">) {
  return (
    <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
      <DictionaryView searchParams={searchParams} />
    </Suspense>
  )
}
