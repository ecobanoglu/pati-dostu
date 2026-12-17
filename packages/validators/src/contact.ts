import { z } from "zod"

import { ValidationCode as C } from "./codes.js"

/** İletişim formu konuları (DB `contact_topic`; sıra = seçim listesindeki sıra). */
export const contactTopics = ["general", "listing", "account", "organization", "feedback", "abuse", "other"] as const
export type ContactTopic = (typeof contactTopics)[number]

/** Admin kutusundaki durumlar (DB `contact_status`). */
export const contactStatuses = ["new", "read", "replied"] as const
export type ContactStatus = (typeof contactStatuses)[number]

export const CONTACT_MESSAGE_MIN = 20
export const CONTACT_MESSAGE_MAX = 3000
/** Admin › İletişim listesinde sayfa boyu. */
export const CONTACT_PAGE_SIZE = 20

/**
 * "İlgili ilan bağlantısı"ndan ilan numarası: tam adres (`https://patidostu.org/kedi-sahiplendirme/luna-101193`,
 * `/ilan/luna-101193`, `/en/cat-adoption/…`), yalnız yol ya da "PD-101193" / "101193" kabul edilir. Çözülemezse null.
 */
export function parseListingRef(input: string): number | null {
  const value = input.trim()
  const code = /^(?:PD-?)?(\d{6,9})$/i.exec(value)
  if (code) return Number(code[1])
  const path = /(?:^|\/)(?:ilan|listing|[a-z0-9-]+-(?:sahiplendirme|adoption))\/[^/?#\s]*?-?(\d{6,9})(?:[/?#]|$)/i.exec(
    value
  )
  return path ? Number(path[1]) : null
}

/**
 * İletişim formu (web formu ve `POST /contact` aynı şemayı kullanır): konu, ad soyad, e-posta, isteğe bağlı ilgili
 * ilan bağlantısı, mesaj (20–3000 karakter) ve KVKK aydınlatma metnini okuduğunun onayı.
 */
export const contactFormSchema = z.object({
  topic: z.enum(contactTopics, C.REQUIRED),
  name: z.string().trim().min(2, C.NAME_TOO_SHORT).max(80, C.NAME_TOO_LONG),
  email: z.string().trim().max(254, C.EMAIL_INVALID).pipe(z.email(C.EMAIL_INVALID)),
  listing: z
    .string()
    .trim()
    .max(300, C.LINK_INVALID)
    .refine((v) => v === "" || parseListingRef(v) !== null, C.LISTING_LINK_INVALID)
    .optional(),
  message: z
    .string()
    .trim()
    .min(CONTACT_MESSAGE_MIN, C.CONTACT_MESSAGE_TOO_SHORT)
    .max(CONTACT_MESSAGE_MAX, C.MESSAGE_TOO_LONG),
  kvkk: z.literal(true, C.KVKK_NOT_ACCEPTED),
})
export type ContactFormInput = z.infer<typeof contactFormSchema>

/** Admin › İletişim listesi: durum sekmesi + sayfa. */
export const adminContactQuerySchema = z.object({
  status: z.enum(contactStatuses).default("new"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
})
export type AdminContactQuery = z.infer<typeof adminContactQuerySchema>

/** Admin › İletişim: durumu değiştir (okundu / yanıtlandı / yeniden "yeni"). */
export const updateContactSchema = z.object({ status: z.enum(contactStatuses) })
