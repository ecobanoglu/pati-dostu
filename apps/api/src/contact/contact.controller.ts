import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req } from "@nestjs/common"
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger"
import type { Request } from "express"
import { ZodResponse } from "nestjs-zod"

import type { AuthSession } from "../auth/auth.js"
import { CurrentSession, Public, Roles } from "../auth/decorators.js"
import { clientIp } from "../common/client-ip.js"
import {
  AdminContactDetailDto,
  AdminContactPageDto,
  AdminContactQueryDto,
  ContactFormDto,
  ContactIdParamDto,
  UpdateContactDto,
} from "./contact.dto.js"
import { ContactService } from "./contact.service.js"

/** İletişim formu (herkese açık; üye ise mesaj hesabına bağlanır). */
@ApiTags("contact")
@Controller("contact")
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  /** Formu gönder: istek sınırı + içerik filtresi; kaydedilir ve gelen kutusuna e-postayla iletilir. */
  @Post()
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "İletişim formu" })
  submit(
    @CurrentSession() session: AuthSession | null,
    @Body() body: ContactFormDto,
    @Req() req: Request
  ): Promise<void> {
    return this.contact.submit(body, session?.user ?? null, clientIp(req.headers, req.socket.remoteAddress))
  }
}

/** Admin › İletişim kutusu. */
@ApiTags("admin")
@ApiCookieAuth()
@Roles("admin")
@Controller("admin/contact")
export class AdminContactController {
  constructor(private readonly contact: ContactService) {}

  /** Mesajlar: durum sekmesi (Yeni / Okundu / Yanıtlandı), sayfa, sayılar. */
  @Get()
  @ApiOperation({ summary: "İletişim mesajları" })
  @ZodResponse({ status: 200, type: AdminContactPageDto })
  list(@Query() query: AdminContactQueryDto): Promise<AdminContactPageDto> {
    return this.contact.list(query)
  }

  /** Mesaj ayrıntısı (yeni mesaj açılınca okundu olur). */
  @Get(":id")
  @ApiOperation({ summary: "İletişim mesajı" })
  @ZodResponse({ status: 200, type: AdminContactDetailDto })
  detail(@CurrentSession() session: AuthSession, @Param() { id }: ContactIdParamDto): Promise<AdminContactDetailDto> {
    return this.contact.detail(session.user, id)
  }

  /** Durumu değiştir. */
  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "İletişim mesajı durumu" })
  setStatus(
    @CurrentSession() session: AuthSession,
    @Param() { id }: ContactIdParamDto,
    @Body() body: UpdateContactDto
  ): Promise<void> {
    return this.contact.setStatus(session.user, id, body.status)
  }

  /** Sil (yumuşak). */
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "İletişim mesajını sil" })
  remove(@CurrentSession() session: AuthSession, @Param() { id }: ContactIdParamDto): Promise<void> {
    return this.contact.remove(session.user, id)
  }
}
