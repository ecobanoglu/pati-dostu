"use client"

import { ExternalLink } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * "PDF olarak indir": tarayıcının yazdırma penceresini açar (orada "PDF olarak kaydet" seçilir). Yazdırırken site
 * menüsü ve alt bilgi gizlenir (`print:hidden`); ayrı bir PDF dosyası üretilmez.
 */
export function PrintButton({ label, hint }: { label: string; hint: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      title={hint}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-tap gap-2 print:hidden")}
    >
      <ExternalLink aria-hidden="true" className="size-4" />
      {label}
    </button>
  )
}
