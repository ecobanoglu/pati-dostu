import { Easing, interpolate } from "remotion"

/**
 * Bir turun zaman çizelgesi (saniye). Sahneler: fotoğraf → ilan → onay → tanışma → yuva. Sitede videonun üstüne
 * eklenecek HTML metinler de bu anlara göre belirir; burası değişirse orası da güncellenmeli.
 */
export const CUES = {
  phoneIn: 0.4,
  shutter: 2.3,
  cardIn: 3,
  lines: 3.9,
  chips: [4.4, 4.8, 5.2],
  stamp: 6.2,
  cardOut: 8,
  personIn: 8.2,
  personStop: 9.6,
  message: 9.8,
  heart: 10.2,
  reply: 10.5,
  walk: 11.3,
  doorOpen: 12.9,
  arrive: 14,
  home: 14.6,
} as const

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const

/** `start` ile `end` saniyeleri arasında 0'dan 1'e yumuşak geçiş; dışında sabit kalır. */
export function ramp(t: number, start: number, end: number, easing = Easing.inOut(Easing.cubic)): number {
  return interpolate(t, [start, end], [0, 1], { ...CLAMP, easing })
}

/** Yaylanarak belirme: 0'dan hafifçe 1'i aşıp 1'e oturur (kart, çip, balon). */
export function pop(t: number, start: number, duration = 0.5): number {
  return Math.max(
    interpolate(t, [start, start + duration], [0, 1], { ...CLAMP, easing: Easing.out(Easing.back(1.7)) }),
    0
  )
}

/** Belirip bir süre kalan, sonra küçülerek kaybolan öğenin ölçeği. */
export function popInOut(t: number, start: number, end: number): number {
  return pop(t, start) * (1 - ramp(t, end - 0.35, end, Easing.in(Easing.cubic)))
}

/** İki değer arasında orantılı geçiş. */
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

/** Anahtar kareler arasında yumuşak geçiş: `[saniye, değer]` çiftleri. */
export function keys(t: number, frames: [number, number][]): number {
  return interpolate(
    t,
    frames.map(([second]) => second),
    frames.map(([, value]) => value),
    { ...CLAMP, easing: Easing.inOut(Easing.cubic) }
  )
}

/** Verilen anlarda kısa göz kırpma (0 açık, 1 kapalı). */
export function blinkAt(t: number, moments: number[]): number {
  return Math.max(0, ...moments.map((moment) => 1 - Math.abs(t - moment) / 0.1))
}

/**
 * Yürüyüş evresi: yolun tamamına tam sayıda adım sığdırır, böylece bacaklar hem başlarken hem dururken düz olur ve
 * ayaklar yerde kaymaz. Hareket yoksa `undefined` döner.
 */
export function stridePhase(progress: number, distance: number, stepLength: number): number | undefined {
  if (progress <= 0 || progress >= 1) return undefined
  return progress * Math.max(Math.round(Math.abs(distance) / stepLength), 1) * Math.PI
}
