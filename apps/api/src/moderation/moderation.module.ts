import { Global, Module } from "@nestjs/common"

import { AdminModerationController } from "./admin-moderation.controller.js"
import { AdminModerationService } from "./admin-moderation.service.js"
import { ModerationService } from "./moderation.service.js"

/** İçerik filtresi (ilan, yorum, topluluk ve mesaj modülleri enjekte eder) ve Admin › İçerik filtreleri. */
@Global()
@Module({
  controllers: [AdminModerationController],
  providers: [ModerationService, AdminModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
