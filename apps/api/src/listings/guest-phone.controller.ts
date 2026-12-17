import { Body, Controller, Header, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common"
import { ApiOperation, ApiTags } from "@nestjs/swagger"
import type { Request } from "express"
import { ZodResponse } from "nestjs-zod"

import { Public } from "../auth/decorators.js"
import { clientIp } from "../common/client-ip.js"
import {
  ConfirmPhoneChallengeDto,
  GuestPhoneDto,
  ListingPhoneDto,
  ListingRefParamDto,
  PhoneChallengeDto,
  PhoneChallengePollDto,
  PhoneChallengeStatusDto,
} from "./listings.dto.js"
import { GuestPhoneService } from "./guest-phone.service.js"

/** Üye olmayanlara telefon numarası: telefonda Turnstile, bilgisayarda QR kod + telefonda Turnstile. */
@ApiTags("listings")
@Public()
@Controller()
export class GuestPhoneController {
  constructor(private readonly guestPhone: GuestPhoneService) {}

  /** Telefondaki misafir: Turnstile yanıtıyla numara. */
  @Post("listings/:ref/phone/guest")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "İlan sahibinin telefonu (misafir, Turnstile ile)" })
  @ZodResponse({ status: 200, type: ListingPhoneDto })
  reveal(
    @Param() { ref }: ListingRefParamDto,
    @Body() { captcha }: GuestPhoneDto,
    @Req() req: Request
  ): Promise<ListingPhoneDto> {
    return this.guestPhone.reveal(ref, captcha, clientIp(req.headers, req.socket.remoteAddress))
  }

  /** Bilgisayardaki misafir: QR kod için doğrulama başlatır. */
  @Post("listings/:ref/phone/challenge")
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "QR kodla telefon doğrulaması başlat" })
  @ZodResponse({ status: 201, type: PhoneChallengeDto })
  start(@Param() { ref }: ListingRefParamDto, @Req() req: Request): Promise<PhoneChallengeDto> {
    return this.guestPhone.start(ref, clientIp(req.headers, req.socket.remoteAddress))
  }

  /** QR'ı okutan telefon onaylar. */
  @Post("phone-challenges/confirm")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "QR doğrulamasını telefondan onayla" })
  confirm(@Body() { token, captcha }: ConfirmPhoneChallengeDto): Promise<void> {
    return this.guestPhone.confirm(token, captcha)
  }

  /** Bilgisayar onayı bekler; onaylanınca numara bir kez döner. (POST: anahtar adreste / günlüklerde görünmesin.) */
  @Post("phone-challenges/poll")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "QR doğrulamasının sonucu" })
  @ZodResponse({ status: 200, type: PhoneChallengeStatusDto })
  poll(@Body() { secret }: PhoneChallengePollDto, @Req() req: Request): Promise<PhoneChallengeStatusDto> {
    return this.guestPhone.poll(secret, clientIp(req.headers, req.socket.remoteAddress))
  }
}
