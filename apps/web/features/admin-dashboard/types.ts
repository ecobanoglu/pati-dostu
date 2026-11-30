import type { ReviewFlag } from "@pati-dostu/validators"

/** GET /admin/stats yanıtı (apps/api/src/admin/admin-stats.dto.ts ile aynı). */
export type AdminDashboard = {
  from: string
  to: string
  generatedAt: string
  pending: { count: number; oldestSubmittedAt: string | null }
  active: { count: number; publishedInRange: number }
  newUsers: { count: number; orgApplications: number }
  adopted: { count: number; reunited: number; avgDaysLive: number | null }
  reports: { open: number; overdue: number }
  series: { bucket: "hour" | "day"; points: Array<{ at: string; newListings: number; adopted: number }> }
  cities: { total: number; items: Array<{ name: string; count: number }> }
}

/** GET /admin/listings/queue yanıtından Dashboard'ın kullandığı alanlar. */
export type PendingQueue = {
  items: Array<{
    id: string
    listingNo: number
    title: string | null
    submittedAt: string | null
    owner: { id: string; name: string; role: "user" | "clinic" | "shelter" | "admin" }
    flags: ReviewFlag[]
  }>
  counts: { all: number }
}
