import type { Metadata } from "next"

import { FaqView, faqMetadata } from "@/features/static-pages/faq-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return faqMetadata()
}

/** Sık sorulan sorular — /sss (statik; arama ve konu seçimi tarayıcıda). */
export default function FaqPage() {
  return <FaqView />
}
