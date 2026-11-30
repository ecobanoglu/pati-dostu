/**
 * Uçtan uca (Playwright) test veritabanını hazırlar: yoksa oluşturur, migration'ları uygular, kullanıcı verisini
 * boşaltır ve başlangıç verisini (seed — il/ilçe, tür/ırk, kategoriler, içerik filtresi; demo yok) ekler.
 *
 * Çalıştır: pnpm db:e2e:reset  (Playwright API sunucusunu başlatmadan önce kendisi çağırır)
 *
 * Hedef: `E2E_DATABASE_URL`, yoksa `DATABASE_URL`'deki veritabanı adı + "_e2e" (ör. patidostu → patidostu_e2e).
 * Güvenlik: adı "_e2e" ile bitmeyen ya da yerel olmayan bir veritabanına dokunmaz (geliştirme / yayın verisi asla
 * silinmez).
 */
import { spawnSync } from "node:child_process"

import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"

/** Test veritabanının bağlantı adresi. */
export function e2eDatabaseUrl(): string {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  const base = process.env.DATABASE_URL
  if (!base) throw new Error("DATABASE_URL tanımlı değil (.env)")
  const url = new URL(base)
  url.pathname = `${url.pathname.replace(/^\//, "")}_e2e`
  return url.toString()
}

/**
 * Sözlük tabloları: kimlikleri koşular arasında korunur (yeniden kullanılan web derlemesi önbellekteki şehir / tür
 * kimlikleriyle çalışabilsin). Diğer tüm tablolar her koşuda boşaltılır.
 */
const KEEP = new Set([
  "city",
  "district",
  "species",
  "breed",
  "forum_category",
  "post_category",
  "moderation_rule",
  "banned_term",
  "rejection_reason",
])

/**
 * Test veritabanını hazırlar: yoksa oluşturur (`E2E_FRESH_DB=1` ise önce siler), migration'ları uygular, sözlük
 * dışındaki tabloları boşaltır (kimlik sayaçları sıfırlanmaz — eski önbellekle ilan numarası çakışmasın) ve seed'i
 * çalıştırır.
 */
async function reset() {
  const target = new URL(e2eDatabaseUrl())
  const name = decodeURIComponent(target.pathname.replace(/^\//, ""))
  if (!/^[a-z0-9_]+_e2e$/i.test(name)) throw new Error(`Test veritabanı adı "_e2e" ile bitmeli: ${name}`)
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(target.hostname)) {
    throw new Error(`Test veritabanı yalnız yerel olabilir: ${target.hostname}`)
  }

  // Yönetim bağlantısı: aynı sunucuda "postgres" veritabanı.
  const admin = new URL(target)
  admin.pathname = "/postgres"
  const sql = postgres(admin.toString(), { max: 1, onnotice: () => {} })
  if (process.env.E2E_FRESH_DB) await sql.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`)
  const [exists] = await sql`select 1 from pg_database where datname = ${name}`
  if (!exists) await sql.unsafe(`CREATE DATABASE "${name}"`)
  await sql.end()

  const client = postgres(target.toString(), { max: 1, onnotice: () => {} })
  await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" })
  const tables = await client<Array<{ tablename: string }>>`
    select tablename from pg_tables where schemaname = 'public'`
  const wipe = tables.map((t) => t.tablename).filter((t) => !KEEP.has(t))
  if (wipe.length) await client.unsafe(`TRUNCATE ${wipe.map((t) => `"${t}"`).join(", ")} CASCADE`)
  await client.end()

  // Seed ayrı süreçte (DATABASE_URL'yi okuyup modül yüklenirken bağlanır).
  const seed = spawnSync(process.execPath, ["--import", "tsx", "src/seed/index.ts"], {
    env: { ...process.env, DATABASE_URL: target.toString() },
    stdio: "inherit",
  })
  if (seed.status !== 0) throw new Error("Seed başarısız")
  console.log(`Test veritabanı hazır: ${name}`)
}

await reset()
