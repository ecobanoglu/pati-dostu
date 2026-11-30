import {
  createBreedSchema,
  createForumCategorySchema,
  createPostCategorySchema,
  createRejectionReasonSchema,
  createSpeciesSchema,
  dictionaryOrderSchema,
  districtSchema,
  updateBreedSchema,
  updateForumCategorySchema,
  updatePostCategorySchema,
  updateRejectionReasonSchema,
  updateSpeciesSchema,
} from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

export class CreateSpeciesDto extends createZodDto(createSpeciesSchema) {}
export class UpdateSpeciesDto extends createZodDto(updateSpeciesSchema) {}
export class CreateBreedDto extends createZodDto(createBreedSchema) {}
export class UpdateBreedDto extends createZodDto(updateBreedSchema) {}
export class CreateForumCategoryDto extends createZodDto(createForumCategorySchema) {}
export class UpdateForumCategoryDto extends createZodDto(updateForumCategorySchema) {}
export class CreatePostCategoryDto extends createZodDto(createPostCategorySchema) {}
export class UpdatePostCategoryDto extends createZodDto(updatePostCategorySchema) {}
export class DistrictDto extends createZodDto(districtSchema) {}
export class CreateRejectionReasonDto extends createZodDto(createRejectionReasonSchema) {}
export class UpdateRejectionReasonDto extends createZodDto(updateRejectionReasonSchema) {}
export class DictionaryOrderDto extends createZodDto(dictionaryOrderSchema) {}
export class DictionaryIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class PostTypeQueryDto extends createZodDto(z.object({ type: z.enum(["blog", "news"]).default("blog") })) {}

const localized = z.object({ tr: z.string(), en: z.string().optional() })

const createdSchema = z.object({ id: z.uuid(), slug: z.string() }).meta({ id: "DictionaryCreated" })
export class DictionaryCreatedDto extends createZodDto(createdSchema) {}

const speciesListSchema = z
  .array(
    z.object({
      id: z.uuid(),
      slug: z.string(),
      name: localized,
      icon: z.string().nullable(),
      sortOrder: z.number().int(),
      breedCount: z.number().int(),
      listingCount: z.number().int(),
    })
  )
  .meta({ id: "AdminSpeciesList" })
export class AdminSpeciesListDto extends createZodDto(speciesListSchema) {}

const breedListSchema = z
  .array(
    z.object({
      id: z.uuid(),
      slug: z.string(),
      name: localized,
      size: z.enum(["small", "medium", "large"]).nullable(),
      isMixed: z.boolean(),
      active: z.boolean(),
      sortOrder: z.number().int(),
      listingCount: z.number().int(),
    })
  )
  .meta({ id: "AdminBreedList" })
export class AdminBreedListDto extends createZodDto(breedListSchema) {}

const forumCategoryListSchema = z
  .array(
    z.object({
      id: z.uuid(),
      slug: z.string(),
      name: localized,
      description: localized.nullable(),
      sortOrder: z.number().int(),
      /** Görünen (silinmemiş) konu sayısı. */
      count: z.number().int(),
    })
  )
  .meta({ id: "AdminForumCategoryList" })
export class AdminForumCategoryListDto extends createZodDto(forumCategoryListSchema) {}

const postCategoryListSchema = z
  .array(
    z.object({
      id: z.uuid(),
      slug: z.string(),
      name: localized,
      sortOrder: z.number().int(),
      /** Silinmemiş yazı sayısı. */
      count: z.number().int(),
    })
  )
  .meta({ id: "AdminPostCategoryList" })
export class AdminPostCategoryListDto extends createZodDto(postCategoryListSchema) {}

const cityListSchema = z
  .array(
    z.object({
      id: z.uuid(),
      slug: z.string(),
      name: z.string(),
      plateCode: z.number().int(),
      districtCount: z.number().int(),
    })
  )
  .meta({ id: "AdminCityList" })
export class AdminCityListDto extends createZodDto(cityListSchema) {}

const districtListSchema = z
  .array(z.object({ id: z.uuid(), slug: z.string(), name: z.string(), listingCount: z.number().int() }))
  .meta({ id: "AdminDistrictList" })
export class AdminDistrictListDto extends createZodDto(districtListSchema) {}

const reasonListSchema = z
  .array(
    z.object({ id: z.uuid(), slug: z.string(), label: localized, active: z.boolean(), sortOrder: z.number().int() })
  )
  .meta({ id: "AdminRejectionReasonList" })
export class AdminRejectionReasonListDto extends createZodDto(reasonListSchema) {}
