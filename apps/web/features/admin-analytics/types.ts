/** Raporlardaki bir kırılım satırı: aralıkta yayına giren, aralıkta sonuçlanan, şu an yayında. */
export type BreakdownRow = { key: string; label: string; published: number; concluded: number; active: number }

/** GET /admin/stats/report yanıtı (apps/api/src/admin/admin-stats.dto.ts ile aynı). */
export type AdminReport = {
  from: string
  to: string
  generatedAt: string
  listings: {
    byType: BreakdownRow[]
    bySpecies: BreakdownRow[]
    byCity: BreakdownRow[]
    decisions: { approved: number; changesRequested: number; rejected: number; closed: number; removed: number }
  }
  users: {
    registered: number
    verified: number
    orgApplications: number
    orgApproved: number
    orgRejected: number
    warned: number
    banned: number
  }
  engagement: { conversations: number; messages: number; favorites: number; comments: number }
  content: { topics: number; replies: number; blogPosts: number; newsPosts: number }
  moderation: {
    reportsReceived: number
    casesResolved: number
    casesDismissed: number
    blocked: number
    byReason: Array<{ reason: string; count: number }>
  }
}
