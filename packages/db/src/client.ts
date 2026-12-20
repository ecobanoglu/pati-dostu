import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema/index.js"

export type CreateDbOptions = {
  /** Havuzdaki en fazla bağlantı. Vercel Function'da küçük tutulur. */
  max?: number
  /** Bir sorgunun en uzun süresi (saniye; bağlantı bekleme dahil). Verilmezse sınır yok (seed, demo gibi betikler). */
  queryTimeout?: number
}

/**
 * Drizzle istemcisi. Supabase "Transaction pooler" (PgBouncer) hazır ifadeleri desteklemediği için
 * `prepare: false`; yerel Postgres'te de aynı ayarla çalışır. `max_pipeline: 1`: Supabase pooler'ı (Supavisor 2.10
 * öncesi) transaction modunda tek bağlantıya art arda yollanan sorgulara yanıt vermez — `Promise.all` kullanan her
 * istek zaman aşımına kadar takılıyordu; bu ayarla bağlantı başına tek sorgu yollanır, diğerleri sırasını bekler.
 * Ayar işlem (transaction) içini kapsamaz: `tx` ile `Promise.all` kullanma, sorguları tek tek bekle.
 */
export function createDb(url: string, options: CreateDbOptions = {}) {
  const client = postgres(url, {
    prepare: false,
    max: options.max ?? 10,
    max_pipeline: 1,
    ...(options.queryTimeout ? { query_timeout: options.queryTimeout } : {}),
  })
  const db = drizzle({ client, schema, casing: "snake_case" })
  return Object.assign(db, { close: () => client.end() })
}

export type Database = ReturnType<typeof createDb>
