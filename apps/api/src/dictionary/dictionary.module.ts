import { Module } from "@nestjs/common"

import { AdminDictionaryController } from "./admin-dictionary.controller.js"
import { AdminDictionaryService } from "./admin-dictionary.service.js"
import { DictionaryController } from "./dictionary.controller.js"
import { DictionaryService } from "./dictionary.service.js"

/** Sözlük verileri: il, ilçe, tür, ırk (herkese açık, önbelleklenebilir) ve Admin › Sözlük yönetimi. */
@Module({
  controllers: [DictionaryController, AdminDictionaryController],
  providers: [DictionaryService, AdminDictionaryService],
  exports: [DictionaryService],
})
export class DictionaryModule {}
