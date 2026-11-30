"use client"

import { Download } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** CSV hücresi: formül enjeksiyonuna karşı (=, +, -, @) başa tek tırnak; ayraç / tırnak / satır sonu varsa tırnak. */
function cell(v: string | number): string {
  const s = String(v)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Satırlardan CSV metni: noktalı virgül ayraçlı, CRLF, Excel Türkçe karakterleri doğru açsın diye UTF-8 BOM. */
export function toCsv(rows: Array<Array<string | number>>): string {
  return `${String.fromCharCode(0xfeff)}${rows.map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`
}

/**
 * Ekrandaki tabloyu CSV olarak indirir (tarayıcıda üretilir; başlıklar ekrandaki dilde). `label` görünür metin,
 * `srLabel` hangi tablonun indirileceğini ekran okuyucuya söyler.
 */
export function CsvButton({
  filename,
  rows,
  label,
  srLabel,
}: {
  filename: string
  rows: Array<Array<string | number>>
  label: string
  srLabel: string
}) {
  /** Dosyayı oluşturup indirir. */
  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <button
      type="button"
      onClick={download}
      aria-label={srLabel}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-tap gap-1.5")}
    >
      <Download aria-hidden="true" className="size-4" />
      {label}
    </button>
  )
}
