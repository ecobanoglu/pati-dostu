import type { Metadata } from "next"

import { contactMetadata, ContactView } from "@/features/contact/contact-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return contactMetadata()
}

/** İletişim — /iletisim (form; giriş yapmışsa ad ve e-posta hazır gelir). */
export default function ContactPage() {
  return <ContactView />
}
