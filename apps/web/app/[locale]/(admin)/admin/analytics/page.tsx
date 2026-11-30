import type { Metadata } from "next"
import { Suspense } from "react"

import { AnalyticsView, analyticsMetadata } from "@/features/admin-analytics/analytics-view"

/** Sekme başlığı. */
export function generateMetadata(): Promise<Metadata> {
  return analyticsMetadata()
}

/** Admin › Raporlar — /admin/raporlar (?aralik=bugun|7|14|30|ozel&bas=&bit=; varsayılan 30 gün). */
export default function AdminAnalyticsPage({ searchParams }: PageProps<"/[locale]/admin/analytics">) {
  return (
    <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
      <AnalyticsView searchParams={searchParams} />
    </Suspense>
  )
}
