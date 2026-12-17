import { Config } from "@remotion/cli/config"

Config.setEntryPoint("./src/index.ts")
// Kareler JPEG yerine PNG: düz renkli zeminde sıkıştırma izi oluşmasın.
Config.setVideoImageFormat("png")
Config.setPixelFormat("yuv420p")
Config.setColorSpace("bt709")
// Ekran kartıyla çizim (Windows, macOS); yazılımla çizimden çok daha hızlı.
Config.setChromiumOpenGlRenderer("angle")
Config.setOverwriteOutput(true)
// Sahnede ses yok; boş ses kanalı eklenmesin.
Config.setMuted(true)

// İsteğe bağlı: Remotion kendi Chrome'unu indirmesin, bilgisayardaki kullanılsın.
const chrome = process.env.HERO_VIDEO_CHROME
if (chrome) {
  Config.setBrowserExecutable(chrome)
  Config.setChromeMode("chrome-for-testing")
}
