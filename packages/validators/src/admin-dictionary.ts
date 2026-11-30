import { z } from "zod"

import { ValidationCode as C } from "./codes.js"

/** Tür ikonları (lucide adları; ilan formu ve süzgeçlerde). */
export const speciesIcons = ["cat", "dog", "bird", "rabbit", "fish", "turtle", "paw-print"] as const

/** Sözlükteki boyut seçenekleri (ırkın varsayılan boyutu). */
export const breedSizes = ["small", "medium", "large"] as const

/** Adres parçası: küçük harf, rakam, tire ("british-shorthair"). Oluşturulduktan sonra değişmez (bağlantılar kırılmasın). */
const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, C.SLUG_INVALID)
  .min(2, C.SLUG_INVALID)
  .max(60, C.SLUG_INVALID)

/** Çok dilli ad: Türkçe zorunlu (2–60), İngilizce isteğe bağlı (boşsa Türkçe gösterilir). */
export const localizedNameSchema = z.object({
  tr: z.string().trim().min(2, C.LABEL_TOO_SHORT).max(60, C.LABEL_TOO_LONG),
  en: z.string().trim().max(60, C.LABEL_TOO_LONG).optional(),
})

/** Çok dilli kısa açıklama (topluluk kategorisi): en fazla 160 karakter. */
const localizedDescriptionSchema = z.object({
  tr: z.string().trim().max(160, C.CATEGORY_DESCRIPTION_TOO_LONG),
  en: z.string().trim().max(160, C.CATEGORY_DESCRIPTION_TOO_LONG).optional(),
})

/** Sıralama: kimliklerin yeni sırası (ilk = en üst). */
export const dictionaryOrderSchema = z.object({ ids: z.array(z.uuid()).min(1).max(500) })

export const createSpeciesSchema = z.object({
  name: localizedNameSchema,
  slug: slugSchema.optional(),
  icon: z.enum(speciesIcons).optional(),
})
export const updateSpeciesSchema = z.object({
  name: localizedNameSchema.optional(),
  icon: z.enum(speciesIcons).nullable().optional(),
})

export const createBreedSchema = z.object({
  name: localizedNameSchema,
  slug: slugSchema.optional(),
  size: z.enum(breedSizes).nullable().optional(),
})
export const updateBreedSchema = z.object({
  name: localizedNameSchema.optional(),
  size: z.enum(breedSizes).nullable().optional(),
  active: z.boolean().optional(),
})

export const createForumCategorySchema = z.object({
  name: localizedNameSchema,
  description: localizedDescriptionSchema.optional(),
  slug: slugSchema.optional(),
})
export const updateForumCategorySchema = z.object({
  name: localizedNameSchema.optional(),
  description: localizedDescriptionSchema.optional(),
})

export const createPostCategorySchema = z.object({
  type: z.enum(["blog", "news"]),
  name: localizedNameSchema,
  slug: slugSchema.optional(),
})
export const updatePostCategorySchema = z.object({ name: localizedNameSchema })

/** İlçe adı (Türkçe; ilçe adları çevrilmez). */
export const districtSchema = z.object({
  name: z.string().trim().min(2, C.LABEL_TOO_SHORT).max(60, C.LABEL_TOO_LONG),
})

/** Red gerekçesi: kullanıcıya giden metin (Türkçe zorunlu 3–120, İngilizce isteğe bağlı). */
const reasonLabelSchema = z.object({
  tr: z.string().trim().min(3, C.LABEL_TOO_SHORT).max(120, C.LABEL_TOO_LONG),
  en: z.string().trim().max(120, C.LABEL_TOO_LONG).optional(),
})
export const createRejectionReasonSchema = z.object({ label: reasonLabelSchema, slug: slugSchema.optional() })
export const updateRejectionReasonSchema = z.object({
  label: reasonLabelSchema.optional(),
  active: z.boolean().optional(),
})

export type LocalizedNameInput = z.infer<typeof localizedNameSchema>
