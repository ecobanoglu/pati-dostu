import { Controller, Get, Header, Query } from "@nestjs/common"
import { ApiCookieAuth, ApiOperation, ApiProduces, ApiTags } from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import { Roles } from "../auth/decorators.js"
import { AdminCountsDto } from "./admin.dto.js"
import { AdminService } from "./admin.service.js"
import { AdminDashboardDto, AdminReportDto, StatsRangeDto, StatsReportQueryDto } from "./admin-stats.dto.js"
import { AdminStatsService } from "./admin-stats.service.js"

/** Admin paneli genel uçları (yalnız admin): rozet sayıları, Dashboard ve Raporlar. */
@ApiTags("admin")
@ApiCookieAuth()
@Roles("admin")
@Controller("admin")
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly stats: AdminStatsService
  ) {}

  /** Kenar çubuğu rozetleri: onay bekleyen ilan, kurum başvurusu, açık şikâyet sayıları. */
  @Get("counts")
  @ApiOperation({ summary: "Bekleyen iş sayıları" })
  @ZodResponse({ status: 200, type: AdminCountsDto })
  counts(): Promise<AdminCountsDto> {
    return this.admin.counts()
  }

  /** Dashboard metrikleri (aralık İstanbul takvim günleri, iki uç dahil). */
  @Get("stats")
  @ApiOperation({ summary: "Dashboard metrikleri" })
  @ZodResponse({ status: 200, type: AdminDashboardDto })
  dashboard(@Query() query: StatsRangeDto): Promise<AdminDashboardDto> {
    return this.stats.dashboard(query)
  }

  /** Raporlar: ilan kırılımları, admin kararları, üyeler, etkileşim, içerik, moderasyon. */
  @Get("stats/report")
  @ApiOperation({ summary: "Raporlar" })
  @ZodResponse({ status: 200, type: AdminReportDto })
  report(@Query() query: StatsReportQueryDto): Promise<AdminReportDto> {
    return this.stats.report(query)
  }

  /** Aralıkta yayına giren ilanlar (CSV; noktalı virgül ayraçlı, UTF-8 BOM). */
  @Get("stats/listings.csv")
  @Header("Content-Type", "text/csv; charset=utf-8")
  @Header("Content-Disposition", 'attachment; filename="ilanlar.csv"')
  @Header("Cache-Control", "no-store")
  @ApiProduces("text/csv")
  @ApiOperation({ summary: "Aralıkta yayına giren ilanlar (CSV)" })
  listingsCsv(@Query() query: StatsRangeDto): Promise<string> {
    return this.stats.listingsCsv(query)
  }
}
