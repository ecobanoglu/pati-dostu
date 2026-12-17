# Anasayfa hero videosu

Anasayfadaki görsel alanında oynayacak kısa hikâye (köpeğin / kedinin yuva yolculuğu). three.js ile çizilir, Remotion ile
kare kare videoya dönüştürülür. Bu paketin kodu ve bağımlılıkları siteye **girmez**; siteye yalnız çıkan video eklenir.
Vercel'de ve CI'da video üretilmez (betiklerin adı bilerek `build` değil).

## Komutlar (bu klasörde)

| Komut | Ne yapar |
|---|---|
| `pnpm studio` | Tarayıcıda canlı önizleme; kareler arasında gezilir |
| `pnpm still HeroStory out/kare.png --frame=220` | Videodan tek kare (PNG) |
| `pnpm still Models out/model.png --frame=1` | Modelleri inceleme çizelgesi: 0 hepsi, 1 köpek, 2 kedi, 3 insan, 4 telefon ve kart, 5 ev, 6 kalp / mesaj / iz |
| `pnpm render:mp4` | `out/hero.mp4` (H.264) |
| `pnpm render:webm` | `out/hero.webm` (VP9; denemelerde MP4'ten büyük çıktı, sitede kullanılmıyor) |
| `pnpm web:about` | Hakkımızda sayfasının görseli (köpek turu, evin önü) → `about-home-v1.webp` |
| `pnpm web:step1` … `web:step4` | Hakkımızda › "Nasıl çalışır?" sahneleri (kedi turu) → `about-step-{1..4}-v1.webp` |
| `pnpm web:video`, `pnpm web:start`, `pnpm web:end` | Sitedeki video, kapak (0,4. sn — açılış geçişi bitince) ve evin önündeki kare → `apps/web/public/hero/` |

`out/` git dışıdır. Remotion ilk üretimde kendi Chrome'unu indirir; indirmeden bilgisayardakini kullanmak için (PowerShell):

```powershell
$env:HERO_VIDEO_CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

## Hikâye

"Bir dostun yuva yolculuğu": fotoğraf → ilan → onay → tanışma → yuva. Bir tur 17 saniye; ilk turda köpek, ikincisinde
kedi (`src/theme.ts › ROUNDS`). Sahnelerin anları `src/timeline.ts › CUES`'ta, hareketler `src/hero-story.tsx`'te,
modeller `src/models/`'te. Video sitede sürekli döner; turlar zemin renginden açılıp zemin rengine kapanır.

## Siteye alma

Dosyalar tarayıcıda bir yıl önbellekte kalır. Video değişince `package.json`'daki `web:*` betiklerinde ve
`apps/web/features/home/hero-video.tsx › ASSET`'te sürümü artır (`v3` → `v4`), üç betiği çalıştır, eski dosyaları sil.
`CUES` ya da `VIDEO.seconds` değişirse aynı dosyadaki `CAPTIONS` ve `ROUND_SECONDS` da güncellenir.

## Kurallar

- Hareket yalnız kare numarasından hesaplanır (`useCurrentFrame`); `useFrame`, saat ya da `Math.random` kullanılmaz —
  yoksa kareler her üretimde farklı çıkar.
- Videoda yazı olmaz; metinler sitede videonun üstünde HTML olarak durur (çoklu dil).
- Renkler `src/theme.ts`'te; `apps/web/app/globals.css` değişirse orası da güncellenir.
- Bütün Remotion paketleri aynı sürümde tutulur (`remotion`, `@remotion/cli`, `@remotion/three`).
- Lisans: Remotion bireyler, en çok 3 çalışanlı şirketler ve kâr amacı gütmeyen kuruluşlar için ücretsizdir.
