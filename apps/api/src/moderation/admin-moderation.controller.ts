import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from "@nestjs/common"
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import type { AuthSession } from "../auth/auth.js"
import { CurrentSession, Roles } from "../auth/decorators.js"
import {
  BannedTermCreatedDto,
  BannedTermDto,
  BannedTermPageDto,
  BannedTermsQueryDto,
  ImportBannedTermsDto,
  ImportResultDto,
  ModerationIdParamDto,
  ModerationOverviewDto,
  ModerationTestDto,
  ModerationTestResultDto,
  UpdateModerationRuleDto,
} from "./admin-moderation.dto.js"
import { AdminModerationService } from "./admin-moderation.service.js"

/** Admin › Sözlük › İçerik filtreleri: kalıp kuralları, yasaklı kelimeler, "Filtreyi dene", son 7 gün. */
@ApiTags("admin")
@ApiCookieAuth()
@Roles("admin")
@Controller("admin/moderation")
export class AdminModerationController {
  constructor(private readonly moderation: AdminModerationService) {}

  /** Kurallar ve son 7 gün sayıları. */
  @Get()
  @ApiOperation({ summary: "İçerik filtreleri: kurallar ve sayılar" })
  @ZodResponse({ status: 200, type: ModerationOverviewDto })
  overview(): Promise<ModerationOverviewDto> {
    return this.moderation.overview()
  }

  /** Kuralı aç / kapat, alanlarını değiştir. */
  @Patch("rules/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Kalıp kuralını düzenle" })
  async updateRule(
    @CurrentSession() s: AuthSession,
    @Param() { id }: ModerationIdParamDto,
    @Body() body: UpdateModerationRuleDto
  ): Promise<void> {
    await this.moderation.updateRule(s.user, id, body)
  }

  /** Yasaklı kelimeler. */
  @Get("terms")
  @ApiOperation({ summary: "Yasaklı kelimeler" })
  @ZodResponse({ status: 200, type: BannedTermPageDto })
  terms(@Query() query: BannedTermsQueryDto): Promise<BannedTermPageDto> {
    return this.moderation.terms(query)
  }

  /** Kelime ekle. */
  @Post("terms")
  @ApiOperation({ summary: "Yasaklı kelime ekle" })
  @ZodResponse({ status: 201, type: BannedTermCreatedDto })
  createTerm(@CurrentSession() s: AuthSession, @Body() body: BannedTermDto): Promise<BannedTermCreatedDto> {
    return this.moderation.createTerm(s.user, body)
  }

  /** CSV içe aktar (istemcide çözümlenmiş satırlar). */
  @Post("terms/import")
  @ApiOperation({ summary: "Yasaklı kelimeleri içe aktar" })
  @ZodResponse({ status: 201, type: ImportResultDto })
  importTerms(@CurrentSession() s: AuthSession, @Body() { rows }: ImportBannedTermsDto): Promise<ImportResultDto> {
    return this.moderation.importTerms(s.user, rows)
  }

  /** Kelimeyi düzenle. */
  @Put("terms/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Yasaklı kelimeyi düzenle" })
  async updateTerm(
    @CurrentSession() s: AuthSession,
    @Param() { id }: ModerationIdParamDto,
    @Body() body: BannedTermDto
  ): Promise<void> {
    await this.moderation.updateTerm(s.user, id, body)
  }

  /** Kelimeyi sil. */
  @Delete("terms/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Yasaklı kelimeyi sil" })
  async removeTerm(@CurrentSession() s: AuthSession, @Param() { id }: ModerationIdParamDto): Promise<void> {
    await this.moderation.removeTerm(s.user, id)
  }

  /** Filtreyi dene (kaydetmez, saymaz). */
  @Post("test")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Filtreyi dene" })
  @ZodResponse({ status: 200, type: ModerationTestResultDto })
  test(@Body() { text, area }: ModerationTestDto): Promise<ModerationTestResultDto> {
    return this.moderation.test(text, area)
  }
}
