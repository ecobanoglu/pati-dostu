import type { IncomingMessage, ServerResponse } from "node:http"

import { createApp } from "./bootstrap.js"

type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => void

/** Uygulama fonksiyon örneği başına bir kez kurulur; sonraki istekler (sıcak başlangıç) aynı örneği kullanır. */
let handler: Promise<ExpressHandler> | undefined

/**
 * Vercel Function girişi (`api/index.js` dışa aktarır; tüm adresler `vercel.json › rewrites` ile buraya gelir).
 * Kurulum hatası bir sonraki istekte yeniden denensin diye önbellekteki söz temizlenir.
 */
export default async function vercelHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  handler ??= createApp()
    .then(async (app) => {
      await app.init()
      return app.getHttpAdapter().getInstance() as ExpressHandler
    })
    .catch((error: unknown) => {
      handler = undefined
      throw error
    })
  const express = await handler
  express(req, res)
}
