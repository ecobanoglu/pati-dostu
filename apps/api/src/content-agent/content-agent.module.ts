import { Module } from "@nestjs/common"

import { PostsModule } from "../posts/posts.module.js"
import { CommonsService } from "./commons.service.js"
import { ContentAgentController } from "./content-agent.controller.js"
import { ContentAgentService } from "./content-agent.service.js"

/** İçerik ajanı: zamanlanmış görevin blog / haber taslağı gönderdiği uçlar (/content-agent). */
@Module({
  imports: [PostsModule],
  controllers: [ContentAgentController],
  providers: [ContentAgentService, CommonsService],
})
export class ContentAgentModule {}
