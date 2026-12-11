/**
 * Bekleyen migration'ları uygular: `pnpm db:migrate`.
 *
 * `drizzle-kit migrate` hata olunca nedeni yazmadan çıkıyor (ör. yanlış şifre, ulaşılamayan sunucu); bu betik aynı
 * dosyaları ve aynı kayıt tablosunu (`drizzle.__drizzle_migrations`) kullanır ama nedeni ve olası çözümü yazar.
 * Adres: `DIRECT_URL`, yoksa `DATABASE_URL`. Şifre hiçbir çıktıda yer almaz.
 */
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"

/** Sık görülen bağlantı hataları için ipucu (hata kodu ya da iletisinin bir parçası → açıklama). */
const HINTS: Array<[RegExp, string]> = [
  [
    /28P01|password authentication/i,
    "Veritabanı şifresi yanlış ya da şifredeki özel karakterler kodlanmamış (@ → %40).",
  ],
  [
    /tenant or user not found|ENOIDENTIFIER|28000/i,
    "Kullanıcı adı ya da sunucu yanlış: Supabase pooler'da kullanıcı adı postgres.<proje-kimliği> olmalı; adresi Connect penceresinden yeniden kopyalayın.",
  ],
  [
    /ENOTFOUND|ENETUNREACH|EHOSTUNREACH|ETIMEDOUT|CONNECT_TIMEOUT/i,
    "Sunucuya ulaşılamadı: Supabase'te 'Direct connection' yerine 'Session pooler' adresini kullanın ve adresi denetleyin.",
  ],
  [/ECONNREFUSED/i, "Sunucu bağlantıyı reddetti: adres ve port doğru mu, veritabanı çalışıyor mu?"],
]

/** Bağlantı adresini ayrıştırır; bozuksa şifreyi göstermeden anlaşılır bir hata verir. */
function parseUrl(raw: string | undefined): URL {
  if (!raw) throw new Error("DIRECT_URL veya DATABASE_URL tanımlı değil.")
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new Error(
      "Bağlantı adresi okunamadı. postgresql://kullanıcı:şifre@sunucu:5432/postgres biçiminde olmalı; şifredeki @ : / ? # % karakterleri kodlanmalı."
    )
  }
  if (!/^postgres(ql)?:$/.test(url.protocol)) throw new Error("Bağlantı adresi postgresql:// ile başlamalı.")
  if (/YOUR-PASSWORD|\[|%5B/i.test(url.password)) {
    throw new Error("Adresteki [YOUR-PASSWORD] yerine (köşeli parantezler olmadan) veritabanı şifresini yazın.")
  }
  if (url.port === "6543") {
    throw new Error("Bu 'Transaction pooler' adresi (6543); migration için 'Session pooler' adresini (5432) kullanın.")
  }
  return url
}

/** Hatanın asıl nedenini bulur (Drizzle veritabanı hatasını `cause` içine sarar) ve ipucuyla birlikte yazar. */
function report(error: unknown) {
  let root = error
  while (root instanceof Error && root.cause) root = root.cause
  const code = root instanceof Error && "code" in root ? String(root.code) : ""
  const message = root instanceof Error ? root.message : String(root)
  console.error(`\nMigration uygulanamadı: ${message}${code ? ` (${code})` : ""}`)
  const hint = HINTS.find(([pattern]) => pattern.test(`${code} ${message}`))?.[1]
  if (hint) console.error(`Olası neden: ${hint}`)
}

/** Bağlanır, bekleyen migration'ları uygular ve kaç migration'ın kayıtlı olduğunu yazar. */
async function main() {
  const url = parseUrl(process.env.DIRECT_URL || process.env.DATABASE_URL)
  console.log(`Veritabanı: ${url.hostname}:${url.port || "5432"}${url.pathname}`)
  const client = postgres(url.toString(), { max: 1, connect_timeout: 15, onnotice: () => {} })
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" })
    const [row] = await client<[{ count: number }]>`select count(*)::int as count from drizzle.__drizzle_migrations`
    console.log(`Tamam: veritabanında ${row.count} migration uygulanmış durumda.`)
  } finally {
    await client.end({ timeout: 5 })
  }
}

try {
  await main()
} catch (error) {
  report(error)
  process.exitCode = 1
}
