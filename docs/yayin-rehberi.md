# Yayın rehberi

Pati Dostu'yu ilk kez yayına almak için adım adım kurulum. Sıra önemlidir: alan adı → servisler → Vercel → veritabanı → kontrol.
Kod tarafı hazırdır (6. aşama 5); burada yalnız hesap açma, panel ayarları ve birkaç komut var.

## Genel görünüm

| Adres | Ne | Nerede |
| --- | --- | --- |
| `https://patidostu.org` | Web (Next.js) | Vercel projesi, kök klasör `apps/web` |
| `https://api.patidostu.org` | API (NestJS, tek Vercel Function) | Vercel projesi, kök klasör `apps/api` |
| `https://cdn.patidostu.org` | Fotoğraflar (herkese açık okuma) | Cloudflare R2 bucket'ının özel alan adı |
| — | Veritabanı (Postgres 17) | Supabase — **yalnızca veritabanı** |
| — | İstek sınırlama | Upstash Redis |
| — | E-posta | Resend |

**Bölge:** her şey Frankfurt'ta (Vercel `fra1`, Supabase ve Upstash `eu-central-1`, R2 "Eastern Europe"). Türkiye'ye en yakın
bölge budur ve servisler arası gecikme düşük kalır. Web ve API aynı ana alan adının altında olduğu için oturum çerezi
paylaşılır (`COOKIE_DOMAIN=.patidostu.org`).

**Ücret:** hepsinin ücretsiz katmanı başlangıç için yeterlidir. Vercel'in ücretsiz (Hobby) planı "kişisel, ticari olmayan"
kullanım içindir; gelir modeli olmayan bir sosyal sorumluluk projesi buna uyar, yine de koşulları kendin okuyup karar ver
(gerekirse Pro). R2'de çıkış trafiği ücretsizdir.

## 1. Alan adı → Cloudflare DNS

R2'ye özel alan adı bağlamak için alan adının DNS'i Cloudflare'de olmalı.

1. Cloudflare'de hesap aç → **Domains** → **Onboard a domain** → `patidostu.org` → ücretsiz plan. Alan adı firmasında DNSSEC
   açıksa ad sunucularını değiştirmeden **önce** kapat.
2. Cloudflare'in verdiği iki ad sunucusunu (nameserver) alan adını aldığın firmanın panelinde gir. Geçiş birkaç saat
   sürebilir; Cloudflare "Active" diyene kadar bekle.
3. Vercel kayıtları (aşağıda 7. ve 8. adımda) Cloudflare'de **DNS only** (gri bulut) olmalı — turuncu bulut (proxy)
   Vercel'in sertifikasıyla çakışır.

## 2. Supabase (veritabanı)

1. Yeni proje: ad `pati-dostu`, bölge **Central EU (Frankfurt)**, güçlü bir veritabanı şifresi (şifre yöneticisine kaydet).
2. **Önemli — Data API'yi kapat:** Project Settings → **Data API** → kapat (ya da "Exposed schemas" listesinden `public`'i
   çıkar). Supabase varsayılan olarak `public` şemasını herkese açık bir REST uç noktasıyla sunar; tablolarımızda RLS yok
   (yetki API'de), bu yüzden açık kalırsa tablolar dışarıdan okunabilir. Supabase Auth / Storage / Realtime da kullanılmaz.
3. Connect → bağlantı adresleri:
   - **Transaction pooler** (port 6543) → `DATABASE_URL` (API bunu kullanır; istemci `prepare: false` ile buna uygundur).
   - **Direct connection** (port 5432) → `DIRECT_URL` (yalnız migration). Bilgisayarın IPv6 desteklemiyorsa doğrudan
     bağlantı yerine **Session pooler** adresini kullan.
   - Şifrede `@ : / ? # %` varsa URL kodla (`@` → `%40`).

## 3. Cloudflare R2 (fotoğraflar)

1. R2 → **Create bucket** → ad `pati-dostu`, konum ipucu **Eastern Europe (EEUR)**.
2. Bucket → Settings → **Custom Domains** → `cdn.patidostu.org` bağla (Cloudflare DNS kaydını kendisi ekler). Bu adres
   `S3_PUBLIC_URL` olur. `r2.dev` herkese açık adresini açma.
3. **`tmp/` klasörünü dışarıya kapat** (R2'de önek bazlı izin yok, özel alan adı tüm bucket'ı açar): Cloudflare → patidostu.org
   → Security → **WAF** → Custom rules → yeni kural: `Hostname equals cdn.patidostu.org` **and** `URI Path starts with /tmp/`
   → **Block**. (Geçici yüklemeler zaten tahmin edilemez adlıdır; bu ek önlem.)
4. Bucket → Settings → **Object lifecycle rules** → önek `tmp/` → **1 gün sonra sil** (ilana / konuya bağlanmayan
   yüklemeler birikmesin).
5. Bucket → Settings → **CORS policy** (tarayıcı imzalı adresle doğrudan yükler):

   ```json
   [
     {
       "AllowedOrigins": ["https://patidostu.org", "https://www.patidostu.org"],
       "AllowedMethods": ["PUT", "GET", "HEAD"],
       "AllowedHeaders": ["*"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   `AllowedHeaders: *` gerekli: admin yazı görselleri `Cache-Control` başlığıyla imzalanır.
6. R2 → **Manage R2 API Tokens** → Create API token → izin **Object Read & Write**, yalnız `pati-dostu` bucket'ı. Çıkan
   değerler: `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`; uç nokta `https://<hesap-id>.r2.cloudflarestorage.com` →
   `S3_ENDPOINT`. Bölge `S3_REGION=auto`.

## 4. Upstash (istek sınırlama)

1. Upstash → Redis → **Create database** → bölge **eu-central-1 (Frankfurt)**, ücretsiz plan.
2. Database → **REST API** bölümü: `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN`.

## 5. Resend (e-posta)

1. Resend → **Domains** → `patidostu.org` ekle, bölge **eu-west-1** ya da yakın olanı.
2. Verdiği DNS kayıtlarını (SPF, DKIM, isteğe bağlı DMARC) Cloudflare DNS'e ekle → "Verified" olana kadar bekle.
3. **API Keys** → yalnız gönderme izniyle bir anahtar → `RESEND_API_KEY`.
4. `iletisim@patidostu.org` adresine gelen postalar için ayrıca bir posta kutusu / yönlendirme kur (Cloudflare
   **Email Routing** ücretsiz: `iletisim@` → kişisel adresin). İletişim formu mesajları buraya gelir, "Yanıtla" gönderene gider.

## 6. Gizli anahtarlar

`BETTER_AUTH_SECRET` için yeni bir değer üret (yereldekini kullanma):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 7. Vercel — API projesi

1. Vercel → **Add New → Project** → GitHub'daki `pati-dostu` reposu → **Root Directory: `apps/api`**. Framework "Other"
   kalır; derleme ve yönlendirme ayarları `apps/api/vercel.json`'da (turbo ile derler, tüm adresleri tek fonksiyona yollar,
   bölge `fra1`).
2. **Environment Variables** (Production; Preview kullanmayacaksan yalnız Production):

   | Değişken | Değer |
   | --- | --- |
   | `NODEJS_HELPERS` | `0` (Vercel'in gövde ayrıştırıcısı kapalı — gövdeyi Better Auth ve Nest kendisi okur) |
   | `DATABASE_URL` | Supabase transaction pooler adresi (6543) |
   | `WEB_URL` | `https://patidostu.org` |
   | `BETTER_AUTH_URL` | `https://api.patidostu.org` |
   | `BETTER_AUTH_SECRET` | 6. adımda ürettiğin değer |
   | `COOKIE_DOMAIN` | `.patidostu.org` |
   | `RESEND_API_KEY` | Resend anahtarı |
   | `EMAIL_FROM` | `Pati Dostu <iletisim@patidostu.org>` |
   | `CONTENT_AGENT_TOKEN` | İçerik ajanının anahtarı (isteğe bağlı; `docs/icerik-ajani.md`) |
   | `CONTACT_INBOX_EMAIL` | `iletisim@patidostu.org` (iletişim formu mesajlarının gideceği adres) |
   | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash REST değerleri |
   | `S3_ENDPOINT` | `https://<hesap-id>.r2.cloudflarestorage.com` |
   | `S3_REGION` | `auto` |
   | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | R2 API token değerleri |
   | `S3_BUCKET` | `pati-dostu` |
   | `S3_PUBLIC_URL` | `https://cdn.patidostu.org` |
   | `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile gizli anahtarı (aşağıda; boşsa numarayı yalnız üyeler görür) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | isteğe bağlı (10. adım) |

   `NODE_ENV`'i girme; Vercel `production` verir. API yayında bu listeden biri eksikse ya da `localhost` içeriyorsa
   açılmaz ve hatada eksikleri sayar (`apps/api/src/config/env.ts`) — Vercel → Logs'tan görülür.
   **Turnstile:** Cloudflare paneli → **Turnstile** → Add widget → alan adı `patidostu.org`, mod **Managed**. "Site Key"
   web projesine, "Secret Key" API projesine girilir.
3. **Deploy**. Sonra Settings → **Domains** → `api.patidostu.org` ekle; Vercel'in verdiği CNAME kaydını Cloudflare'e
   **DNS only** olarak gir.
4. Kontrol: `https://api.patidostu.org/api/v1/health` → `{"status":"ok",…}`. (Swagger yayında kapalıdır.)

## 8. Vercel — Web projesi

1. Aynı repodan ikinci proje → **Root Directory: `apps/web`** (Next.js otomatik tanınır; ayarlar `apps/web/vercel.json`).
2. **Environment Variables:**

   | Değişken | Değer | Ortam |
   | --- | --- | --- |
   | `API_URL` | `https://api.patidostu.org` | hepsi |
   | `NEXT_PUBLIC_API_URL` | `https://api.patidostu.org` | hepsi |
   | `NEXT_PUBLIC_SITE_URL` | `https://patidostu.org` | hepsi |
   | `NEXT_PUBLIC_LOCALES` | `tr` | hepsi |
   | `NEXT_PUBLIC_SITE_ENV` | `production` | **yalnız Production** (önizlemeler arama motorlarına kapalı kalsın) |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site anahtarı | Production |
   | `NEXT_PUBLIC_GOOGLE_AUTH` | `false` (Google girişi kurulunca `true`) | hepsi |
   | `NEXT_PUBLIC_MAINTENANCE_WINDOW` | boş; planlı bakımda ör. `3 Aralık 03:00–04:00` | isteğe bağlı |

   `NEXT_PUBLIC_*` değerleri derleme sırasında koda gömülür: değiştirince **yeniden deploy** et.
3. **Deploy** → Domains → `patidostu.org` ve `www.patidostu.org` ekle (www → kök adrese yönlendirme); kayıtları
   Cloudflare'e **DNS only** gir.
4. Web derlemesi API'ye bağımlı değildir: API'ye ulaşamazsa sözlük / ilan okumaları boş derlenir ve yayında ilk istekten
   ~1 dakika sonra kendiliğinden dolar. Yine de ilk kurulumda önce API'yi yayına al.

## 9. Veritabanı: migration, sözlük, ilk admin

Komutlar bilgisayarından, yayın veritabanına bağlanarak çalışır. **Bu terminalde demo komutlarını (`db:demo`) çalıştırma**;
yayın veritabanına demo yazılmaz (betik zaten yalnız yerelde çalışır).

```powershell
# Yalnız bu terminal oturumu için (kapatınca silinir). Değişkenler .env'dekilerin önüne geçer.
$env:DIRECT_URL = "postgresql://postgres.xxxx:SIFRE@...:5432/postgres"   # Supabase direct / session pooler
$env:DATABASE_URL = $env:DIRECT_URL

pnpm db:migrate    # tablolar
pnpm db:seed       # il/ilçe, tür/ırk, kategoriler, içerik filtresi, red gerekçeleri (tekrar çalıştırılabilir)
```

İlk admin: sitede normal yolla **kayıt ol**, gelen e-postadaki bağlantıyla doğrula, sonra aynı terminalde:

```powershell
pnpm db:make-admin senin@adresin.com
```

Çıkış yapıp yeniden giriş yapınca profil menüsünde "Admin paneli" görünür. Diğer admin'leri panelden (Kullanıcılar) atarsın.
İşin bitince terminali kapat (değişkenler silinsin).

Sonraki sürümlerde yeni migration varsa: önce `pnpm db:migrate` (yukarıdaki gibi), sonra deploy.

## 10. Google ile giriş (isteğe bağlı)

1. Google Cloud Console → APIs & Services → OAuth consent screen (uygulama adı "Pati Dostu", destek e-postası
   `iletisim@patidostu.org`, alan adı `patidostu.org`) → Credentials → **OAuth client ID** (Web application).
2. Authorized redirect URI: `https://api.patidostu.org/api/auth/callback/google`.
3. API projesine `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, web projesinde `NEXT_PUBLIC_GOOGLE_AUTH=true` → ikisini de
   yeniden deploy et.

## 11. Yayından önce kontrol listesi

- [ ] **Yasal metinler** (`apps/web/features/static-pages/legal-content.ts`): `[Veri sorumlusunun adı / unvanı]`, açık
      adres, süreler, yetkili mahkeme ve "teyit edilecek" notları dolduruldu, metinler hukuki incelemeden geçti (hizmet
      sağlayıcı listesinde Supabase ve Upstash için bölge "AB — Frankfurt" yazılı; başka bölge seçersen düzelt). Sonra
      taslak notu kaldırılır ve sürüm / tarih girilir.
- [x] **Hakkımızda** hikâye paragrafı ve görseli, **anasayfa hero görseli** gerçek içerikle değiştirildi.
- [ ] Supabase **Data API kapalı** (2. adım).
- [ ] R2: CORS, `tmp/` engelleme kuralı ve 1 günlük silme kuralı (3. adım).
- [ ] `NEXT_PUBLIC_SITE_ENV=production` yalnız web projesinin Production ortamında.
- [ ] Resend alan adı doğrulandı; `iletisim@` adresine gelen posta bir kutuya ulaşıyor.
- [ ] GitHub Actions'taki CI yeşil (typecheck, lint, build, uçtan uca testler).

## 12. Yayından sonra kontrol (duman testi)

1. `https://patidostu.org` açılıyor; `https://www.patidostu.org` köke yönleniyor; tarayıcıda kilit (HTTPS) var.
2. Yeni hesapla **kayıt ol** → doğrulama e-postası geliyor (spam klasörüne de bak) → bağlantı çalışıyor → giriş.
3. **İlan ver** (fotoğrafla) → admin panelinde İlan onayı → onayla → ilan listede ve detayda; fotoğraf `cdn.patidostu.org`
   adresinden `…w480.webp` / `…w1080.webp` olarak geliyor; paylaşım görseli (Paylaş → önizleme) çalışıyor.
4. İkinci hesapla **mesaj** gönder → okundu; bildirim zili.
5. **İletişim formu** → mesaj admin panelinde (İletişim) ve `iletisim@` kutusunda.
6. `https://patidostu.org/robots.txt` siteyi açıyor ve sitemap'i gösteriyor; `https://patidostu.org/sitemap.xml` doluyor.
7. Google **Search Console** → alan adı mülkü (Cloudflare DNS TXT kaydıyla doğrula) → sitemap'i gönder.
8. Vercel → her iki projede **Logs**'ta hata yok.

## Sürekli işleyiş

- `main`'e her push'ta CI çalışır; Vercel iki projeyi otomatik deploy eder. Veritabanı değişikliği (yeni migration)
  içeren sürümde deploy'dan **önce** 9. adımdaki `pnpm db:migrate`'i çalıştır.
- Kopyası olmayan eski fotoğraflar için (yalnız görsel küçültmeden önce yüklenenler; yeni kurulumda gerekmez) yayın deposunu
  gösteren değişkenlerle `pnpm db:images`.
- Planlı bakım: web projesinde `NEXT_PUBLIC_MAINTENANCE_WINDOW`'u doldurup yeniden deploy → her sayfanın üstünde bant.

## Bilinen sınırlar

- **`patches/nestjs-zod@5.6.0.patch`:** Vercel'de `require()` ile ESM paketi yüklenemiyor; `nestjs-zod` ise `@nestjs/swagger`'ı
  böyle yüklüyordu (API açılışta "requires @nestjs/swagger to be installed" hatasıyla çöküyordu). Yama bunu `import`'a
  çevirir. `nestjs-zod` yükseltilirken yama yeni sürüme taşınmalı ya da düzeldiyse silinmeli; uçtan uca testler API'yi aynı
  kısıtla başlattığı için sorunu yakalar.
- **CSP başlığı yok:** Next'in satır içi betikleri istek başına nonce ister; bu, sayfaların önceden üretilmesini kapatır.
  Diğer güvenlik başlıkları (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) `next.config.ts`'te.
- **İstek sınırları Upstash'e bağlıdır:** Upstash'e ulaşılamazsa ya da ücretsiz kotası dolarsa istekler engellenmeden geçer
  (giriş denemeleri dahil); API günlüğüne "İstek sınırı denetlenemedi" yazılır.
- Gerçek zamanlı mesajlaşma yok (polling); Vercel Function kalıcı bağlantı tutamaz.
