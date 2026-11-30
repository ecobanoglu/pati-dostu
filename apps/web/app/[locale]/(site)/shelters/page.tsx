import type { Metadata } from "next"

import { comingSoonMetadata, ComingSoonView } from "@/features/static-pages/coming-soon-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return comingSoonMetadata("shelters")
}

/** Barınaklar — /barinaklar: dizin v1.1'de; şimdilik "Çok yakında" (karar). */
export default function SheltersPage() {
  return <ComingSoonView kind="shelters" />
}
