import { Module } from "@nestjs/common"

import { SiteController } from "./site.controller.js"
import { SiteService } from "./site.service.js"

/** Herkese açık site bilgileri (6. aşama: Hakkımızda sayıları; iletişim formu ayrı modülde). */
@Module({
  controllers: [SiteController],
  providers: [SiteService],
})
export class SiteModule {}
