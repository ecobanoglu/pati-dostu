import type { Metadata } from "next"

import { comingSoonMetadata, ComingSoonView } from "@/features/static-pages/coming-soon-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return comingSoonMetadata("veterinarians")
}

/** Veterinerler — /veterinerler: dizin v1.1'de; şimdilik "Çok yakında" (karar). */
export default function VeterinariansPage() {
  return <ComingSoonView kind="veterinarians" />
}
