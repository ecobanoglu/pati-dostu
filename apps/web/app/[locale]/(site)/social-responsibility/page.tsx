import type { Metadata } from "next"

import { SocialView, socialMetadata } from "@/features/static-pages/social-view"

/** Sekme başlığı ve açıklaması. */
export function generateMetadata(): Promise<Metadata> {
  return socialMetadata()
}

/** Sosyal sorumluluk — /sosyal-sorumluluk (statik). */
export default function SocialResponsibilityPage() {
  return <SocialView />
}
