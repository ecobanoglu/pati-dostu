import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { contactStatusEnum, contactTopicEnum, createdAt, id, timestamps } from "./_common.js"
import { user } from "./auth.js"

export const notification = pgTable(
  "notification",
  {
    id: id(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text().notNull(),
    payload: jsonb().$type<Record<string, unknown>>().notNull(),
    readAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index().on(t.userId, t.readAt, t.createdAt.desc())]
)

/** Denetim kaydı: yalnızca eklenir, güncellenmez ve silinmez. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    actorId: text().references(() => user.id),
    action: text().notNull(),
    entity: text().notNull(),
    entityId: text().notNull(),
    diff: jsonb().$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.entity, t.entityId), index().on(t.actorId), index().on(t.createdAt)]
)

/**
 * İletişim formu mesajları (6. aşama 1b): iletisim@ adresine e-postayla da iletilir; admin panelinde "İletişim"
 * kutusunda okunur ve yanıtlandı olarak işaretlenir. Misafir de gönderebilir (`userId` boş). İlgili ilan bağlantısı
 * verildiyse ilan numarası saklanır. Silme yumuşaktır.
 */
export const contactMessage = pgTable(
  "contact_message",
  {
    id: id(),
    topic: contactTopicEnum().notNull(),
    name: text().notNull(),
    email: text().notNull(),
    message: text().notNull(),
    /** İlgili ilanın numarası (bağlantıdan çözülür); yoksa null. */
    listingNo: integer(),
    userId: text().references(() => user.id, { onDelete: "set null" }),
    status: contactStatusEnum().notNull().default("new"),
    ...timestamps,
  },
  (t) => [index().on(t.status, t.createdAt.desc())]
)
