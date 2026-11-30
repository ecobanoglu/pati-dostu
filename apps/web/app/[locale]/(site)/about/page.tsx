import type { Metadata } from "next"

import { AboutView, aboutMetadata } from "@/features/static-pages/about-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return aboutMetadata()
}

/** Hakkımızda — /hakkimizda (sayılar saatlik önbellekli). */
export default function AboutPage() {
  return <AboutView />
}
