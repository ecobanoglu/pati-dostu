import type { Metadata } from "next"
import { Suspense } from "react"

import { DashboardView, dashboardMetadata } from "@/features/admin-dashboard/dashboard-view"

/** Sekme başlığı. */
export function generateMetadata(): Promise<Metadata> {
  return dashboardMetadata()
}

/** Admin › Dashboard — /admin (?aralik=bugun|7|14|30|ozel&bas=&bit=). */
export default function AdminDashboardPage({ searchParams }: PageProps<"/[locale]/admin">) {
  return (
    <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
      <DashboardView searchParams={searchParams} />
    </Suspense>
  )
}
