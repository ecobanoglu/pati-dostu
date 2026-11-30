import { Module } from "@nestjs/common"

import { AdminController } from "./admin.controller.js"
import { AdminService } from "./admin.service.js"
import { AdminStatsService } from "./admin-stats.service.js"

/** Admin paneli genel uçları (5. aşama: rozetler, Dashboard, Raporlar); modüle özgü admin uçları kendi modüllerinde. */
@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminStatsService],
})
export class AdminModule {}
