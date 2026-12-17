import { HttpStatus, Injectable, Logger } from "@nestjs/common"

import { AppException, ErrorCode } from "../common/errors.js"
import { env } from "../config/env.js"

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

/**
 * Cloudflare Turnstile ("robot değilim" kontrolü): tarayıcının aldığı yanıtı Cloudflare'e doğrulatır. Her yanıt tek
 * kullanımlıktır. Ziyaretçinin IP adresi Cloudflare'e ayrıca gönderilmez (isteğe bağlı alan, kullanılmıyor).
 */
@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name)

  /** Gizli anahtar girilmiş mi; girilmemişse misafire numara gösterme kapalıdır. */
  readonly enabled = Boolean(env.TURNSTILE_SECRET_KEY)

  /** Yanıt geçerli değilse ya da Cloudflare'e ulaşılamazsa 400 CAPTCHA_FAILED (kuşkuda numara gösterilmez). */
  async verify(captcha: string): Promise<void> {
    if (env.TURNSTILE_SECRET_KEY && (await this.check(env.TURNSTILE_SECRET_KEY, captcha))) return
    throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.CAPTCHA_FAILED, "Doğrulama başarısız.")
  }

  /** siteverify isteği; ağ hatası günlüğe yazılır ve başarısız sayılır. */
  private async check(secret: string, response: string): Promise<boolean> {
    try {
      const res = await fetch(VERIFY_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ secret, response }),
        signal: AbortSignal.timeout(8_000),
      })
      const body = (await res.json()) as { success?: boolean; "error-codes"?: string[] }
      if (!body.success) this.logger.warn(`Turnstile reddetti: ${body["error-codes"]?.join(", ") ?? res.status}`)
      return body.success === true
    } catch (error) {
      this.logger.error(`Turnstile'a ulaşılamadı: ${error instanceof Error ? error.message : String(error)}`)
      return false
    }
  }
}
