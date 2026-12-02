import { env } from "./config/env.js"

import { createApp } from "./bootstrap.js"

/** Yerel / sürekli çalışan sunucu girişi (`pnpm dev`, `pnpm start`, uçtan uca testler): uygulamayı PORT'ta dinletir. */
async function bootstrap() {
  const app = await createApp()
  app.enableShutdownHooks()
  await app.listen(env.PORT)
}

await bootstrap()
