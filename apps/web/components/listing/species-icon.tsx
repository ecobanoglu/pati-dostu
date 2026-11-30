import type { speciesIcons } from "@pati-dostu/validators"
import { Bird, Cat, Dog, Fish, type LucideIcon, PawPrint, Rabbit, Turtle } from "lucide-react"

/** Sözlükteki tür ikonu adları (`species.icon`) → Lucide ikonu. Admin › Sözlük'te seçilen adlarla aynı. */
const SPECIES_ICONS: Record<(typeof speciesIcons)[number], LucideIcon> = {
  cat: Cat,
  dog: Dog,
  bird: Bird,
  rabbit: Rabbit,
  fish: Fish,
  turtle: Turtle,
  "paw-print": PawPrint,
}

/** Türün ikonu; ikon seçilmemişse ya da bilinmiyorsa pati izi. */
export function speciesIcon(name: string | null | undefined): LucideIcon {
  return (name && SPECIES_ICONS[name as keyof typeof SPECIES_ICONS]) || PawPrint
}
