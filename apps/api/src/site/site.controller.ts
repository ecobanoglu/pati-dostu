import { Controller, Get } from "@nestjs/common"
import { ApiOperation, ApiTags } from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import { Public } from "../auth/decorators.js"
import { SiteMapDto, SiteStatsDto } from "./site.dto.js"
import { SiteService } from "./site.service.js"

/** Herkese açık site uçları. */
@ApiTags("site")
@Public()
@Controller("site")
export class SiteController {
  constructor(private readonly site: SiteService) {}

  /** Hakkımızda sayıları: yuvaya kavuşan dost, aktif ilan, doğrulanmış kurum (web önbelleğe alır). */
  @Get("stats")
  @ApiOperation({ summary: "Site sayıları" })
  @ZodResponse({ status: 200, type: SiteStatsDto })
  stats(): Promise<SiteStatsDto> {
    return this.site.stats()
  }

  /** Sitemap verisi: herkese açık sayfaların adres parçaları ve son güncellemeleri (web saatlik önbelleğe alır). */
  @Get("sitemap")
  @ApiOperation({ summary: "Sitemap verisi" })
  @ZodResponse({ status: 200, type: SiteMapDto })
  sitemap(): Promise<SiteMapDto> {
    return this.site.sitemap()
  }
}
