import { createHash } from "node:crypto"

import { HttpStatus, Injectable, Logger } from "@nestjs/common"
import type { Redis } from "@upstash/redis"

import { AppException, ErrorCode } from "../common/errors.js"
import { InjectRedis } from "./redis.token.js"

/**
 * Sınırlanan işlemler ve kotaları (kullanıcı başına, sabit pencere). Yeni yazma ucu eklerken buraya satır ekleyin.
 * Sınırlar kötüye kullanımı (spam) durdurmak içindir; normal kullanımda hissedilmemeli.
 */
const LIMITS = {
  /** Mesaj gönderme: dakikada 30. */
  message: { tokens: 30, windowSeconds: 60 },
  /** Yeni konuşma başlatma (farklı ilanlara ilk mesaj): saatte 20. */
  conversation: { tokens: 20, windowSeconds: 60 * 60 },
  /** İlan yorumu: 10 dakikada 10. */
  comment: { tokens: 10, windowSeconds: 10 * 60 },
  /** Şikâyet: saatte 10. */
  report: { tokens: 10, windowSeconds: 60 * 60 },
  /** Topluluk konusu açma: saatte 5. */
  topic: { tokens: 5, windowSeconds: 60 * 60 },
  /** Topluluk cevabı: 10 dakikada 20. */
  reply: { tokens: 20, windowSeconds: 10 * 60 },
  /** İletişim formu (üye ya da misafir IP'si başına): saatte 5. */
  contact: { tokens: 5, windowSeconds: 60 * 60 },
  /** Fotoğraf yükleme adresi (ilan, topluluk konusu, profil toplamı): saatte 100 — 20 ilan × 5 fotoğraf. */
  upload: { tokens: 100, windowSeconds: 60 * 60 },
  /** Yeni ilan (taslak dahil): saatte 20 — çok hayvanı olan barınaklar takılmasın. */
  listing: { tokens: 20, windowSeconds: 60 * 60 },
  /** Kurum başvurusu: saatte 5. */
  application: { tokens: 5, windowSeconds: 60 * 60 },
  /** Misafirin gördüğü telefon numarası (IP başına): günde 30 — mobil operatörlerde IP paylaşıldığı için bol. */
  guestPhone: { tokens: 30, windowSeconds: 24 * 60 * 60 },
  /** Misafirin QR kod isteği (IP başına): saatte 30. */
  phoneChallenge: { tokens: 30, windowSeconds: 60 * 60 },
  /** İçerik ajanının taslakları: günde 10 (planlanan 3; elle denemelere pay). */
  agentDraft: { tokens: 10, windowSeconds: 24 * 60 * 60 },
} as const satisfies Record<string, { tokens: number; windowSeconds: number }>

export type RateLimitAction = keyof typeof LIMITS

/** Better Auth'un `rateLimit.customStorage` olarak kabul ettiği sayaç. */
export type AuthRateLimitStorage = {
  consume(key: string, rule: { window: number; max: number }): Promise<{ allowed: boolean; retryAfter: number | null }>
}

/**
 * İstek sınırlama: Redis'te sabit pencereli sayaç (INCR + EXPIRE). Sınır aşılırsa 429 TOO_MANY_REQUESTS
 * (`details.retryAfter`: saniye). Redis ayarlı değilse ya da ulaşılamıyorsa istek geçer (sınırlama yüzünden asıl
 * işlem durmasın; uyarı günlüğe yazılır).
 *
 * Neden @upstash/ratelimit değil: 2.1+ sürümlerinin Lua betikleri yalnız Upstash'in tanıdığı bir bayrak
 * (`allow-key-locking`) kullanıyor; yerel Redis 8 bunu reddediyor. Bu sayaç her iki ortamda da aynı çalışır.
 */
@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name)

  constructor(@InjectRedis() private readonly redis: Redis | null) {}

  /** Kullanıcının bu işlem için kotası kaldıysa geçer, dolduysa 429 fırlatır. */
  async consume(action: RateLimitAction, userId: string): Promise<void> {
    const { tokens, windowSeconds } = LIMITS[action]
    const hit = await this.hit(action, userId, windowSeconds)
    if (hit && hit.used > tokens) {
      throw new AppException(HttpStatus.TOO_MANY_REQUESTS, ErrorCode.TOO_MANY_REQUESTS, "Çok fazla istek.", {
        retryAfter: hit.retryAfter,
      })
    }
  }

  /**
   * Better Auth'un istek sınırı deposu (giriş, kayıt, şifre sıfırlama…). Belleği yalnız kendi örneğini bilir; Vercel'de
   * birden çok örnek çalıştığı için sayaç Redis'te tutulur. Anahtarda IP adresi ve (şifre sıfırlamada) kod bulunabildiği
   * için yalnız özeti yazılır. Redis ayarlı değilse `undefined`: Better Auth kendi bellek sayacını kullanır.
   */
  authStorage(): AuthRateLimitStorage | undefined {
    if (!this.redis) return undefined
    return {
      consume: async (key, { window, max }) => {
        const hit = await this.hit("auth", createHash("sha256").update(key).digest("hex").slice(0, 32), window)
        const allowed = !hit || hit.used <= max
        return { allowed, retryAfter: allowed ? null : hit.retryAfter }
      },
    }
  }

  /** Sayacı bir artırır; penceredeki kullanım ve pencerenin bitmesine kalan saniye. Redis yoksa / hata verirse null. */
  private async hit(
    scope: string,
    id: string,
    windowSeconds: number
  ): Promise<{ used: number; retryAfter: number } | null> {
    if (!this.redis) return null
    const now = Math.floor(Date.now() / 1000)
    const window = Math.floor(now / windowSeconds)
    const key = `ratelimit:${scope}:${id}:${window}`
    try {
      const used = await this.redis.incr(key)
      // Pencerenin ilk isteğinde süre verilir; anahtar pencere bitince kendiliğinden silinir.
      if (used === 1) await this.redis.expire(key, windowSeconds)
      return { used, retryAfter: Math.max(1, (window + 1) * windowSeconds - now) }
    } catch (error) {
      this.logger.warn(`İstek sınırı denetlenemedi (${scope}): ${String(error)}`)
      return null
    }
  }
}
