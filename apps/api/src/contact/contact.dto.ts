import {
  adminContactQuerySchema,
  contactFormSchema,
  contactStatuses,
  contactTopics,
  updateContactSchema,
} from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

export class ContactFormDto extends createZodDto(contactFormSchema) {}
export class AdminContactQueryDto extends createZodDto(adminContactQuerySchema) {}
export class UpdateContactDto extends createZodDto(updateContactSchema) {}
export class ContactIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}

const contactRowSchema = z.object({
  id: z.string(),
  topic: z.enum(contactTopics),
  name: z.string(),
  email: z.string(),
  /** Mesajın ilk ~160 karakteri (liste satırı). */
  excerpt: z.string(),
  listingNo: z.number().int().nullable(),
  /** Üye mi (misafir değil). */
  member: z.boolean(),
  status: z.enum(contactStatuses),
  createdAt: z.iso.datetime(),
})

const adminContactPageSchema = z
  .object({
    items: z.array(contactRowSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
    counts: z.object({ new: z.number().int(), read: z.number().int(), replied: z.number().int() }),
  })
  .meta({ id: "AdminContactPage" })
export type AdminContactPage = z.infer<typeof adminContactPageSchema>
export class AdminContactPageDto extends createZodDto(adminContactPageSchema) {}

const adminContactDetailSchema = contactRowSchema
  .omit({ excerpt: true })
  .extend({
    message: z.string(),
    /** Gönderen üyeyse hesabı (silinmiş hesapta null). */
    user: z.object({ id: z.string(), name: z.string(), role: z.string() }).nullable(),
    /** İlgili ilan bulunduysa özeti. */
    listing: z
      .object({ no: z.number().int(), title: z.string().nullable(), slug: z.string().nullable(), status: z.string() })
      .nullable(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "AdminContactDetail" })
export type AdminContactDetail = z.infer<typeof adminContactDetailSchema>
export class AdminContactDetailDto extends createZodDto(adminContactDetailSchema) {}
