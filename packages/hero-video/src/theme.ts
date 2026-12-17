/**
 * Video ölçüleri: hero görsel alanının oranı (8:7), ekranda yaklaşık 560 px — iki kat yoğunlukta net görünür.
 * `seconds` bir turun süresi.
 */
export const VIDEO = { width: 1120, height: 980, fps: 30, seconds: 17 } as const

/** Turlar sırayla oynar; her turun kahramanı. */
export const ROUNDS = ["dog", "cat"] as const

/** Marka renkleri — `apps/web/app/globals.css` ile aynı tutulur (video CSS değişkenlerini okuyamaz). */
export const COLORS = {
  purple: "#6839cc",
  orange: "#ff781f",
  ink: "#25283d",
  smoke: "#f6e8ff",
  ground: "#eadbfa",
  white: "#ffffff",
  success: "#4e820e",
  light: "#ffc107",
  line: "#d7dce0",
  heart: "#e25e52",
} as const

/** Modellerin doğal renkleri (tüy, ten, yaprak…); marka renkleriyle uyumlu, siteden bağımsız. */
export const NATURE = {
  dogFur: "#d9935a",
  dogDark: "#8f5a36",
  catFur: "#8d86a6",
  catDark: "#615a7d",
  cream: "#fff3e4",
  pink: "#f3a2ad",
  nose: "#33262b",
  skin: "#f2c4a0",
  hair: "#4b3230",
  hairLong: "#7b4427",
  wall: "#fffaf3",
  trim: "#e6d8f5",
  leaf: "#7fae5a",
  leafDark: "#669647",
} as const
