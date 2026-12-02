/**
 * İlk admin hesabı: `pnpm db:make-admin <e-posta>`.
 *
 * Yayında admin rolünü arayüzden yalnız başka bir admin verebilir (Kullanıcılar sayfası); ilk admin bu betikle atanır.
 * Hesap önce sitede normal yolla açılmalı ve e-postası doğrulanmalıdır. Oturumları kapatılır: kişi yeniden giriş
 * yapınca admin menüsünü görür. Yayın veritabanında çalıştırmak için DATABASE_URL yayın adresini göstermeli.
 */
import { and, eq, isNull } from "drizzle-orm"

import { createDb } from "../client.js"
import { session, user } from "../schema/index.js"

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.error("Kullanım: pnpm db:make-admin <e-posta>")
  process.exit(1)
}
const url = process.env.DATABASE_URL
if (!url) throw new Error("DATABASE_URL tanımlı değil (.env)")
const db = createDb(url, { max: 1 })

/** Hesabı bulur, denetler ve admin yapar; sonucu yazar. */
async function main(target: string) {
  const [row] = await db
    .select({ id: user.id, name: user.name, role: user.role, emailVerified: user.emailVerified })
    .from(user)
    .where(and(eq(user.email, target), isNull(user.deletedAt)))
  if (!row) throw new Error(`${target} ile kayıtlı hesap yok — önce sitede kayıt olun.`)
  if (!row.emailVerified)
    throw new Error(`${target} e-postasını henüz doğrulamamış — önce doğrulama bağlantısına tıklayın.`)
  if (row.role === "admin") {
    console.log(`${row.name} zaten admin.`)
    return
  }
  await db.update(user).set({ role: "admin", updatedAt: new Date() }).where(eq(user.id, row.id))
  await db.delete(session).where(eq(session.userId, row.id))
  console.log(`${row.name} (${target}) artık admin. Oturumları kapatıldı; yeniden giriş yapınca admin paneli açılır.`)
}

try {
  await main(email)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await db.close()
}
