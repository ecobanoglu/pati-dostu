# Uçtan uca testler (Playwright)

```powershell
docker compose up -d        # Mailpit (e-posta doğrulama) ve RustFS (fotoğraf yükleme) gerekli
pnpm test:e2e               # kökten: API derlenir (turbo önbellekli), web .next-e2e'ye derlenir, testler çalışır
```

Web kodu değişmediyse önceki derlemeyi kullanmak için (birkaç dakika kazandırır):

```powershell
$env:E2E_REUSE_BUILD = "1"; pnpm test:e2e      # PowerShell
E2E_REUSE_BUILD=1 pnpm test:e2e                 # bash / WSL
```

## Nasıl çalışır

- **Veritabanı:** yerel Postgres'te `patidostu_e2e` (`DATABASE_URL`'deki ad + `_e2e`). Her koşuda `pnpm db:e2e:reset`
  yoksa oluşturur, migration'ları uygular, sözlük dışındaki tabloları boşaltır ve seed'i çalıştırır. Geliştirme
  veritabanına ve demo içeriğe dokunulmaz. Tamamen silip yeniden kurmak için `E2E_FRESH_DB=1` (bundan sonra web'i de
  yeniden derleyin — `E2E_REUSE_BUILD` olmadan).
- **Sunucular:** API 4010'da, web 3010'da (Playwright başlatır ve kapatır; `pnpm dev` 3000 / 4000'de çalışmaya devam
  edebilir). Test API'sinde Redis kapalıdır (istek sınırı ve tekrar kontrolü yok), e-posta her zaman Mailpit'e gider.
- **Tarayıcı:** bilgisayardaki Chrome. Chrome yoksa `E2E_CHANNEL=` (boş) ile Playwright'ın Chromium'u — önce
  `pnpm --filter @pati-dostu/web exec playwright install chromium`.
- **Veri:** her test kendi kullanıcılarını ve ilanlarını oluşturur (`support/index.ts` › `createUser`, `createListing`).
  Arayüzden yapılamayan hazırlıklar (admin rolü, e-posta doğrulama) doğrudan test veritabanına yazılır.
- **Rapor:** `apps/web/playwright-report/` (başarısız testte ekran görüntüsü ve iz); `pnpm --filter @pati-dostu/web
  exec playwright show-report`.

## Testler

| Dosya | Kapsam |
| --- | --- |
| `listing-lifecycle.spec.ts` | Kayıt → e-posta doğrulama → ilan ver (fotoğraf, içerik filtresi) → admin onayı → listede ve detayda → favori → sahiplendirildi → favorileyene bildirim |
| `interaction.spec.ts` | Mesajlaşma (iki üye, okundu), ilan yorumu (filtre, sahibine bildirim), şikayet → admin sonuçlandırır → bildirimler |
| `community-content.spec.ts` | Soru sor → cevap (filtre) → en iyi cevap (QAPage), admin blog yazısı → sitede |
| `general-admin.spec.ts` | Genel sayfalar (masaüstü + mobil taşma), gerçek 404, robots / sitemap, iletişim → admin kutusu, kurum başvurusu → onay, Dashboard / Raporlar + CSV, yetkisiz erişim |
| `content-agent.spec.ts` | İçerik ajanı: anahtar, taslak kuralları, tekrar engeli → admin yayınlar ve yazar olur. `E2E_COMMONS=1` ile gerçek Wikimedia Commons fotoğrafı da denenir (ağ ister) |
| `a11y.spec.ts` | Erişilebilirlik taraması (axe-core, WCAG 2.1 AA): 35 sayfa (herkese açık, üye, admin) masaüstü + mobil; ciddi / kritik ihlal olmamalı |

Yeni bir sayfa eklerken `a11y.spec.ts` listesine de ekleyin. Yeni bir akış eklerken: form sayfalarını `waitUntil: "networkidle"` ile açın (JavaScript yüklenmeden tıklanan düğmeler çalışmaz); kısa süreli bildirimler yerine kalıcı sonucu (rozet, API durumu) doğrulayın; herkese açık ilan
önbelleği ~60 sn eski kalabilir (`expect(...).toPass`).
