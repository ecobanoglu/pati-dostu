import { createHash, timingSafeEqual } from "node:crypto"

import { type CanActivate, type ExecutionContext, HttpStatus, Injectable } from "@nestjs/common"

import { AppException, ErrorCode } from "../common/errors.js"
import { env } from "../config/env.js"

/** Uzunluk sızmasın diye değerlerin özetleri karşılaştırılır. */
const digest = (value: string) => createHash("sha256").update(value).digest()

/**
 * İçerik ajanının anahtarı (`Authorization: Bearer …` = `CONTENT_AGENT_TOKEN`). Anahtar yalnız bu modülün uçlarını
 * açar: taslak ekleme ve konu bilgileri; oturum açmaz, başka hiçbir uca yetki vermez. Tanımlı değilse uçlar kapalıdır.
 */
@Injectable()
export class ContentAgentGuard implements CanActivate {
  /** Anahtar eşleşmezse 401; sunucuda hiç tanımlı değilse iletide belirtilir (kurulum hatası ayırt edilsin). */
  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<{ headers: { authorization?: string } }>()
    const token = headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
    if (!env.CONTENT_AGENT_TOKEN) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ErrorCode.UNAUTHORIZED,
        "Sunucuda CONTENT_AGENT_TOKEN tanımlı değil."
      )
    }
    if (!token || !timingSafeEqual(digest(token), digest(env.CONTENT_AGENT_TOKEN))) {
      throw new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Anahtar geçersiz.")
    }
    return true
  }
}
