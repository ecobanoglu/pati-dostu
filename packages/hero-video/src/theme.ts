/** Video ölçüleri: hero görsel alanının oranı (8:7), ekranda yaklaşık 560 px — iki kat yoğunlukta net görünür. */
export const VIDEO = { width: 1120, height: 980, fps: 30, seconds: 16 } as const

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
} as const
