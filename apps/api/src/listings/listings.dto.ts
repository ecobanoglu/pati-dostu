import {
  ageGroups,
  confirmPhoneChallengeSchema,
  guestPhoneSchema,
  phoneChallengePollSchema,
  genders,
  listingImagesSchema,
  listingOwnerStatusSchema,
  listingQuerySchema,
  listingSources,
  listingStatuses,
  listingTypes,
  rejectListingSchema,
  requestChangesSchema,
  reviewableFields,
  saveListingSchema,
  sizes,
  reviewFlags,
  reviewQueueQuerySchema,
  adminListingsQuerySchema,
  removeListingSchema,
} from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

// --- İstek -------------------------------------------------------------------

/** İlan kaydetme: taslak (submit: false) ya da onaya gönderim (submit: true); form ilanın tamamını gönderir. */
export class SaveListingDto extends createZodDto(saveListingSchema) {}
export class ListingOwnerStatusDto extends createZodDto(listingOwnerStatusSchema) {}
export class ListingImagesDto extends createZodDto(listingImagesSchema) {}
export class ListingQueryDto extends createZodDto(listingQuerySchema) {}
export class RejectListingDto extends createZodDto(rejectListingSchema) {}
export class RequestChangesDto extends createZodDto(requestChangesSchema) {}

/** /listings/{ref}: ilan numarası (100001) ya da uuid. */
export class ListingRefParamDto extends createZodDto(
  z.object({ ref: z.string().regex(/^(\d{6,10}|[0-9a-f-]{36})$/i) })
) {}
export class ListingIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class LocaleQueryDto extends createZodDto(z.object({ locale: z.enum(["tr", "en"]).default("tr") })) {}
export class AdminListingsQueryDto extends createZodDto(adminListingsQuerySchema) {}
export class RemoveListingDto extends createZodDto(removeListingSchema) {}

// --- Yanıt -------------------------------------------------------------------

const named = z.object({ name: z.string(), slug: z.string() })

/** Listelerde kullanılan ilan kartı. */
export const listingCardSchema = z
  .object({
    id: z.uuid(),
    listingNo: z.number().int(),
    /** Başlıktan üretilen kısa ad; adres /{tür}-sahiplendirme/{slug}-{listingNo}. Taslakta boş olabilir. */
    slug: z.string().nullable(),
    title: z.string().nullable(),
    type: z.enum(listingTypes),
    status: z.enum(listingStatuses),
    coverUrl: z.string().nullable(),
    /** Kartın görseli üzerindeki ikonlar: cinsiyet, aşılı, kısır. */
    gender: z.enum(genders),
    vaccinated: z.boolean(),
    neutered: z.boolean(),
    species: named.nullable(),
    city: named.nullable(),
    district: z.string().nullable(),
    publishedAt: z.iso.datetime().nullable(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: "ListingCard" })
export type ListingCard = z.infer<typeof listingCardSchema>

export class ListingPageDto extends createZodDto(
  z
    .object({
      items: z.array(listingCardSchema),
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
    })
    .meta({ id: "ListingPage" })
) {}

export class ListingCardListDto extends createZodDto(z.array(listingCardSchema).meta({ id: "ListingCardList" })) {}

/** İlanlarım satırı: kart + sahibinin görmesi gerekenler (görüntülenme, admin notu, red gerekçesi, son güncelleme). */
export const myListingSchema = listingCardSchema
  .extend({
    viewCount: z.number().int(),
    /** changes_requested: admin notu ve düzeltilecek alanlar. */
    reviewNote: z.string().nullable(),
    reviewFields: z.array(z.enum(reviewableFields)).nullable(),
    /** rejected: gerekçe. */
    rejectionReason: z.string().nullable(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "MyListing" })
export type MyListing = z.infer<typeof myListingSchema>

export class MyListingListDto extends createZodDto(z.array(myListingSchema).meta({ id: "MyListingList" })) {}

const detailFields = {
  description: z.string().nullable(),
  breed: named.nullable(),
  name: z.string().nullable(),
  gender: z.enum(genders),
  ageGroup: z.enum(ageGroups).nullable(),
  size: z.enum(sizes).nullable(),
  vaccinated: z.boolean(),
  neutered: z.boolean(),
  microchipped: z.boolean(),
  childFriendly: z.boolean(),
  source: z.enum(listingSources).nullable(),
  lastSeenAddress: z.string().nullable(),
  lastSeenLat: z.number().nullable(),
  lastSeenLng: z.number().nullable(),
  viewCount: z.number().int(),
}

/** Herkese açık ilan detayı. Telefon yalnızca ilan sahibi izin verdiyse ve bakan giriş yapmışsa döner. */
export class ListingDetailDto extends createZodDto(
  listingCardSchema
    .extend({
      ...detailFields,
      images: z.array(z.object({ url: z.string(), originalUrl: z.string() })),
      owner: z.object({
        id: z.string(),
        name: z.string(),
        image: z.string().nullable(),
        role: z.enum(["user", "clinic", "shelter", "admin"]),
        memberSince: z.iso.datetime(),
        /** Sahibinin yayındaki ilan sayısı ("Bireysel · 3 ilan"). */
        activeListings: z.number().int(),
      }),
      /**
       * İletişim: "Telefonumu göster" açıksa maskeli numara (0532 *** ** 67). Tam numara yalnızca giriş yapmış
       * kullanıcıya, ayrı uçtan (GET /listings/{ref}/phone) verilir; böylece detay herkese açık önbelleğe alınabilir
       * ve numara sayfa kaynağında yer almaz.
       */
      contact: z.object({
        showPhone: z.boolean(),
        phoneMasked: z.string().nullable(),
        /** Üye olmayanlar da (robot kontrolüyle) görebilir: POST /listings/{ref}/phone/guest ya da …/challenge. */
        guestPhone: z.boolean(),
      }),
      /** Yalnızca admin görür; diğerlerine null. */
      microchipNumber: z.string().nullable(),
    })
    .meta({ id: "ListingDetail" })
) {}

/** İlan sahibinin düzenleme formu için ilanı: ham kimlikler, fotoğraf anahtarları ve onay notları. */
export class OwnListingDto extends createZodDto(
  listingCardSchema
    .extend({
      ...detailFields,
      speciesId: z.uuid().nullable(),
      breedId: z.uuid().nullable(),
      cityId: z.uuid().nullable(),
      districtId: z.uuid().nullable(),
      microchipNumber: z.string().nullable(),
      showPhone: z.boolean(),
      /** Üye olmayanlar da robot kontrolüyle görebilir. */
      phonePublic: z.boolean(),
      /** İlana özel telefon (E.164); null = profildeki numara. */
      contactPhone: z.string().nullable(),
      images: z.array(z.object({ key: z.string(), url: z.string() })),
      /** changes_requested: admin notu ve düzeltilecek alanlar. */
      reviewNote: z.string().nullable(),
      reviewFields: z.array(z.enum(reviewableFields)).nullable(),
      /** rejected: gerekçe. */
      rejectionReason: z.string().nullable(),
      submittedAt: z.iso.datetime().nullable(),
    })
    .meta({ id: "OwnListing" })
) {}

/** GET /listings/{ref}/phone: ilanda gösterilen tam telefon numarası — ilana özel ya da profildeki (E.164, +90…). */
export class ListingPhoneDto extends createZodDto(z.object({ phone: z.string() }).meta({ id: "ListingPhone" })) {}

/** Admin onay kuyruğundaki ilan: kart + gönderen. */
const adminListingRowSchema = listingCardSchema
  .extend({
    owner: z.object({ id: z.string(), name: z.string(), email: z.string() }),
    submittedAt: z.iso.datetime().nullable(),
    viewCount: z.number().int(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "AdminListingRow" })
export type AdminListingRow = z.infer<typeof adminListingRowSchema>

const adminListingPageSchema = z
  .object({
    items: z.array(adminListingRowSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
    /** Durum sekmelerinin sayıları (tür ve arama süzgeci uygulanmış; taslaklar hariç). */
    counts: z.object({
      all: z.number().int(),
      pending: z.number().int(),
      active: z.number().int(),
      changes_requested: z.number().int(),
      rejected: z.number().int(),
      adopted: z.number().int(),
      closed: z.number().int(),
    }),
  })
  .meta({ id: "AdminListingPage" })
export type AdminListingPage = z.infer<typeof adminListingPageSchema>
export class AdminListingPageDto extends createZodDto(adminListingPageSchema) {}

// --- Admin: onay kuyruğu ve inceleme --------------------------------------------------------------------------------

export class ReviewQueueQueryDto extends createZodDto(reviewQueueQuerySchema) {}

const reviewFlag = z.enum(reviewFlags)

const reviewQueueItemSchema = listingCardSchema
  .extend({
    submittedAt: z.iso.datetime().nullable(),
    owner: z.object({ id: z.string(), name: z.string(), role: z.enum(["user", "clinic", "shelter", "admin"]) }),
    /** Basit otomatik kontrollerin işaretleri. */
    flags: z.array(reviewFlag),
  })
  .meta({ id: "ReviewQueueItem" })
export type ReviewQueueItem = z.infer<typeof reviewQueueItemSchema>

const reviewQueueSchema = z
  .object({
    items: z.array(reviewQueueItemSchema),
    /** Süzgeç sayıları (kuyruğun tamamı üzerinden). */
    counts: z.object({
      all: z.number().int(),
      flagged: z.number().int(),
      organization: z.number().int(),
      resubmitted: z.number().int(),
    }),
  })
  .meta({ id: "ReviewQueue" })
export type ReviewQueue = z.infer<typeof reviewQueueSchema>
export class ReviewQueueDto extends createZodDto(reviewQueueSchema) {}

const reviewInfoSchema = z
  .object({
    status: z.string(),
    submittedAt: z.iso.datetime().nullable(),
    /** Daha önce incelenmiş (reddedilmiş / düzeltme istenmiş / onaylanmış) ve yeniden gönderilmiş. */
    resubmitted: z.boolean(),
    /** Önceki incelemede kullanıcıya yazılan not / red gerekçesi (varsa). */
    previousNote: z.string().nullable(),
    previousFields: z.array(z.enum(reviewableFields)).nullable(),
    flags: z.array(reviewFlag),
    /** İçerik taraması: alan + neden (phone, email, url, iban, price, banned_term). */
    contentMatches: z.array(z.object({ field: z.string(), reason: z.string() })),
    owner: z.object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      emailVerified: z.boolean(),
      role: z.enum(["user", "clinic", "shelter", "admin"]),
      createdAt: z.iso.datetime(),
      /** Bu ilan dışındaki (silinmemiş) ilanları. */
      otherListings: z.number().int(),
      /** Kullanıcı ya da ilanları hakkındaki şikâyetler. */
      reports: z.number().int(),
      /** Reddedilen ilan kararları. */
      rejections: z.number().int(),
    }),
  })
  .meta({ id: "ReviewInfo" })
export type ReviewInfo = z.infer<typeof reviewInfoSchema>
export class ReviewInfoDto extends createZodDto(reviewInfoSchema) {}

export class RejectionReasonListDto extends createZodDto(
  z.array(z.object({ id: z.uuid(), slug: z.string(), label: z.string() })).meta({ id: "RejectionReasonList" })
) {}

/** Telefondaki misafirin isteği: Turnstile yanıtı. */
export class GuestPhoneDto extends createZodDto(guestPhoneSchema) {}

/** QR'ı okutan telefonun onayı. */
export class ConfirmPhoneChallengeDto extends createZodDto(confirmPhoneChallengeSchema) {}

/** Bilgisayarın onay sorgusu. */
export class PhoneChallengePollDto extends createZodDto(phoneChallengePollSchema) {}

/** Başlatılan doğrulama: `token` QR koda, `secret` yalnız isteyen tarayıcıya. */
export class PhoneChallengeDto extends createZodDto(
  z.object({ token: z.string(), secret: z.string(), expiresAt: z.iso.datetime() }).meta({ id: "PhoneChallenge" })
) {}

/** Doğrulamanın durumu: onaylanana kadar `phone` null. */
export class PhoneChallengeStatusDto extends createZodDto(
  z.object({ phone: z.string().nullable() }).meta({ id: "PhoneChallengeStatus" })
) {}
