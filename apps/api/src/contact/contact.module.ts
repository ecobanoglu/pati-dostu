import { Module } from "@nestjs/common"

import { AdminContactController, ContactController } from "./contact.controller.js"
import { ContactService } from "./contact.service.js"

/** İletişim formu ve admin kutusu (6. aşama 1b). */
@Module({
  controllers: [ContactController, AdminContactController],
  providers: [ContactService],
})
export class ContactModule {}
