/**
 * Yapılandırılmış veri (schema.org JSON-LD) betiği. `<` karakteri kaçışlanır: kullanıcı metni (konu, cevap)
 * `</script>` içerse bile betiği kapatamaz.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  return (
    <script
      type="application/ld+json"
      // JSON-LD için tek yol: içerik JSON.stringify ile üretilir, "<" kaçışlıdır.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\u003c") }}
    />
  )
}
