import type { Metadata } from "next"
import { Suspense } from "react"

import { contactInboxMetadata, ContactInboxView } from "@/features/admin-contact/contact-inbox-view"

/** Sekme başlığı. */
export function generateMetadata(): Promise<Metadata> {
  return contactInboxMetadata()
}

/** Admin › İletişim — /admin/iletisim (?durum=okundu|yanitlandi&mesaj={id}&sayfa=). */
export default function AdminContactPage({ searchParams }: PageProps<"/[locale]/admin/contact">) {
  return (
    <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
      <ContactInboxView searchParams={searchParams} />
    </Suspense>
  )
}
