import type { ContactStatus, ContactTopic } from "@pati-dostu/validators"

/** GET /admin/contact satırı (apps/api › contact.dto.ts ile aynı). */
export type ContactRow = {
  id: string
  topic: ContactTopic
  name: string
  email: string
  excerpt: string
  listingNo: number | null
  member: boolean
  status: ContactStatus
  createdAt: string
}

/** GET /admin/contact yanıtı. */
export type ContactPage = {
  items: ContactRow[]
  total: number
  page: number
  pageSize: number
  counts: Record<ContactStatus, number>
}

/** GET /admin/contact/{id} yanıtı. */
export type ContactDetail = Omit<ContactRow, "excerpt"> & {
  message: string
  user: { id: string; name: string; role: string } | null
  listing: { no: number; title: string | null; slug: string | null; status: string } | null
  updatedAt: string
}
