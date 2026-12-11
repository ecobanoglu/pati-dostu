import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from "@nestjs/common"
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import { Public } from "../auth/decorators.js"
import {
  AgentContextDto,
  AgentDraftDto,
  AgentDraftResultDto,
  AgentPhotosDto,
  AgentPhotosQueryDto,
} from "./content-agent.dto.js"
import { ContentAgentGuard } from "./content-agent.guard.js"
import { ContentAgentService } from "./content-agent.service.js"

/** İçerik ajanının uçları: oturum yerine kendi anahtarı (`ContentAgentGuard`); yalnız taslak ekler. */
@ApiTags("content-agent")
@ApiBearerAuth()
@Public()
@UseGuards(ContentAgentGuard)
@Controller("content-agent")
export class ContentAgentController {
  constructor(private readonly agent: ContentAgentService) {}

  /** Konu seçimi için kategoriler, son yazılar ve bekleyen taslak sayısı. */
  @Get("context")
  @ApiOperation({ summary: "Konu seçimi bilgileri" })
  @ZodResponse({ status: 200, type: AgentContextDto })
  context(): Promise<AgentContextDto> {
    return this.agent.context()
  }

  /** Serbest lisanslı kapak fotoğrafı arar (İngilizce sorgu daha iyi sonuç verir). */
  @Get("photos")
  @ApiOperation({ summary: "Kapak fotoğrafı ara (Wikimedia Commons)" })
  @ZodResponse({ status: 200, type: AgentPhotosDto })
  async photos(@Query() { q }: AgentPhotosQueryDto): Promise<AgentPhotosDto> {
    return { items: await this.agent.photos(q) }
  }

  /** Taslak ekler; yayınlamaz. */
  @Post("drafts")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Blog / haber taslağı ekle" })
  @ZodResponse({ status: 201, type: AgentDraftResultDto })
  createDraft(@Body() body: AgentDraftDto): Promise<AgentDraftResultDto> {
    return this.agent.createDraft(body)
  }
}
