import { createHash, randomBytes } from "node:crypto"

import { HttpStatus, Injectable } from "@nestjs/common"
import { type Database, phoneChallenge } from "@pati-dostu/db"
import { and, eq, gt, isNotNull, isNull, lt } from "drizzle-orm"

import { AppException, ErrorCode } from "../common/errors.js"
import { InjectDb } from "../database/database.module.js"
import { RateLimitService } from "../redis/rate-limit.service.js"
import { ListingsService } from "./listings.service.js"
import { TurnstileService } from "./turnstile.service.js"

/** QR kodun geçerlilik süresi. */
const CHALLENGE_MS = 3 * 60 * 1000

/** Anahtarların yalnız özeti saklanır (veritabanı okunsa da açık doğrulamalar kullanılamaz). */
const digest = (value: string) => createHash("sha256").update(value).digest("hex")

/** Misafirin istek sayacı anahtarı: IP adresinin özeti (adresin kendisi hiçbir yerde saklanmaz). */
const guestKey = (ip: string) => `guest:${digest(ip).slice(0, 32)}`

/**
 * Üye olmayanlara telefon numarası (ilan sahibi "Üye olmayanlar da görebilsin"i açtıysa):
 * - Telefonda: Turnstile yanıtıyla doğrudan (`reveal`).
 * - Bilgisayarda: QR kod. `start` iki ayrı anahtar üretir — `token` QR'da (telefon bununla onaylar), `secret` yalnız
 *   isteyen tarayıcıda (numara bununla alınır). Telefon `confirm`'i Turnstile yanıtıyla çağırır (QR'ı bir betik de
 *   okuyabilir); bilgisayar `poll` ile onayı bekler. Numara bir kez verilir ve kayıt silinir.
 */
@Injectable()
export class GuestPhoneService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly listings: ListingsService,
    private readonly turnstile: TurnstileService,
    private readonly rateLimit: RateLimitService
  ) {}

  /** Telefondaki misafir: kontrol geçerse numarayı döndürür. */
  async reveal(ref: string, captcha: string, ip: string): Promise<{ phone: string }> {
    const { phone } = await this.listings.guestPhone(ref)
    await this.rateLimit.consume("guestPhone", guestKey(ip))
    await this.turnstile.verify(captcha)
    return { phone }
  }

  /** QR kodla doğrulama başlatır; süresi geçmiş kayıtları da temizler (ayrı bir zamanlanmış iş gerekmez). */
  async start(ref: string, ip: string) {
    const { listingId } = await this.listings.guestPhone(ref)
    await this.rateLimit.consume("phoneChallenge", guestKey(ip))
    await this.db.delete(phoneChallenge).where(lt(phoneChallenge.expiresAt, new Date()))
    const token = randomBytes(24).toString("base64url")
    const secret = randomBytes(24).toString("base64url")
    const expiresAt = new Date(Date.now() + CHALLENGE_MS)
    await this.db
      .insert(phoneChallenge)
      .values({ listingId, tokenHash: digest(token), secretHash: digest(secret), expiresAt })
    return { token, secret, expiresAt: expiresAt.toISOString() }
  }

  /** QR'ı okutan telefon: kontrol geçerse doğrulamayı onaylar. Numara telefona dönmez, bilgisayarda görünür. */
  async confirm(token: string, captcha: string): Promise<void> {
    const open = and(
      eq(phoneChallenge.tokenHash, digest(token)),
      isNull(phoneChallenge.confirmedAt),
      gt(phoneChallenge.expiresAt, new Date())
    )
    const [found] = await this.db.select({ id: phoneChallenge.id }).from(phoneChallenge).where(open)
    if (!found) throw this.expired()
    await this.turnstile.verify(captcha)
    const updated = await this.db
      .update(phoneChallenge)
      .set({ confirmedAt: new Date() })
      .where(open)
      .returning({ id: phoneChallenge.id })
    if (!updated.length) throw this.expired()
  }

  /**
   * Bilgisayardaki pencerenin sorgusu: onaylanmadıysa `phone: null`, onaylandıysa numara (bir kez; kayıt silinir).
   * Süresi geçen ya da kullanılmış doğrulama 410 CHALLENGE_EXPIRED.
   */
  async poll(secret: string, ip: string): Promise<{ phone: string | null }> {
    const mine = and(eq(phoneChallenge.secretHash, digest(secret)), gt(phoneChallenge.expiresAt, new Date()))
    const [row] = await this.db
      .select({ confirmedAt: phoneChallenge.confirmedAt, listingId: phoneChallenge.listingId })
      .from(phoneChallenge)
      .where(mine)
    if (!row) throw this.expired()
    if (!row.confirmedAt) return { phone: null }
    await this.rateLimit.consume("guestPhone", guestKey(ip))
    const used = await this.db
      .delete(phoneChallenge)
      .where(and(mine, isNotNull(phoneChallenge.confirmedAt)))
      .returning({ id: phoneChallenge.id })
    if (!used.length) throw this.expired()
    // İzin bu arada kapatılmış ya da ilan yayından kalkmış olabilir: yeniden denetlenir.
    const { phone } = await this.listings.guestPhone(row.listingId)
    return { phone }
  }

  /** Doğrulama yok, süresi geçmiş ya da kullanılmış. */
  private expired() {
    return new AppException(HttpStatus.GONE, ErrorCode.CHALLENGE_EXPIRED, "Doğrulamanın süresi doldu.")
  }
}
