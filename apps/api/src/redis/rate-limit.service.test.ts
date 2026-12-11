import type { Redis } from "@upstash/redis"
import { describe, expect, it, vi } from "vitest"

import { RateLimitService } from "./rate-limit.service.js"

/** Bellekte sayan sahte Redis (yalnız sınırlayıcının kullandığı iki komut). */
function fakeRedis() {
  const counts = new Map<string, number>()
  return {
    counts,
    incr: vi.fn(async (key: string) => {
      counts.set(key, (counts.get(key) ?? 0) + 1)
      return counts.get(key)!
    }),
    expire: vi.fn(async () => 1),
  }
}

/** Sahte istemciyle servis kurar. */
const service = (redis: unknown) => new RateLimitService(redis as Redis | null)

describe("consume", () => {
  it("kota dolunca 429 ve kalan süre", async () => {
    const limiter = service(fakeRedis())
    for (let i = 0; i < 5; i++) await limiter.consume("application", "u1")
    await expect(limiter.consume("application", "u1")).rejects.toMatchObject({ status: 429 })
    await expect(limiter.consume("application", "u2")).resolves.toBeUndefined()
  })
})

describe("authStorage", () => {
  const rule = { window: 300, max: 2 }

  it("kota dolunca reddeder, başka anahtarı etkilemez", async () => {
    const storage = service(fakeRedis()).authStorage()!
    for (let i = 0; i < 2; i++) {
      expect(await storage.consume("1.2.3.4|/sign-in/email", rule)).toEqual({ allowed: true, retryAfter: null })
    }
    const blocked = await storage.consume("1.2.3.4|/sign-in/email", rule)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfter).toBeGreaterThan(0)
    expect(blocked.retryAfter).toBeLessThanOrEqual(300)
    expect((await storage.consume("5.6.7.8|/sign-in/email", rule)).allowed).toBe(true)
  })

  it("IP adresini Redis'e yazmaz", async () => {
    const redis = fakeRedis()
    await service(redis).authStorage()!.consume("1.2.3.4|/sign-in/email", rule)
    expect([...redis.counts.keys()].join()).not.toContain("1.2.3.4")
  })

  it("Redis hata verirse istek geçer; Redis yoksa depo verilmez", async () => {
    const broken = { incr: vi.fn().mockRejectedValue(new Error("kapalı")), expire: vi.fn() }
    expect(await service(broken).authStorage()!.consume("k", rule)).toEqual({ allowed: true, retryAfter: null })
    expect(service(null).authStorage()).toBeUndefined()
  })
})
