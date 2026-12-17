import { useTranslations } from "next-intl"

import { ShareDialog } from "@/components/listing/share-dialog"
import { ShareBox } from "@/components/share/share-box"

/** İlan detayındaki paylaş kutusu; altta paylaşım görseli penceresini açan "Instagram'da paylaş". */
export function ListingShare({ listingNo, title, type }: { listingNo: number; title: string; type: string }) {
  const t = useTranslations("ShareDialog")
  return (
    <ShareBox text={t("shareText", { title })}>
      <ShareDialog listingNo={listingNo} title={title} type={type} variant="instagram" />
    </ShareBox>
  )
}
