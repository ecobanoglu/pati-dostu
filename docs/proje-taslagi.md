# Hayvan Sahiplendirme Platformu – Proje Taslağı

Nov 23, 2026 · @Ergun

## Proje özeti ve hedefler

Platform; sahiplendirme ilanları, topluluk soru-cevap, blog ve haberleri tek çatı altında toplayan, admin, klinik, barınak ve kullanıcı rolleriyle çalışan bir Next.js uygulamasıdır. İlk sürüm (MVP) ilan, mesajlaşma, yorum ve topluluk akışlarını; sonraki sürümler klinik dizini, kayıp ilanı ve dijital pet pasaportunu kapsar.

**Proje adı:** Pati Dostu (patidostu.org).

**MVP hedefleri:**

1. Kullanıcı kayıt olup 3 dakikanın altında ilanını onaya gönderebilsin; ilan admin onayından sonra yayına girer (görsel yükleme + paylaşım görseli dahil).
2. Ziyaretçi; şehir, ırk, yaş, cinsiyet, boyut ve "kimden" filtreleriyle ilan bulabilsin.
3. Sahiplenmek isteyen kişi telefon, WhatsApp veya site içi mesajla ilan sahibine ulaşabilsin.
4. Topluluk soru-cevap bölümü kategorili çalışsın; admin blog ve haber ekleyebilsin.
5. Admin tüm içeriği yönetebilsin, moderasyon yapabilsin ve raporları görebilsin.

**Kapsam dışı (MVP sonrası):** Ödeme/premium, mobil uygulama, harita tabanlı servis dizini, yapay zekâ özellikleri.

## Marka ve tasarım

Proje adı Pati Dostu (patidostu.org); font Nunito, ana renk mor (#6839cc), vurgu rengi turuncu (#ff781f). Logo konseptleri [Pati Dostu – Logo](https://claude.ai/artifact/FM8tF5yVj4rvvYehJv4X6U) tuvalinde, tespit edilen eksikler [Marka ve Tasarım Eksikleri](https://claude.ai/artifact/42pcpNH3JpBitzEDk1BAu5) dokümanında.

| Değişken | Değer | Kullanım |
| --- | --- | --- |
| --primary-color | #6839cc | Ana butonlar, linkler, logo |
| --secondary-color | #ff781f | Vurgu butonu (üzerinde metin #25283d) |
| --heading-color | #25283d | Başlıklar |
| --title-color | #103741 | Kart başlıkları |
| --body-color | #575757 | Gövde metni |
| --smoke-bg-color | #f6e8ff | Açık mor zemin |
| --smoke-bg-color-2 | #ecf1f5 | Açık gri zemin |
| --border-color | #d7dce0 | Çizgiler (--border-color-2 #d8dde1 ile birleştirilmesi önerilir) |
| --white-color / --black-color | #ffffff / #000000 | – |
| --darkred-color | #a60c56 | Vurgu, uyarı |
| --green-color | #4e820e | Başarı, "Aşılı" rozeti |
| --yellow-color | #c8a803 | Rozet zemini (metin için değil) |
| --red-color | #e25e52 | Hata, "Kayıp" rozeti |
| --blue-color | #04b9c4 | Rozet zemini (metin için değil) |
| --purple-color | #792cb9 | İkincil mor |
| --rating-color | #ffc107 | Yıldız ikonları |

| Seviye | Masaüstü | Mobil (öneri) |
| --- | --- | --- |
| Heading | 60px | 40px |
| H1 | 40px | 32px |
| H2 | 32px | 26px |
| H3 | 28px | 24px |
| H4 | 24px | 20px |
| H5 | 20px | 18px |
| H6 | 16px | 16px |
| P | 16px | 16px |

Renkler Tailwind v4'te `@theme` içinde CSS değişkeni olarak tanımlanır ve shadcn temasına (`--primary`, `--accent`, `--border`) eşlenir; Nunito `next/font/google` ile `latin-ext` alt kümesiyle (Türkçe karakterler) yüklenir.

### Tasarım sistemi ve bileşenler

Tüm renk, yazı ölçeği, köşe yuvarlaklığı ve gölgeler `apps/web/app/globals.css` dosyasında Tailwind 4 `@theme` olarak tanımlıdır (dosya Tailwind 4.3 ile derlenip denendi). Tasarımdan koda geçerken alınan küçük kararlar:

- Form alanı kenarı `#868f98` (`--input`): dekoratif çizgi `#d7dce0` beyazda 1,4:1 kaldığı için alanların sınırı görünmüyordu; kart ve ayırıcılar `#d7dce0` olarak kalır.
- Açık yeşil zemin üstündeki metin `#3f6b0b` (`--success-text`); `#4e820e` bu zeminde 4:1 kalıyordu.
- "Kayıp" rozeti `#a60c56` zemin + beyaz metin; `#e25e52` beyaz metinle 3,5:1 olduğu için yalnızca dekoratif kullanılır.
- Yazı ölçeği mobilden masaüstüne akışkandır (`text-h1` 32 → 40 px vb.); en küçük dokunma hedefi 44 px (`min-h-tap`, `size-tap`); klavye odağı tüm öğelerde mor halka.

| Tasarımdaki parça | shadcn/ui karşılığı | Not |
| --- | --- | --- |
| Butonlar (mor ana, turuncu "İlan Ver", çerçeveli, metin, tehlike) | `Button` | Varyantlar: default, secondary (turuncu, koyu metin), outline, ghost, destructive, link. Boyut: h-12 varsayılan, h-13 büyük |
| İkon butonu + sayı rozeti (mesaj, bildirim) | `Button` size icon + özel `CountBadge` | `aria-label` sayıyı da söyler ("Bildirimler, 3 yeni") |
| Metin alanı, açıklama, seçim, tarih/saat | `Input`, `Textarea`, `Select`; tarih ve saat için yerel `input` | h-12, `rounded-lg`, `border-input` |
| Form alanı (etiket, zorunlu \*, yardım, hata) | `Field`, `FieldLabel`, `FieldDescription`, `FieldError` | react-hook-form + Zod 4; hata `aria-invalid` ve `aria-describedby` ile bağlanır |
| Hap seçiciler (cinsiyet, hizmet, özellikler) | `ToggleGroup` (single / multiple) |  |
| İlan türü kartları, puan yıldızları | `RadioGroup` + özel kart / `RatingInput` |  |
| Açık-kapalı anahtar, onay kutusu | `Switch`, `Checkbox` |  |
| İlan türü ve durum rozetleri | `Badge` | Varyantlar: adopt, foster, lost, found, success, warning, danger |
| Kartlar (ilan, blog, kurum, panel) | `Card` + `ListingCard`, `PostCard`, `OrgCard` | `rounded-card`, kenarlık; gölge yok |
| Sekmeler (Hesabım, Sözlük, Şikayetler) | `Tabs` (alt çizgili) |  |
| Pencereler (randevu, yorum, gönüllü, paylaşım) | `Dialog` masaüstü, `Drawer` mobil | Tek bir `ResponsiveDialog` sarıcısı |
| Profil menüsü / bildirim paneli | `DropdownMenu` / `Popover` | `shadow-pop` |
| Mobil menü, mobil filtre | `Sheet` (sağ / alt) |  |
| SSS, mobil içindekiler, mobil ilan düzenleme bölümleri | `Accordion` |  |
| Konum yolu, sayfalama | `Breadcrumb`, `Pagination` |  |
| Admin tabloları ve kenar çubuğu | `Table` + TanStack Table, `Sidebar` | Koyu kenar çubuğu `--sidebar` değişkenlerinden |
| Bilgi, uyarı ve hata kutuları | `Alert` | Varyantlar: info, success, warning, danger |
| "Kaydedildi", "Bağlantı kopyalandı" | `Sonner` (toast) |  |
| Avatar, yükleme iskeletleri | `Avatar`, `Skeleton` | Yükleme ve boş durumlar henüz tasarlanmadı |
| Admin grafikleri | `Chart` (Recharts) | `--chart-1` … `--chart-5` sırasıyla |
| Haftalık saat düzenleyici, fotoğraf yükleyici, harita | Özel: `WeeklyHoursEditor`, `ImageUploader`, `MapView` (MapLibre) |  |
| Paylaşım görseli şablonları | Web'de `next/og` (Satori) ile PNG | 6 şablon, 1:1 ve 9:16 |

Kurulum: `pnpm dlx shadcn@latest add button input textarea select field toggle-group radio-group switch checkbox badge card tabs dialog drawer dropdown-menu popover sheet accordion breadcrumb pagination table sidebar alert sonner avatar skeleton chart`

## Teknoloji yığını

Proje Kasım 2026 itibarıyla güncel sürümlerle başlar: Next.js 16.4 + React 19.3, TypeScript 6, Tailwind CSS 4.3, Better Auth 1.7 ve Drizzle ORM 0.45 (kararlı sürüm). Sunucu tarafı App Router + Server Actions + Cache Components, istemci tarafı önbellek TanStack Query üzerine kurulur.

| Katman | Teknoloji | Sürüm | Kullanım |
| --- | --- | --- | --- |
| Framework | [Next.js](https://nextjs.org/blog/next-16-4) (App Router) + React | 16.4 / React 19.3 | Cache Components (`"use cache"`), Turbopack (varsayılan), Server Actions, Route Handlers |
| Dil | [TypeScript](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) | 6.0 | Tüm monorepo tek sürümde; NestJS 12 ve Swagger eklentisiyle uyumlu |
| Stil | [Tailwind CSS](https://tailwindcss.com/blog/tailwindcss-v4-3) | 4.3 | CSS-first yapılandırma (`@theme`), karanlık mod |
| UI bileşenleri | [shadcn/ui](https://ui.shadcn.com/docs/changelog) | CLI v4 (`shadcn@latest`), Base UI tabanı | Megamenü (NavigationMenu), Sheet, Dialog, Sidebar, Toast |
| İkonlar | lucide-react | son sürüm | – |
| Form & doğrulama | react-hook-form + [Zod](https://zod.dev/v4) | Zod 4.x | Aynı zod şeması istemci ve sunucuda |
| Veri çekme | [TanStack Query](https://tanstack.com/query) | v5 (5.10x) | Filtreli ilan listesi, sonsuz kaydırma, mesaj kutusu |
| URL durumu | nuqs | son sürüm | Filtrelerin URL'de tutulması (paylaşılabilir arama) |
| Kimlik doğrulama | [Better Auth](https://better-auth.com/changelog) | 1.7 | E-posta/şifre, Google OAuth, e-posta doğrulama, admin plugin (rol, ban), access control |
| ORM | [Drizzle ORM](https://orm.drizzle.team/docs/upgrade-v1) + drizzle-kit | 0.45.x (drizzle-kit 0.31.x) | Şema, migration, seed, `drizzle-zod` |
| Veritabanı | PostgreSQL 17 (yayında Supabase, yalnızca veritabanı) | yönetilen servis | Full-text search (tsvector), pg\_trgm, ileride PostGIS |
| Dosya | Cloudflare R2 (S3 API) | – | İlan görselleri, avatar, blog kapakları; geliştirmede RustFS |
| Gerçek zamanlı | MVP: polling (karar). İleride: Socket.IO (ayrı sunucu) + Upstash Redis adaptörü | – | Mesajlaşmada anlık olaylar (yeni mesaj, okundu, yazıyor) |
| Zengin metin | Tiptap | son sürüm | Blog/haber editörü (admin) |
| Görsel üretimi | next/og (Satori) | Next.js ile gelir | İlan paylaşım görseli (Instagram/WhatsApp kartı) |
| E-posta | Resend + React Email | son sürüm | Doğrulama, şifre sıfırlama, ilan onay/red bildirimi |
| Grafik | Recharts (shadcn charts) | son sürüm | Admin raporları |
| Tablo | TanStack Table | v8 | Admin listeleri |
| Güvenlik | Upstash Ratelimit, Cloudflare Turnstile | son sürüm | Spam/bot koruması |
| Kalite | ESLint, Prettier, Vitest, Playwright | son sürüm | Birim + uçtan uca test |
| Dağıtım | Vercel + Supabase (veritabanı) + Cloudflare R2 (dosya) | – | Preview ortamları, Vercel Cron |

**Notlar:**

- Better Auth kendi tablolarını (user, session, account, verification) Drizzle adaptörüyle Postgres'te tutar; Supabase Auth kullanılmaz. Yetki kontrolü sunucu tarafında (Server Action / Data Access Layer) yapılır; Dosya yüklemeleri sunucuda üretilen imzalı URL ile R2'ye yapılır.
- Next.js 16 ile `middleware.ts` dosyasının adı `proxy.ts` oldu; oturum kontrolü orada yapılır.
- Drizzle'ın kararlı 0.45.x sürümü kullanılır. 1.0 kararlı çıktığında `drizzle-kit up` ve resmi v1 geçiş rehberiyle yükseltilir (ilişki tanımları `defineRelations()` yapısına taşınır).
- TypeScript 6 kullanılır: TypeScript 7 derleyici API'si içermediği için NestJS'in Swagger eklentisi gibi araçlarla uyumsuz. NestJS ve araçlar TypeScript 7'yi desteklediğinde geçiş değerlendirilir.
- API için eklenenler: NestJS 12 (`apps/api`, Vercel'de ayrı proje), `nestjs-zod` + `@nestjs/swagger` (doğrulama ve OpenAPI), openapi-typescript/openapi-fetch veya Orval (tipli istemci), Turborepo + pnpm workspaces (monorepo). MVP sonrası mobil için Expo (React Native) + Better Auth Expo eklentisi + Expo Push.

## Roller ve yetki matrisi

Dört rol Better Auth admin plugin'inin `role` alanıyla tutulur: `admin`, `clinic`, `shelter` (arayüzde "Barınak") ve `user`. Klinik yetkileri onaylandı; barınak rolü klinikle aynı kurumsal yetkileri taşır, yalnızca adı, rozeti ve profil alanları farklıdır.

| Yetki | Ziyaretçi | User | Clinic | Shelter (Barınak) | Admin |
| --- | --- | --- | --- | --- | --- |
| İlan listeleme / detay, blog, haber, topluluk okuma | ✓ | ✓ | ✓ | ✓ | ✓ |
| Kayıt / giriş, profil düzenleme | – | ✓ | ✓ | ✓ | ✓ |
| İlan oluşturma + paylaşım görseli üretme (admin onayıyla yayın) | – | ✓ | ✓ (limitsiz) | ✓ (limitsiz, toplu yükleme) | ✓ (onaysız) |
| İlana mesaj gönderme, yorum yazma | – | ✓ | ✓ | ✓ | ✓ |
| Topluluğa soru sorma (kategori seçerek) ve cevaplama | – | ✓ | ✓ ("Veteriner" rozetiyle) | ✓ ("Barınak" rozetiyle) | ✓ |
| Kurumsal profil sayfası (adres, çalışma saatleri, harita) | – | – | ✓ | ✓ | ✓ |
| Blog yazısı önerme (admin onayıyla yayın) | – | – | ✓ | ✓ | ✓ |
| Blog ve haber yayınlama | – | – | – | – | ✓ |
| Kategori / ırk / şehir yönetimi | – | – | – | – | ✓ |
| İlan onayı, yorum / topluluk moderasyonu, kullanıcı banlama | – | – | – | – | ✓ |
| Kurum doğrulama (klinik ve barınak rozeti verme) | – | – | – | – | ✓ |
| Raporlar ve denetim kayıtları | – | – | Kendi istatistikleri | Kendi istatistikleri | ✓ (tümü) |

**Kurumsal kayıt:** Klinik veya barınak, normal kayıt sonrası "Kurumsal hesap başvurusu" formunu doldurur ve türünü seçer. Admin onaylayınca rol `clinic` ya da `shelter` olur ve doğrulanmış rozet görünür.

**Yetki kontrolü:** `apps/api/src/auth/permissions.ts` içinde Better Auth access-control (`createAccessControl`) ile kaynak–eylem tanımlanır; her NestJS controller'ında @Roles() + RolesGuard ve servis metodlarının başında `requirePermission("listing", "create")` gibi bir yardımcı çağrılır. `proxy.ts` yalnızca oturum varlığını kontrol eder; rol kontrolü sunucuda yapılır.

## Sayfa haritası ve sayfa detayları

Sayfalar üç route grubunda toplanır: herkese açık `(public)`, giriş gerektiren `(dashboard)` ve yalnızca admin için `/admin`.

| URL | Sayfa | Render | Erişim |
| --- | --- | --- | --- |
| `/` | Anasayfa | Cache Components (`"use cache"`, 60 sn) | Herkes |
| `/ilanlar`, `/{tür}-sahiplendirme`, `/{şehir}-sahiplendirme`, `/{şehir}-{tür}-sahiplendirme`, ırkla `…/{ırk}` | İlan listeleme (SEO dostu kategori/şehir sayfaları) | SSR + TanStack Query | Herkes |
| `/{tür}-sahiplendirme/{slug}-{ilanNo}` (kısa: `/ilan/{slug}-{ilanNo}`) | İlan detay (yalnızca onaylanmış ilanlar) | SSR | Herkes |
| `/topluluk`, `/topluluk/[kategori]` | Topluluk listeleme (`ara`, `sirala`, `sayfa` sorguda) | SSR | Herkes |
| `/topluluk/[kategori]/[konu]` | Topluluk konu detay | SSR | Herkes |
| `/topluluk/soru-sor` | Yeni konu (soru sor) formu; yazarken benzer konular | CSR | Giriş |
| `/blog`, `/blog/[slug]` | Blog (`kategori`, `sayfa` sorguda; ilk sayfada öne çıkan yazı) | Önbellekli (`cacheTag`) | Herkes |
| `/haberler`, `/haberler/[slug]` | Haberler (`bolge` turkiye/dunya, `tur`, `sayfa` sorguda) | Önbellekli (`cacheTag`) | Herkes |
| `/veterinerler`, `/veteriner/[slug]` | Veteriner dizini ve klinik profili | Önbellekli | Herkes |
| `/barinaklar`, `/barinak/[slug]` | Barınak dizini ve profil (barınağın ilanlarıyla) | Önbellekli | Herkes |
| `/kayit`, `/giris`, `/sifremi-unuttum`, `/sifre-yenile`, `/e-posta-dogrula` | Kimlik doğrulama | CSR | Misafir |
| `/hesabim` (profil, ilanlarım + onay durumu, mesajlar, favoriler, sorularım, ayarlar) | Kullanıcı paneli | CSR | User, Clinic, Shelter |
| `/hesabim/kurumsal-basvuru` | Klinik / barınak başvuru formu | CSR | User |
| `/hesabim/ilanlarim/[id]/duzenle` | İlan düzenleme; düzeltme istendiyse admin notu ve işaretli alan üstte | CSR | İlan sahibi |
| `/kurum`, `/kurum/randevular`, `/kurum/gonullu-basvurulari`, `/kurum/ihtiyac-listesi`, `/kurum/saatler`, `/kurum/kampanyalar` | Kurum paneli (kampanyalar v1.1, bayrakla gizli) | CSR | Clinic, Shelter |
| `/ilan-ver` | İlan formu YZ'siz; /ilan-ver/yz yapay zekâ ile (1. tek fotoğraf, 2. sonuç formu) (sonunda "Onaya gönder") | CSR | User, Clinic, Shelter |
| `/hakkimizda`, `/iletisim`, `/sss` | Kurumsal sayfalar | Önbellekli (statik) | Herkes |
| `/yasal/[slug]` (kvkk, gizlilik, cerez, kullanim-sartlari, kurumsal-uyelik) | Yasal metinler | Önbellekli (statik) | Herkes |
| `not-found.tsx`, `error.tsx` | 404 ve hata / bakım sayfaları | — | Herkes |
| `/admin/yazilar`, `/admin/yazilar/yeni`, `/admin/yazilar/[id]` | Blog ve haber listesi ve editörü (4. aşama; sade admin düzeni, 5. aşamada panelin içine alınır) | CSR | Admin |
| `/admin/*` | Admin paneli: dashboard, ilan onayı, ilanlar, kullanıcılar, kurum başvuruları, şikayetler, blog/haber (liste + editör), sözlük ve içerik filtreleri, raporlar, denetim kaydı | CSR | Admin |

### Anasayfa

- **Header:** Logo (sol); Anasayfa, İlanlar, Topluluk, Veteriner, Blog, Haberler; sağda Kayıt ol / Giriş yap (girişte avatar menüsü + "İlan Ver" butonu önerilir). Mobilde Sheet menü.
- **Hero:** Arama alanı: Şehir, Tür, Yaş + Ara butonu → `/ilanlar?sehir=&tur=&yas=` (cinsiyet kaldırıldı; ilan listesindeki filtrelerde durur).
- **İlan listesi (en yeniler):** Kart: ilan görseli, başlık, ilan türü, tarih, şehir ve ilçe.
- **Topluluk yazıları:** Kart: konu görseli, başlık, kısa açıklama, cevap/yorum sayısı.
- **Blog yazıları (en yeniler):** Kart: görsel, başlık, kısa açıklama, kategori, detay butonu.
- **Footer:**
  - Proje logosu, açıklaması, e-posta (iletisim@patidostu.org), sosyal medya hesapları (@pati\_dostu; uygunluğa göre değişebilir)
  - Platform: İlanlar, Veterinerler, Barınaklar, Topluluk, Blog, Haberler
  - Hesap: Kayıt ol, Giriş yap, Kontrol paneli, Veteriner başvurusu, Barınak başvurusu
  - Kurumsal: Hakkımızda, Sosyal sorumluluk, İletişim, KVKK, Gizlilik, Kullanım Şartları, SSS

### İlan oluşturma

- **İlan türü:** Sahiplendirme, Geçici Yuva, Kayıp, Bulunan Hayvan
- **İlan başlığı:** Zorunlu, 10–80 karakter
- **Hayvan türü:** Kedi, Köpek, Kuş, Tavşan
- **Irk:** Seçilen türe göre listelenir (seed verisi), "Melez / Bilinmiyor" seçeneğiyle
- **Ad:** Bulunan hayvan ilanlarında isteğe bağlı
- **Yaş grubu:** Yavru (0–6 aylık), Genç (6 aylık – 2 yaş), Yetişkin (2–7 yaş), Yaşlı (7 yaş ve üzeri), Bilinmiyor
- **Cinsiyet:** Belirtilmemiş, Erkek, Dişi
- **Şehir, İlçe, Açıklama**
- **Son görüldüğü / bulunduğu konum (yalnız Kayıp ve Bulunan):** Mahalle veya adres tarifi + haritada işaret (isteğe bağlı)
- **Fotoğraflar:** En fazla 5 adet
- **Özellikler (çoklu seçim):** Aşılı, Kısır, Mikroçipli (seçiliyse çip numarası alanı açılır; numara yalnız admin görür), Çocuk dostu
- **Boyut (isteğe bağlı):** Küçük, Orta, Büyük
- **Kimden:** Geçici evinden, Sokaktan, Barınaktan, Veteriner kliniğinden
- **Telefonumu göster:** Varsayılan kapalı. Açılınca profildeki numara ya da yalnız bu ilana özel farklı bir cep numarası seçilir; profilinde telefon olmayan numarayı doğrudan ilana yazar
- **Onaya gönder butonu:** İlan admin onayına gider; ilan tarihi otomatik oluşturulur

Kalan küçük eksikler (fotoğraf boyut sınırı, kapak seçimi, onay kutuları) [Marka ve Tasarım Eksikleri](https://claude.ai/artifact/42pcpNH3JpBitzEDk1BAu5) dokümanında.

### İlan oluşturma: yapay zekâ ile (v1.1)

İkinci bir akış, formun çoğunu tek bir fotoğraftan doldurur; YZ'siz form her zaman seçilebilir kalır.

1. **Fotoğraf adımı:** Sayfada yalnızca "Yapay zekâ ile oluştur" kartı var: tek fotoğraf yükleme alanı, hemen altında "Yapay zekâ hata yapabilir" uyarısı ve "Yapay Zeka ile Oluştur" butonu. Formun geri kalanı bu adımda görünmez.
2. **Sonuç adımı:** API cevap verince form açılır. Üstte özet kartı (fotoğraf, doldurulan alan sayısı, uyarı, tekrar dene / önerileri temizle). Fotoğraf kapak olarak eklenir, 4 fotoğraf daha yüklenebilir. Yapay zekânın doldurduğu alanlar (tür, ırk, yaş grubu, boyut, başlık, açıklama taslağı) "YZ önerisi" etiketiyle işaretlenir; cinsiyet, ad, sağlık özellikleri ve kimden kullanıcıya bırakılır.
3. **Onay:** Forma "Yapay zekâ önerilerini kontrol ettim" onay kutusu eklenir; ilan yine admin onayından geçer.

Teknik olarak `POST /ai/listing-assist/identify` görsel destekli bir modele fotoğrafı gönderir, cevap zod ile doğrulanır; emin olunmayan alanlar boş döner. Fotoğraf yalnızca bu tahmin için işlenir.

### İlan listeleme

- **Sol panel:** Tüm kategoriler (sayacıyla) + filtreler: Şehir (→ ilçe), Irk (türe göre dinamik), Yaş aralığı, Cinsiyet, Boyut (küçük/orta/büyük), Kimden (bireysel/klinik/barınak), Arama kutusu. Mobilde filtreler Sheet içinde.
- **Sağ panel:** İlan kartları (görsel, başlık, tarih, şehir); sıralama (en yeni, en eski), grid/liste görünümü, sayfalama veya sonsuz kaydırma.
- Filtreler URL'de tutulur (nuqs); sunucu ilk sayfayı SSR ile verir, TanStack Query sonraki değişiklikleri yönetir.

### İlan detay

- **Sol:** Başlık; şehir, ilçe, ilan no, tarih; görsel galerisi (lightbox); açıklama; yorumlar.
- **Orta:** Özellik tablosu (tür, ırk, yaş, cinsiyet, boyut, aşı, kısırlaştırma, çip, ilan tarihi).
- **Sağ:** İlan sahibi kartı (fotoğraf, ad soyad, kurumsal ise klinik/barınak rozeti); iletişim butonları; benzer ilanlar (aynı tür/şehirden rastgele 4).
- **Telefon gizliliği:** Telefon numarası varsayılan olarak gizlidir ve varsayılan iletişim yolu "Mesaj gönder"dir. İlan sahibi ilan formunda "Telefonumu göster" seçeneğini açarsa, giriş yapmış kullanıcılara "Ara" ve "WhatsApp ile yaz" (`wa.me` + hazır mesaj) butonları da görünür. Formdaki "Üye olmayanlar da numaramı görebilsin" seçeneği (yeni ilanda açık başlar) açıksa misafirler de robot kontrolünden sonra görür: bilgisayarda QR kod, telefonda Turnstile.
- Ek: Favorile, Paylaş, Şikayet et, görüntülenme sayısı.

### Topluluk

- **Listeleme:** Konu başlıkları; kategori sekmeleri, cevap/görüntülenme sayısı, "Çözüldü" etiketi, sıralama (yeni, popüler, cevapsız). "Soru Sor" butonu (kategori seçimi zorunlu).
- **Detay sol:** Başlık, açıklama, soran kişi; cevaplar (yazar avatarı, adı, rozet, tarih), beğenme, "en iyi cevap" işaretleme.
- **Detay sağ:** Benzer konular (aynı kategori + başlık benzerliği, pg\_trgm).

### Blog ve Haberler

Liste (kapak, başlık, özet, tarih, kategori) ve detay (içindekiler, okuma süresi, ilgili yazılar). Haberlerde ülke/kaynak alanı bulunur. Admin Tiptap editörüyle ekler; taslak/yayın/planlı yayın durumları vardır.

### Admin paneli

- **Dashboard:** Toplam/aktif ilan, yeni kayıt, sahiplendirme oranı, en çok aranan ırk/şehir, bekleyen şikayet sayısı (grafiklerle, tarih aralığı seçilebilir).
- **Yönetim:** Kullanıcılar (rol değiştir, banla), ilanlar (onayla/reddet/kaldır), yorumlar, topluluk, blog, haberler, kategoriler/ırklar, klinik başvuruları, şikayetler.
- **Raporlar:** CSV dışa aktarma, denetim kayıtları (kim neyi ne zaman değiştirdi).

## Veritabanı şeması

Şema modüllere ayrılır (`db/schema/*.ts`); tüm tablolar `id` (uuid veya Better Auth için text), `createdAt`, `updatedAt` alanlarını taşır, silmeler `deletedAt` ile yumuşak yapılır.

| Modül | Tablo | Önemli alanlar |
| --- | --- | --- |
| Auth | `user` | name, email, emailVerified, image, role (user/clinic/shelter/admin), banned, phone, cityId, bio |
| Auth | `session`, `account`, `verification` | Better Auth tarafından üretilir |
| Kurum | `organization_profile` | userId, type (clinic/shelter), name, slug, taxNo, documentUrl, address, lat, lng, workingHours (jsonb), capacity (barınak), verifiedAt, status (pending/approved/rejected) |
| Sözlük | `city`, `district` | name, slug, plateCode / cityId |
| Sözlük | `species` | name (Kedi, Köpek...), slug, icon |
| Sözlük | `breed` | speciesId, name, slug, size |
| İlan | `listing` | ownerId, type (adoption/lost/found/foster), title, slug, description, speciesId, breedId, gender, ageGroup (puppy/young/adult/senior), size, vaccinated, neutered, microchipped, cityId, districtId, lastSeenAddress, lastSeenLat, lastSeenLng (kayıp/bulunan), showPhone (varsayılan false), status (draft/pending/active/adopted/closed/rejected), reviewedBy, reviewedAt, rejectionReason, listingNo, viewCount, publishedAt, searchVector (tsvector) |
| İlan | `listing_image` | listingId, url, order, isCover, imageHash (kopya görsel tespiti) |
| İlan | `listing_share_image` | listingId, template, url (üretilen paylaşım görseli) |
| İlan | `favorite` | userId, listingId (unique) |
| İlan | `listing_comment` | listingId, authorId, parentId, body, status |
| İlan | `saved_search` | userId, filters (jsonb), notifyEmail, notifyPush |
| Sahiplenme | `adoption_application` | listingId, applicantId, answers (jsonb), status (pending/interview/approved/rejected), contractUrl |
| Sahiplenme | `success_story` | listingId, authorId, body, photoUrl, status |
| Mesaj | `conversation` | listingId, starterId, ownerId, lastMessageAt |
| Mesaj | `message` | conversationId, senderId, body, readAt |
| Topluluk | `forum_category` | name, slug, description, order |
| Topluluk | `forum_topic` | categoryId, authorId, title, slug, body, status, isSolved, viewCount, answerCount |
| Topluluk | `forum_reply` | topicId, authorId, body, isBestAnswer, likeCount |
| Topluluk | `forum_reply_like` | replyId, userId |
| İçerik | `post` | type (blog/news), authorId, title, slug, excerpt, content (jsonb, Tiptap; görseller depo anahtarıyla), coverUrl, categoryId, country, sourceName, sourceUrl, status, featured, publishedAt, readingTime, viewCount |
| İçerik | `post_category`, `tag`, `post_tag` | Blog/haber kategori (ad `LocalizedText` jsonb; haberde kategori = tür: Haber / Duyuru / Etkinlik) ve etiketleri |
| Moderasyon | `report` | reporterId, targetType (listing/comment/topic/reply/user), targetId, reason, status, resolvedBy |
| Moderasyon | `rejection_reason` | slug, label (jsonb { tr, en }), sortOrder, active — ilan reddinde seçilen hazır gerekçeler |
| Sistem | `notification` | userId, type, payload (jsonb), readAt — tercihler `user.notification_prefs` (jsonb: konu → `{ inApp, email }`) |
| Sistem | `audit_log` | actorId, action, entity, entityId, diff (jsonb) |

**İlan onay akışı:** Kullanıcı "Onaya gönder" deyince `status = pending` olur. Admin onaylarsa `active` + `publishedAt` dolar ve kullanıcıya bildirim gider. Küçük bir eksik varsa admin "Düzeltme iste" der: `changes_requested` + `reviewNote` (ve düzeltilecek alanlar) yazılır, ilan yayına girmez; kullanıcı düzenleyip tekrar gönderince `pending` olur. Kurala aykırı ilanlarda `rejected` + `rejectionReason` yazılır. Yayındaki bir ilan düzenlendiğinde, değişiklik ne kadar küçük olursa olsun yeniden `pending` olur. Herkese açık sorgular yalnızca `active` ilanları döndürür.

**İndeksler:** `listing(status, speciesId, cityId, publishedAt desc)` bileşik indeksi, `searchVector` için GIN, başlıklar için `pg_trgm` GIN (benzer konular ve yazım hatalı arama).

**Enum'lar:** `pgEnum` ile role, organization\_type, listing\_type, listing\_status, application\_status, gender, age\_group, size, post\_type, report\_status. Aynı değerler `drizzle-zod` paketiyle Zod 4 şemalarına dönüştürülür (`createInsertSchema`, `createSelectSchema`). İlişkiler `relations()` API'siyle tanımlanır ve `db.query` (Relational Queries) ile sorgulanır.

**Çalışma saatleri (klinik ve barınak):**

- `org_hours`: `id`, `orgId`, `weekday` (0 = Pazartesi … 6 = Pazar), `opensAt` (time), `closesAt` (time). Bir güne birden çok satır girilebilir; öğle arası iki ayrı aralık olarak tutulur. Satırı olmayan gün kapalı sayılır.
- `organization.is24h` (boolean): 7/24 açık kurumlar için; işaretliyse `org_hours` satırları yok sayılır.
- `org_closures`: `id`, `orgId`, `date`, `note`. Bayram ve resmî tatil gibi tek günlük kapanışlar; onaydan sonra profil ayarlarındaki "Özel günler" bölümünden eklenir.
- "Şu an açık" bilgisi bu kayıtlardan Europe/Istanbul saatine göre hesaplanır (önce `org_closures`, sonra `is24h`, sonra o günün aralıkları). Barınak profilinde aynı veri "Ziyaret saatleri" olarak gösterilir.

**İçerik filtreleri (otomatik ön kontrol):**

- `moderation_rule`: `id`, `kind` (phone, email, url, iban, price, duplicate), `enabled`, `areas` (listing, review, topic, message dizisi), `userMessage`. Hazır kalıp kuralları Admin › Sözlük › İçerik filtreleri'nden açılıp kapatılır.
- `banned_term`: `id`, `term`, `category` (hakaret, satış, diğer), `match` (exact, contains). Eşleştirme büyük/küçük harf ve Türkçe karakter farkı (ı/i, ş/s) gözetmeden yapılır; CSV ile toplu yüklenebilir.
- `moderation_hit`: `ruleId` veya `termId`, `area`, `createdAt`. Engellenen metnin kendisi saklanmaz, yalnızca hangi kuralın tetiklendiği sayılır.
- Akış: yorum, topluluk konusu ve cevap gönderilirken API (NestJS servis katmanında bir `ModerationService`) metni kurallardan geçirir. Eşleşme varsa içerik kaydedilmez ve kullanıcıya hangi kurala takıldığı gösterilir; eşleşme yoksa anında yayınlanır. Admin'e düşen bir ara durum yoktur. Yayındaki içerik şikayet edilebilir. İlanlar bu kontrolden geçtikten sonra ayrıca admin onayına gider.

## Mimari ve klasör yapısı (web + mobil)

Proje ileride mobil uygulama da çıkaracağı için Turborepo ile yönetilen bir monorepo olarak kurulur. API ayrı bir [NestJS 12](https://docs.nestjs.com/migration-guide) uygulamasıdır (`apps/api`) ve Vercel'de ayrı bir proje olarak çalışır; web ve mobil aynı API'yi HTTP üzerinden kullanır, iş kuralları yalnızca API'de durur.

```text
pati-dostu/
  apps/
    api/                      # NestJS 12 → api.patidostu.org (/api/v1)
      src/
        main.ts               # Vercel giriş dosyası (src/main.ts)
        app.module.ts
        common/               # guard'lar (AuthGuard, RolesGuard), filtreler, interceptor'lar, sayfalama
        auth/                 # Better Auth handler (/api/auth/*) + oturum çözümleme
        modules/
          users/  dictionary/  listings/  favorites/  comments/
          messaging/  community/  posts/  organizations/
          saved-searches/  notifications/  uploads/  admin/  reports/
        jobs/                 # Vercel Cron ile tetiklenen uçlar (bildirim, e-posta)
    web/                      # Next.js 16: sayfalar, API istemcisiyle veri çeker
      app/
        (public)/  (auth)/  (dashboard)/  admin/
        api/og/listing/[no]/  # paylaşım görseli (next/og)
      features/  components/
    mobile/                   # Expo (React Native), MVP sonrası
  packages/
    db/                       # Drizzle şeması, migration, seed (il, ilçe, tür, ırk)
    validators/               # zod şemaları (API DTO + web/mobil formlar ortak)
    api-client/               # OpenAPI'den üretilen tipli istemci + TanStack Query hook'ları
    emails/                   # React Email şablonları
    config/                   # tsconfig, eslint, tailwind tema değişkenleri
  turbo.json  pnpm-workspace.yaml
```

**Mimari kararlar:**

1. **İş kuralları yalnızca API'de.** İlan onay akışı, telefon gizliliği, yetki kontrolü NestJS servislerinde yazılır. Web (Server Component, Server Action) ve mobil aynı uçları çağırır; iki istemci farklı davranamaz.
2. **NestJS modül yapısı.** Her kaynak bir modül (controller + service + repository). Veri erişimi Drizzle ile `packages/db` üzerinden; Drizzle istemcisi bir provider olarak enjekte edilir.
3. **Doğrulama ve doküman.** NestJS 12'nin Standard Schema desteğiyle Zod 4 şemaları doğrudan doğrulamada kullanılır; DTO ve Swagger için `nestjs-zod` (v5, Zod 4 uyumlu) + `@nestjs/swagger`. OpenAPI dokümanı `/api/v1/docs` ve `/api/v1/openapi.json` adreslerinde.
4. **Tipli istemci.** `packages/api-client` OpenAPI dokümanından otomatik üretilir (openapi-typescript + openapi-fetch veya Orval). Web ve mobil aynı istemciyi ve TanStack Query hook'larını kullanır.
5. **Kimlik doğrulama.** Better Auth, NestJS içinde `/api/auth/*` yoluna bağlanır. Web cookie ile (api ve web aynı üst alan adında: `patidostu.org` / `api.patidostu.org`), mobil Expo eklentisi + bearer token ile çalışır. Global `AuthGuard` oturumu çözer, `@Roles()` dekoratörü + `RolesGuard` rol kontrolünü yapar.
6. **Web'de veri çekme.** Server Component'ler API'yi sunucuda çağırır ve sonucu Cache Components (`"use cache"` + `cacheTag`) ile önbelleğe alır; ilan onaylanınca API, web'in revalidate uçuna (`/api/revalidate`, gizli anahtarla) haber verir. İstemci tarafı listeler TanStack Query kullanır.
7. **Dosya yükleme.** API, Cloudflare R2 için imzalı yükleme linki (S3 presigned PUT) üretir; web ve mobil dosyayı doğrudan R2'ye yükler, sonra API'ye yolu bildirir.
8. **Serverless kısıtları.** Vercel'de NestJS tek bir Vercel Function olarak çalışır. `@nestjs/schedule` kullanılmaz; zamanlanmış işler (kayıtlı arama bildirimi, e-posta) `jobs/` altındaki uçları tetikleyen Vercel Cron ile yapılır. WebSocket, Vercel'in Haziran 2026'da public beta olarak sunduğu destekle çalışır (madde 12). Trafik artarsa API, kod değişmeden Render/Railway/Fly.io gibi sürekli çalışan bir sunucuya taşınabilir.
9. **Bildirimler.** Web için e-posta ve site içi bildirim; mobil için Expo Push (`push_token` tablosu). Gönderimi API servisleri yapar.
10. **TypeScript sürümü.** NestJS 12'nin yükseltme aracı TypeScript 6'yı hedefliyor ve Swagger CLI eklentisi TypeScript derleyici API'sine ihtiyaç duyuyor (TypeScript 7'de bu API yok). Bu yüzden tüm monorepo (api, web, mobil) TypeScript 6 ile derlenir.
11. **CORS ve güvenlik.** API yalnızca `patidostu.org` ve geliştirme adreslerine CORS izni verir; `helmet`, istek sınırı (Upstash Ratelimit) ve global hata filtresi tanımlıdır.
12. **Mesajlaşma: REST + WebSocket.** _(MVP kararı: WebSocket yerine polling — bkz. Alınan kararlar; aşağıdaki WebSocket tasarımı ileride ayrı sunucu/servisle eklenirse geçerli.)_ Mesaj `POST /conversations/{id}/messages` ile veritabanına kaydedilir; asıl kaynak bu kayıttır. WebSocket yalnızca anlık olayları iletir (yeni mesaj, okundu, yazıyor). NestJS `MessagingGateway` (Socket.IO) her konuşmayı bir oda olarak yönetir; bağlantıda web cookie, mobil Better Auth token'ı ile kimlik doğrulanır. Instance'lar arası iletim Upstash Redis ile Socket.IO Redis adaptörüyle yapılır. Vercel'de bağlantı fonksiyon süresi dolunca (yaklaşık 5 dakika) kapanır; istemci otomatik yeniden bağlanır. WebSocket kurulamazsa istemci kısa aralıklarla sorgulamaya (polling) geçer; uygulama arka plandayken mobil bildirim Expo Push ile gider. Supabase Realtime kullanılmaz.

## API uç noktaları (/api/v1)

MVP için yaklaşık 60 uç nokta gerekiyor; hepsi NestJS API'de (api.patidostu.org) `/api/v1` önekiyle çalışır, kimlik doğrulama uçları ise Better Auth'un kendi `/api/auth/*` yolundadır (kayıt, giriş, çıkış, oturum, Google, e-posta doğrulama, şifre sıfırlama).

**Ortak kurallar:**

- **Yanıt biçimi:** Başarılı yanıt `{ data, meta }`; hata `{ error: { code, message, fields? } }` (HTTP 400/401/403/404/409/422/429).
- **Sayfalama:** Listelerde imleç (cursor) tabanlı: `?limit=20&cursor=...`, yanıtta `meta.nextCursor`. Mobilde sonsuz kaydırmaya doğrudan uyar.
- **Yetki seviyeleri:** Herkes (oturumsuz), Giriş (her rol), Sahibi (kaydın sahibi), Kurum (clinic/shelter), Admin.
- **Hız sınırı:** Yazma uçlarında Upstash Ratelimit (ör. ilan oluşturma, mesaj, yorum).
- **Doküman:** `/api/v1/openapi.json` ve geliştirme ortamında `/api/v1/docs` (Scalar veya Swagger UI).

| Kaynak | Yöntem | Uç nokta | Yetki | Açıklama |
| --- | --- | --- | --- | --- |
| Hesap | GET | `/me` | Giriş | Oturumdaki kullanıcı, rol, profil |
| Hesap | PATCH | `/me` | Giriş | Profil düzenleme (ad, telefon, şehir, biyografi) |
| Hesap | POST | `/me/avatar/upload-url` | Giriş | Avatar için imzalı yükleme linki |
| Hesap | POST / DELETE | `/me/push-tokens` | Giriş | Mobil push token kaydı / silme |
| Sözlük | GET | `/cities`, `/cities/{id}/districts` | Herkes | İl ve ilçe listeleri |
| Sözlük | GET | `/species`, `/species/{id}/breeds` | Herkes | Hayvan türleri ve ırklar |
| İlanlar | GET | `/listings` | Herkes | Filtreler: type, species, breed, city, district, gender, age, size, source (kimden), features, q, sort; yalnız onaylı ilanlar |
| İlanlar | GET | `/listings/{id}` | Herkes | Detay (yayındaki ilan; sahibi/admin diğer durumları önizler). Telefon yok — `showPhone` açıksa yalnız maskeli hâli (`contact.phoneMasked`), böylece yanıt önbelleğe alınabilir |
| İlanlar | GET | `/listings/{id}/phone` | Giriş | Tam telefon numarası (ilana özel numara, yoksa sahibinin profilindeki); yalnız yayındaki ve `showPhone` açık ilanda (sahibi/admin her zaman), aksi hâlde 404 |
| İlanlar | POST | `/listings/{id}/views` | Herkes | Görüntülenme sayısını 1 artırır (yayındaki ilan; sahibin kendi bakışı sayılmaz). Web oturum başına bir kez çağırır |
| İlanlar | GET | `/listings/{id}/similar` | Herkes | Aynı tür/şehirden rastgele 4 ilan |
| İlanlar | POST | `/listings` | Giriş (doğrulanmış e-posta) | İlan oluşturur. Gövdede `submit`: `false` → taslak (`draft`, yalnızca tür zorunlu), `true` → onaya gönderim (`pending`; tüm zorunlu alanlar, en az 1 fotoğraf, ücretsiz onayı). `images`: sıralı yükleme anahtarları |
| İlanlar | PATCH | `/listings/{id}` | Sahibi | Düzenleme; form ilanın tamamını gönderir (gövde POST ile aynı). Onaya gönderimde ilan her zaman yeniden `pending` olur; yayına girmiş ilan taslağa çevrilemez, sahiplendirilen/kapatılan düzenlenemez |
| İlanlar | DELETE | `/listings/{id}` | Sahibi, Admin | Yumuşak silme |
| İlanlar | POST | `/listings/{id}/status` | Sahibi | Sahiplendirildi / kapatıldı olarak işaretleme |
| Yükleme | POST | `/uploads/listing-image` | Giriş (doğrulanmış e-posta) | Fotoğraf için imzalı PUT linki; dosya `tmp/listing-images/{userId}/` altına yüklenir. İlan henüz yokken (form doldurulurken) çalışır |
| İlanlar | PUT | `/listings/{id}/images` | Sahibi | Fotoğrafları ilana bağlar, sıralar (ilk = kapak; en fazla 5). API geçici dosyaları doğrulayıp `listings/{id}/` altına taşır. `POST/PATCH /listings` gövdesindeki `images` de aynı işi yapar |
| İlanlar | GET | `/api/og/listing/{no}?t=&f=&o=&l=` (web) | Herkes | Paylaşım görseli (PNG). API'de değil, web'deki Next.js route handler'da (`next/og`). `t` = classic, polaroid, poster, minimal, orange, character; `f` = post (1080×1080), story (1080×1920); `o=1` özellik çipleri. Yalnız yayındaki ilan (değilse 404). İstek anında üretilir, CDN önbelleği (s-maxage 1 sa); R2'ye yazılmaz, `listing_share_image` tablosu kullanılmaz |
| İlanlar | POST | `/listings/{id}/report` | Giriş | Şikayet bildirimi (neden + açıklama); yorum için `/comments/{id}/report`, kullanıcı için `/users/{id}/report` |
| İlanlar | GET | `/me/listings` | Giriş | Kendi ilanları (tüm durumlar, en son güncellenen önce): kart + görüntülenme, admin notu ve düzeltilecek bölümler, red gerekçesi, son güncelleme |
| Hesabım | GET | `/me/summary` | Giriş | Panel özeti: durumlara göre ilan sayısı, favori sayısı, toplam görüntülenme |
| Hesabım | PATCH | `/me` | Giriş | Profil (ad, şehir, hakkımda — içerik filtresinden geçer), telefon, tercihler (bülten, telefon varsayılanı); gönderilen alanlar güncellenir. Better Auth `/update-user` kapalı |
| Hesabım | POST | `/uploads/avatar` | Giriş | Profil fotoğrafı için imzalı yükleme adresi (`tmp/avatars/{userId}/`) |
| Hesabım | PUT / DELETE | `/me/avatar` | Giriş | Yüklenen fotoğrafı doğrulayıp profil fotoğrafı yapar (`avatars/{userId}/`) / kaldırır |
| Hesabım | DELETE | `/me` | Giriş | Hesabı kapatır ve anonimleştirir (mevcut şifre ya da Google hesabında onay); ilanlar yumuşak silinir |
| Favoriler | GET | `/me/favorites` | Giriş | Favori ilanlar (en son eklenen önce): yayındakiler + sahiplendirilen/kapatılanlar |
| Favoriler | GET | `/me/favorites/ids` | Giriş | Favorideki ilan numaraları (kart ve detaydaki kalplerin durumu) |
| Favoriler | PUT / DELETE | `/listings/{id}/favorite` | Giriş | Favoriye ekle / çıkar |
| Yorumlar | GET / POST | `/listings/{id}/comments` | Herkes / Giriş | İlan yorumlarını listeleme (en yeni önce, cursor, toplam) / yazma (içerik filtresi, istek sınırı) |
| Yorumlar | DELETE | `/comments/{id}` | Yazan, ilan sahibi, Admin | Yorum silme (yumuşak) |
| Mesajlar | GET | `/conversations?q=&listingId=&limit=&cursor=` | Giriş | Konuşma listesi (son mesaj, okunmamış sayısı; kişi/ilan araması; ilanın konuşması) |
| Mesajlar | POST | `/conversations` | Giriş | İlan için konuşma başlatır (ilk mesajla); konuşma varsa ona ekler |
| Mesajlar | GET | `/conversations/unread-count` | Giriş | Okunmamış mesaj sayısı (menü rozeti, polling) |
| Mesajlar | GET | `/conversations/{id}` | Katılımcı | Konuşma başlığı (karşı taraf, ilan) |
| Mesajlar | GET / POST | `/conversations/{id}/messages` | Katılımcı | Listeleme (`before` eskiler, `after` yeniler — polling; `readUpTo`) / gönderme |
| Mesajlar | POST | `/conversations/{id}/read` | Katılımcı | Okundu işareti (konuşmanın "yeni mesaj" bildirimleri de) |
| Topluluk | GET | `/forum/categories` | Herkes | Kategoriler |
| Topluluk | GET | `/forum/topics` | Herkes | Filtreler: category, species, q, sort (yeni, popüler, cevapsız), page |
| Topluluk | GET | `/forum/topics/{slug}`, `/forum/similar?title=&categoryId=&exclude=` | Herkes | Konu detayı + cevaplar; benzer konular (soru sorarken de) |
| Topluluk | GET | `/forum/topics/{id}/viewer` | Giriş | Bakan kişinin durumu: soru sahibi mi, takip, beğendiği cevaplar |
| Topluluk | POST | `/forum/topics/{id}/views` | Herkes | Görüntülenme (oturum başına bir kez; yazarınki sayılmaz) |
| Topluluk | PUT / DELETE | `/forum/topics/{id}/follow` | Giriş | Konu takibi (yeni cevapta bildirim) |
| Topluluk | DELETE | `/forum/topics/{id}`, `/forum/replies/{id}` | Yazan, Admin | Konu / cevap silme (yumuşak) |
| Topluluk | POST | `/forum/topics` | Giriş | Soru sorma (kategori zorunlu, görsel isteğe bağlı); içerik filtresinden geçerse anında yayınlanır |
| Topluluk | POST | `/forum/topics/{id}/replies` | Giriş | Cevap yazma; içerik filtresinden geçerse anında yayınlanır |
| Topluluk | PUT / DELETE | `/forum/replies/{id}/like` | Giriş | Beğen / beğeniyi geri al |
| Topluluk | POST / DELETE | `/forum/replies/{id}/best-answer` | Soru sahibi | En iyi cevap işaretleme / kaldırma (konu Çözüldü) |
| İçerik | GET | `/posts?type=blog\|news&category=&region=tr\|world&page=`, `/posts/{slug}` | Herkes | Blog ve haber listesi (blogda sayfa 9, haberde 10; blogun ilk sayfasında `featured` ayrı, listede hiç tekrar etmez; kategoriler yanıtta) / detayı (Tiptap içerik, etiketler, kaynak, 3 ilgili yazı) |
| Kurumlar | GET | `/organizations?type=clinic\|shelter`, `/organizations/{slug}` | Herkes | Veteriner ve barınak dizini / profili |
| Kurumlar | GET / POST | `/organizations/applications/me`, `/organizations/applications` | Giriş (doğrulanmış e-posta, rol üye) | Kendi başvurusu (durum, ön doldurma); klinik veya barınak başvurusu (belge yok: tür, kurum adı, vergi/kütük no, yetkili kişi, kurum telefonu ve e-postası, şehir + ilçe + açık adres, türe göre hizmetler, çalışma saatleri ya da 7/24, beyan + şartlar). Bekleyen varken 409 `APPLICATION_PENDING`; reddedilen düzenlenip yeniden gönderilir |
| Kurumlar | PATCH | `/organizations/me` | Kurum | Kurumsal profil düzenleme |
| Kayıtlı arama | GET / POST / DELETE | `/me/saved-searches` | Giriş | Arama kaydetme ve bildirim tercihi |
| Topluluk | GET | `/me/forum/topics`, `/me/forum/replies`, `/me/forum/following` | Giriş | Sorularım: konularım, cevaplarım, takip ettiklerim (sayfalı, sekme sayılarıyla) |
| Bildirimler | GET | `/me/notifications?limit=&cursor=` | Giriş | Site içi bildirimler, en yeni önce (cursor ile sayfalı) + okunmamış sayısı |
| Bildirimler | GET | `/me/notifications/unread-count` | Giriş | Zil rozeti; istemci dakikada bir ve sekmeye dönünce sorgular (polling) |
| Bildirimler | POST | `/me/notifications/read` | Giriş | Okundu işareti: `ids` verilirse onlar, yoksa tümü |
| Admin | GET | `/admin/counts` | Admin | Kenar çubuğu rozetleri: onay bekleyen ilan, bekleyen kurum başvurusu, açık şikâyet |
| Admin | GET | `/admin/listings?status=&type=&q=&sort=&page=` | Admin | Tüm gönderilmiş ilanlar (taslaklar hariç): arama (ilan no, başlık, sahibin adı / e-postası), durum sayıları |
| Admin | POST | `/admin/listings/{id}/close`, `/admin/listings/{id}/remove` | Admin | Yayından kaldır (kapat, gerekçesiz) / sil (hazır gerekçe + not); sahibine bildirim |
| Admin | GET | `/admin/listings/queue?filter=&sort=`, `/admin/listings/{id}/review`, `/admin/listings/rejection-reasons` | Admin | Onay kuyruğu (işaretler: yeni üye, içerik, benzer ilan, kurum, düzenlenmiş; süzgeç sayıları), inceleme bilgisi (içerik taraması, sahibin geçmişi, önceki not), hazır red gerekçeleri |
| Admin | POST | `/admin/listings/{id}/approve`, `/admin/listings/{id}/reject` | Admin | Onay / red (hazır gerekçe ve/veya not; kullanıcıya "gerekçe — not"), kullanıcıya bildirim |
| Admin | POST | `/admin/listings/{id}/request-changes` | Admin | Düzeltme iste (not + alan listesi), `status = changes_requested`, kullanıcıya bildirim |
| Admin | GET / PATCH / POST | `/admin/users`, `/admin/users/export.csv`, `/admin/users/{id}`, `…/role`, `…/warn`, `…/ban`, `…/unban` | Admin | Kullanıcı listesi (ad / e-posta / telefon araması, rol, durum), CSV, ayrıntı (ilanlar, şikayetler, uyarılar, yönetim geçmişi), rol (yalnız Üye ↔ Admin), uyarı, askıya alma (7 / 30 gün / kalıcı) ve kaldırma |
| Admin | GET / PATCH / POST | `/admin/forum/topics`, `/admin/forum/replies`, `/admin/forum/topics/{id}`, `…/topics/{id}/remove`, `…/replies/{id}/remove` | Admin | Topluluk yönetimi: konu ve cevap listeleri (arama, kategori, yayında / silinmiş), kategori taşıma, sabitleme, kilitleme, gerekçeli silme (yazara bildirim + e-posta) |
| Admin | GET / POST | `/admin/organizations/applications?status=`, `.../{id}`, `.../{id}/approve`, `.../{id}/reject` | Admin | Kurum başvuruları (Bekleyen / Onaylanan / Reddedilen, sayılar), ayrıntı (saatler, başvuran), onay (rol clinic / shelter, doğrulanmış) ve gerekçeli red; sonuç kullanıcıya site içi + e-posta |
| Admin | GET / POST / PATCH / DELETE | `/admin/posts`, `/admin/posts/{id}`, `/admin/posts/options`, `POST /admin/posts/bulk` | Admin | Blog ve haber yönetimi: liste (tür, durum, kategori, arama, sıralama, sayılar), taslak / yayın / planlı kayıt (tam kayıt, slug başlıktan ya da elle), toplu yayından kaldır / sil; görsel `POST /uploads/post-image` |
| İçerik | POST | `/posts/{id}/views` | Herkes | Okunma sayacı (oturum başına bir kez; yazarın kendi bakışı sayılmaz) |
| Admin | GET / POST / PUT / PATCH / DELETE | `/admin/moderation`, `/admin/moderation/rules/{id}`, `/admin/moderation/terms` (+ `{id}`, `import`), `/admin/moderation/test` | Admin | İçerik filtreleri: kalıp kurallarını aç/kapat ve alanlarını seç, yasaklı kelimeler (CSV içe aktarma), "Filtreyi dene", son 7 günde engellenen |
| Admin | GET / POST / PUT / PATCH / DELETE | `/admin/dictionary/{species\|species/{id}/breeds\|breeds/{id}\|forum-categories\|post-categories\|cities/{id}/districts\|districts/{id}\|rejection-reasons}` (+ `…/order`) | Admin | Sözlük yönetimi: türler ve ırklar (sıra, aktif/pasif, varsayılan boyut), topluluk ve blog/haber kategorileri, ilçeler (iller sabit), ilan red gerekçeleri |
| Admin | GET / POST | `/admin/reports?status=&target=`, `/admin/reports/{targetType}/{targetId}`, `…/resolve`, `…/dismiss` | Admin | Şikayet dosyaları (hedef başına bir), ayrıntı; sonuçlandırma: içeriği kaldır, uyar, askıya al (7 / 30 gün / kalıcı), iç not; ya da asılsız say. Şikayet edenlere site içi sonuç bildirimi |
| Admin | GET | `/admin/stats?from=&to=` | Admin | Dashboard metrikleri (aralık İstanbul takvim günleri, en fazla 366): bekleyen onay + en eski, aktif ilan + aralıkta yayına giren, yeni üye + kurum başvurusu, sahiplendirilen + ortalama yayında kalma (kavuşma ayrı), açık şikayet + 24 saati geçen; günlük (tek günde saatlik) yeni ilan / sahiplendirme serisi; şehirlere göre aktif ilan |
| Admin | GET | `/admin/stats/report?from=&to=&locale=`, `/admin/stats/listings.csv?from=&to=` | Admin | Raporlar: ilan kırılımları (ilan türü, hayvan türü, şehir — yayına giren / sonuçlanan / yayında), admin ilan kararları, üyeler, etkileşim, içerik, moderasyon (şikayet nedenleri); aralıkta yayına giren ilanların CSV'si. Tablo CSV'leri tarayıcıda üretilir |
| Site | GET | `/site/sitemap` | Herkes | Sitemap verisi: yayındaki ilanlar, yayında ilanı olan tür / tür × şehir sayfaları, topluluk kategorileri ve konuları, yayındaki yazılar (son güncelleme tarihleriyle) |
| Site | GET | `/site/stats` | Herkes | Hakkımızda sayıları: yuvaya kavuşan dost, yayındaki ilan, doğrulanmış kurum (web saatlik önbellekler) |
| Admin | GET | `/admin/audit-logs` | Admin | Denetim kayıtları — MVP'de sayfası yok (karar), kayıtlar yazılmaya devam eder |
| Hesap | POST | `/api/auth/forget-password`, `/api/auth/reset-password`, `/api/auth/send-verification-email` | Herkes | Şifre sıfırlama ve e-posta doğrulama (Better Auth uçları; NestJS'te ayrıca yazılmaz) |
| Kurumlar | GET / PUT | `/organizations/me/hours`, `/organizations/me/closures` | Kurum | Haftalık çalışma saatleri (`is24h` dahil) ve özel günler |
| İletişim | POST | `/contact` | Herkes | İletişim formu (saatte 5 — üye / misafir IP özeti; içerik filtresi `contact` alanı); kaydedilir ve iletisim@patidostu.org'a iletilir (yanıt adresi gönderen) |
| Admin | GET / PATCH / DELETE | `/admin/contact?status=&page=`, `/admin/contact/{id}` | Admin | İletişim kutusu: Yeni / Okundu / Yanıtlandı; açılan mesaj okundu olur; durum değiştir, yumuşak sil |
| Admin | GET / POST / PATCH / DELETE | `/admin/moderation/rules`, `/admin/moderation/terms` | Admin | İçerik filtresi kuralları ve yasaklı kelimeler (CSV içe aktarma dahil) |
| Admin | POST | `/admin/moderation/test` | Admin | Bir metni filtrelerden geçirip sonucu gösterir |

Web arayüzü bu uçların aynısını kullanır; mobil uygulama için ek uç gerekmez, yalnızca push token kaydı mobile özgüdür.

**WebSocket (mesajlaşma) — ileride; MVP polling (Alınan kararlar):** `wss://api.patidostu.org` üzerinde Socket.IO `/messaging` namespace'i. İstemci olayları: `conversation:join`, `conversation:leave`, `typing`. Sunucu olayları: `message:new`, `message:read`, `typing`, `conversation:updated` (okunmamış sayısı). Mesaj gönderme REST ile yapılır, WebSocket yalnızca bildirir.

### Genişletme önerileri için uç noktalar

Genişletme önerileri ve Patipetra karşılaştırmasındaki sonraki sürüm özellikleri yaklaşık 40 ek uç gerektiriyor; MVP tablosunda zaten olanlar (kayıtlı arama, paylaşım görseli, geçici yuva ilan türü) tekrar edilmedi. Aşama sütunu yol haritasıyla aynıdır; her modül ilgili sürümde eklenir.

| Özellik | Yöntem | Uç nokta | Yetki | Açıklama | Aşama |
| --- | --- | --- | --- | --- | --- |
| Topluluk görseli | POST | `/uploads/topic-image` | Giriş | Konuya görsel ekleme için imzalı link (en fazla 3; anasayfa kartı görsel istiyor) | MVP (yapıldı) |
| Mutlu sonlar | GET | `/success-stories`, `/success-stories/{id}` | Herkes | Sahiplendirme hikayeleri | v1.1 |
| Mutlu sonlar | POST | `/listings/{id}/success-story` | Sahibi | "Sahiplendirildi" ilana hikaye + fotoğraf ekleme (admin onayıyla) | v1.1 |
| Sahiplendirme sonrası takip | POST | `/jobs/adoption-follow-up` | Cron | 1. hafta, 1. ay ve 3. ayda takip e-postası | v1.1 |
| Topluluk itibarı | GET | `/users/{id}` | Herkes | Herkese açık profil: itibar puanı, rozetler, son cevaplar | v1.1 |
| Topluluk etiketleri | GET | `/forum/tags` | Herkes | Etiket listesi; `/forum/topics?tag=` ile filtre | v1.1 |
| Randevu talebi | POST | `/organizations/{slug}/appointment-requests` | Giriş | Kliniğe randevu talebi gönderme | v1.1 |
| Randevu talebi | GET / PATCH | `/organizations/me/appointment-requests`, `/appointment-requests/{id}` | Kurum | Talepleri görme ve yanıtlama | v1.1 |
| Kurum yorumları | GET / POST | `/organizations/{slug}/reviews` | Herkes / Giriş | Klinik ve barınak puan + yorum; otomatik içerik filtresinden geçen yorum anında yayınlanır | v1.1 |
| Kampanyalar | GET | `/campaigns` | Herkes | Ücretsiz kısırlaştırma/aşı kampanyaları | v1.1 |
| Kampanyalar | POST / PATCH / DELETE | `/organizations/me/campaigns` | Kurum | Kampanya duyurusu yönetimi; MVP'de kodlanır, `campaigns` bayrağı v1.1'de açılır | v1.1 |
| Toplu ilan | POST | `/organizations/me/listings/import` | Shelter | CSV ile toplu ilan; tüm ilanlar onaya düşer | v1.1 |
| İhtiyaç listesi | GET / PUT | `/organizations/{slug}/needs`, `/organizations/me/needs` | Herkes / Shelter | Mama, ilaç ihtiyacı ve gönüllü çağrısı | v1.1 |
| Gönüllülük | POST / GET | `/organizations/{slug}/volunteer-applications`, `/organizations/me/volunteer-applications` | Giriş / Shelter | Barınağa gönüllü başvurusu ve başvuruların listesi | v1.1 |
| Telefon doğrulama | POST | `/me/phone/verify/start`, `/me/phone/verify/confirm` | Giriş | SMS OTP; "Doğrulanmış" rozeti (Better Auth phone number eklentisi) | v1.1 |
| Kullanıcı engelleme | GET / POST / DELETE | `/me/blocks` | Giriş | Engellenen kullanıcı mesaj atamaz, yorumları gizlenir | v1.1 |
| Web push | POST / DELETE | `/me/web-push-subscriptions` | Giriş | PWA bildirim aboneliği | v1.1 |
| Bülten | POST / GET | `/newsletter/subscribe`, `/newsletter/unsubscribe?token=` | Herkes | Haftalık yeni ilanlar + blog bülteni | v1.1 |
| Admin raporları | GET | `/admin/stats/funnel`, `/admin/stats/cities` | Admin | Sahiplendirme hunisi (görüntülenme → mesaj → başvuru → sahiplendirildi), şehir ısı haritası | v1.1 |
| Admin onayları | GET / POST | `/admin/success-stories`, `/admin/campaigns`, `.../{id}/approve` | Admin | Hikaye ve kampanya onayı | v1.1 |
| Harita görünümü | GET | `/listings/map?bbox=&species=&type=` | Herkes | Harita için hafif nokta listesi (PostGIS) | v1.2 |
| Kayıp ilanı bildirimi | GET / PUT | `/me/alert-area` | Giriş | Bildirim bölgesi (konum + yarıçap, ör. 3 km) | v1.2 |
| Kayıp ilanı bildirimi | POST | `/jobs/lost-pet-alerts` | Cron / iç | Onaylanan kayıp ilanını yakındaki kullanıcılara bildirme | v1.2 |
| Kayıp afişi | GET | `/listings/{id}/poster.pdf` | Herkes | Yazıcı dostu A4 afiş (QR kodlu) | v1.2 |
| Benzer konu önerisi | GET | `/forum/topics/suggest?q=` | Herkes | Soru yazılırken benzer çözülmüş konular | v1.2 |
| Sahiplenme başvurusu | POST | `/listings/{id}/applications` | Giriş | Yapılandırılmış başvuru formu (ev tipi, deneyim, diğer hayvanlar) | v2 |
| Sahiplenme başvurusu | GET | `/listings/{id}/applications`, `/me/applications` | Sahibi / Giriş | Başvuruları karşılaştırma; kendi başvurularını izleme | v2 |
| Sahiplenme başvurusu | PATCH | `/applications/{id}` | İlan sahibi | Durum: bekliyor → görüşme → onaylandı / reddedildi | v2 |
| Sahiplendirme sözleşmesi | GET | `/applications/{id}/contract.pdf` | Taraflar | Onaylanan başvurudan PDF sözleşme | v2 |
| Yapay zekâ | POST | `/ai/listing-assist/identify` | Giriş | Tek fotoğraftan tür, ırk, yaş grubu, boyut tahmini + başlık önerisi; yapılandırılmış JSON, alan başına güven seviyesi; kullanıcı başına günlük 5 kullanım | v1.1 |
| Yapay zekâ | POST | `/ai/listing-assist/description` | Giriş | İlan açıklaması yazım önerisi | v1.1 |
| Pet dostu mekanlar | GET | `/places?type=&city=`, `/places/{id}` | Herkes | Kafe, otel vb. harita listesi | v2 |
| Pet dostu mekanlar | POST | `/places` | Giriş | Mekan önerisi (admin onayıyla) | v2 |

Görsel hash kontrolü, mesajda spam filtresi ve yapay zekâ ile otomatik moderasyon ayrı uç gerektirmez; ilan veya mesaj oluşturulurken API servisleri içinde çalışır. @bahsetme de cevap metninden ayrıştırılıp bildirim olarak gönderilir.

**Bu uçlar için eklenecek tablolar:** `user_badge` (+ `user.reputation`), `forum_tag`, `forum_topic_tag`, `appointment_request`, `organization_review`, `campaign`, `organization_need`, `user_block`, `user_alert_area`, `web_push_subscription`, `newsletter_subscriber`, `place`. `adoption_application`, `success_story` ve `saved_search` şemada zaten var.

## Patipetra incelemesinden alınan özellikler

[Patipetra](https://patipetra.com/) ilanın ötesine geçip kayıp ilanı, veteriner/barınak dizini ve dijital pet pasaportu sunuyor; bunlardan projeye uyanlar öncelik sırasıyla aşağıda.

| Özellik | Patipetra'da | Bizim projeye uyarlama | Aşama |
| --- | --- | --- | --- |
| İlan türleri | Sahiplendirme, kayıp, bulundu | `listing.type` enum'u; kayıp/bulundu için son görülme yeri ve tarihi | MVP |
| Sağlık rozetleri | Aşılı, kısır, çipli rozetleri kartta | Kart ve filtrede boolean alanlar | MVP |
| Site içi mesaj | Telefon paylaşmadan iletişim | Telefon varsayılan gizli; Realtime mesaj ana iletişim yolu | MVP |
| Moderasyon | AI + insan kontrolü, ticari satıcı filtresi | Her ilan admin onayından geçer; şikayet sistemi; "satılık" kelime filtresi | MVP |
| KVKK sayfaları | KVKK, gizlilik, kullanım koşulları, SSS | Statik sayfalar + kayıtta açık rıza onayı | MVP |
| Şehir/tür landing sayfaları | Şehir ve hayvan türü bağlantıları | `/izmir-kedi-sahiplendirme` gibi SEO sayfaları | MVP |
| Karanlık mod | Var | `next-themes` + shadcn | MVP |
| Doğrulanmış veteriner dizini | Şehre göre arama, rozet | `clinic` rolü + `/veterinerler` dizini | v1.1 |
| Barınak dizini | Doğrulanmış barınaklar, toplu ilan | `shelter` rolü (arayüzde "Barınak") + `/barinaklar` dizini, toplu ilan yükleme | v1.1 |
| Mutlu sonlar | Sahiplendirme hikayeleri | İlan "sahiplendirildi" olunca hikaye + fotoğraf ekleme | v1.1 |
| Mobil alt menü | Ana, İlan, Destek, Vet, Profil | Mobilde sabit alt navigasyon (PWA) | v1.1 |
| Kayıp ilanı bildirimi | 3 km çapındaki kullanıcılara uyarı | PostGIS ile mesafe sorgusu + e-posta/push | v1.2 |
| Pet dostu mekanlar | Kafe, otel haritası | Harita + kullanıcı önerisi, admin onayı | v2 |
| Gelir modeli | Premium, %10 barınağa bağış, referans programı | Kapsam dışı: proje sosyal sorumluluk projesi; gerekirse ileride eklenir | – |

Uyum testi ve dijital pet pasaportu kapsam dışı bırakıldı.

**Farklılaşma fırsatı:** İncelenen sayfada ırk, yaş, cinsiyet ve mesafe filtreleri görünmüyor; senin planladığın detaylı sol filtre paneli ve paylaşım görseli üretimi burada güçlü bir fark olur.

## Genişletme önerileri

Patipetra'da olmayan ya da projeyi öne çıkaracak fikirler; her biri mevcut şemaya birkaç tabloyla eklenebilir.

**Sahiplendirme süreci**

- **Sahiplenme başvuru formu:** Mesaj yerine yapılandırılmış başvuru (ev tipi, diğer hayvanlar, deneyim, çalışma saatleri). İlan sahibi başvuruları karşılaştırır, durumu değiştirir (bekliyor → görüşme → onaylandı).
- **Sahiplendirme sözleşmesi:** Onaylanan başvurudan PDF sözleşme üretimi (kısırlaştırma taahhüdü, iade koşulu).
- **Sahiplendirme sonrası takip:** 1. hafta, 1. ay ve 3. ayda otomatik e-posta ile fotoğraf/durum isteği; "Mutlu sonlar" bölümünü besler.
- **Geçici yuva (foster) ilanları:** Kalıcı sahiplik yerine süreli bakım ilan türü.

**Keşif ve eşleştirme**

- **Kayıtlı arama + bildirim:** "İzmir'de 1 yaş altı dişi kedi" aramasını kaydet, yeni ilan onaylanınca e-posta/push al.
- **Harita görünümü:** İlan listesinde harita/liste geçişi (MapLibre + OpenStreetMap, ücretsiz).

**İlan görseli (senin istediğin özellik)**

- 3–4 hazır şablon (Instagram post 1080×1080, story 1080×1920, WhatsApp durum); ilan fotoğrafı, adı, şehir, rozetler ve QR kod (ilan linki) otomatik yerleşir.
- `next/og` ile sunucuda üretim; kullanıcı renk tonu ve şablon seçer, PNG indirir veya paylaşır. Aynı görsel ilanın Open Graph görseli olarak da kullanılır.
- İleri aşama: "Kayıp" ilanları için A4 yazıcı dostu afiş PDF'i.

**Topluluk**

- İtibar puanı ve rozetler (ilk cevap, 10 en iyi cevap, doğrulanmış veteriner).
- Konuya fotoğraf ekleme, etiket (ırk, yaş grubu), cevaplara @bahsetme ve bildirim.
- Veteriner cevaplarının üstte öne çıkarılması.

**Klinik ve barınak rolleri için**

- Randevu talebi formu (takvim entegrasyonu yerine basit talep kutusu ile başlar).
- Kliniklerin ücretsiz kısırlaştırma/aşı kampanyası duyurusu yayınlaması.
- Klinik sayfasında puan ve yorum.
- Barınaklar için CSV ile toplu ilan yükleme, ihtiyaç listesi (mama, ilaç) ve gönüllü çağrısı.

**Güven ve güvenlik**

- Telefon doğrulama (SMS OTP) olan kullanıcılara "Doğrulanmış" rozeti.
- Aynı görselin farklı ilanlarda kullanımını yakalayan görsel hash kontrolü (dolandırıcılık önleme).
- Kullanıcı engelleme, mesajda link/telefon spam filtresi.

**Yapay zekâ (opsiyonel)**

- Fotoğraftan tür/ırk tahmini ile ilan formunu otomatik doldurma.
- İlan açıklaması yazım yardımcısı ve otomatik moderasyon (uygunsuz içerik, satış ilanı tespiti).
- Topluluk sorusu yazılırken benzer çözülmüş konuları önerme.

**Platform**

- PWA + web push bildirimleri; ileride Expo ile mobil uygulama (aynı API).
- Admin raporlarına sahiplendirme hunisi (görüntülenme → mesaj → başvuru → sahiplendirildi) ve şehir bazında ısı haritası.
- E-posta bülteni (haftalık yeni ilanlar + blog).

## Yol haritası

Tek geliştiriciyle MVP yaklaşık 12 haftada çıkar (monorepo ve API altyapısı ilk aşamaya 2–3 gün ekler); süreler tahmindir ve her aşama bir öncekinin üzerine kurulur.

**MVP 12 haftada altı aşamada yayına çıkar:**

| Aşama | Hafta | Kapsam |
|---|---|---|
| 1. Kurulum ve temel | 1–2 | Turborepo monorepo, Next.js web, NestJS API (`/api/v1`), Drizzle + Supabase, Better Auth; şema ve seed (il, ilçe, tür, ırk); header, megamenü, footer |
| 2. İlanlar | 3–5 | Çok adımlı ilan formu, görsel yükleme, filtreli listeleme, detay sayfası; favoriler, benzer ilanlar, paylaşım görseli |
| 3. Etkileşim | 6–7 | Mesajlaşma (REST + WebSocket), ilan yorumları, şikayet; Hesabım paneli: profil, ilanlarım, mesajlar, favoriler |
| 4. Topluluk ve içerik | 8–9 | Kategorili soru sorma, cevaplar, en iyi cevap, benzer konular; blog ve haberler: liste, detay, Tiptap editörü |
| 5. Admin paneli | 10–11 | İlan onay kuyruğu; kullanıcı, içerik, kategori ve kurum başvurusu yönetimi; dashboard, raporlar, CSV, denetim kaydı |
| 6. Test ve yayın | 12 | Playwright akış testleri, SEO (sitemap, metadata), KVKK sayfaları; performans ve erişilebilirlik kontrolü, Vercel production |

**Sonraki sürümler:** v1.1 klinik dizini, barınak, mutlu sonlar, PWA, YZ ile ilan · v1.2 kayıp ilanı bildirimi, kayıtlı arama, harita görünümü · v2 mobil uygulama (Expo), başvuru, sözleşme

Her aşama sonunda çalışan bir sürüm preview ortamına çıkar; v1.1 ve sonrası Patipetra karşılaştırmasındaki ve genişletme önerilerindeki maddelerden oluşur.

**Alınan kararlar**

- Klinik rolünün yetkileri önerildiği gibi onaylandı.
- Barınaklar klinikle aynı yetkilere sahip ayrı bir rolle temsil edilir: `shelter` (arayüzde "Barınak").
- Telefon numarası varsayılan olarak gizlidir; ilan sahibi isterse gösterir. Gösterilecek numara profildeki ya da ilana özel farklı bir numara olabilir (`listing.contact_phone`); gösterim kapatılınca ilana özel numara saklanmaz.
- Üye olmayanlara telefon numarası (Aralık 2026): "Numarayı göster" bilgisayarda QR kod açar (3 dakika, tek kullanımlık; telefonda Turnstile geçince pencere kendiliğinden kapanır ve numara görünür), telefonda doğrudan Turnstile. İlan sahibi formda kapatabilir (`listing.phone_public`; yeni ilanda açık, özellikten önceki ilanlarda kapalı — numaralar yalnız üyeler için paylaşılmıştı). IP başına günde 30 numara.
- Her ilan yayın öncesi admin onayından geçer.
- Teknolojiler Kasım 2026 itibarıyla son sürümleriyle kullanılır.
- Kapsam dışı: favori karşılaştırma, uyum testi, dijital pet pasaportu.
- Proje mobil uygulamaya hazır kurulur: monorepo ve ayrı bir NestJS API (`/api/v1`); iş kuralları yalnızca API'de.
- Mesajlaşma MVP'de REST + polling ile yapılır (karar, 3. aşama): API Vercel Function olarak çalıştığı için kalıcı WebSocket bağlantısı tutulamaz. Açık konuşma birkaç saniyede bir yeni mesajları sorgular. Anlık iletim (Socket.IO ayrı sunucuda ya da yönetilen servis) ileride eklenebilir. Supabase Realtime kullanılmaz.
- Hesabım menüsünde henüz yapılmamış sayfalar (Sorularım, Kayıtlı aramalar) gizlenir; sayfa yapılınca menüye eklenir.
- Tüm monorepo TypeScript 6 ile derlenir.
- Pati Dostu tamamen bir sosyal sorumluluk projesidir; gelir modeli (öne çıkan ilan, premium, bağış) yoktur. Gerekirse sonraki bir aşamada eklenir.
- İlan formunda ayrı bir başlık alanı var; yaş dört grupla seçilir (Yavru 0–6 ay, Genç 6 ay–2 yaş, Yetişkin 2–7 yaş, Yaşlı 7+).
- Kayıp ve bulunan ilanlarında tarih otomatik oluşur; son görüldüğü/bulunduğu konum alanları eklenir.
- Barınaklar header menüsünde yer almaz, footer'da kalır.
- İletişim: iletisim@patidostu.org; sosyal medya: @pati\_dostu (uygunluğa göre değişebilir).
- İlan vermenin iki yolu var: YZ'siz form ve yapay zekâ ile (önce tek fotoğraf, API cevabından sonra form). Yapay zekâ ile ilan verme v1.1'de gelir; "Yapay zekâ hata yapabilir" uyarısı gösterilir, kullanıcı başına günlük 5 kullanım sınırı uygulanır.
- Yorumlar, topluluk konuları ve cevaplar admin onayı beklemez: otomatik içerik filtresinden (yasaklı kelimeler, telefon, e-posta, bağlantı, IBAN, fiyat ifadesi) geçen içerik hemen yayınlanır, takılan içerik gönderilemez ve kullanıcıya nedeni gösterilir.
- Düzenlenen ilan, değişiklik ne kadar küçük olursa olsun yeniden admin onayına gider.
- Klinik 48 saat içinde yanıtlamazsa randevu talebi "yanıtsız" olarak kapanır.
- Paylaşım görseli için 6 şablon var (Klasik, Polaroid, Afiş, Minimal, Turuncu, Karakter); kullanıcı seçer, kayıp/bulunan ilanlarında Afiş varsayılan gelir. Görselde telefon numarası yer almaz. Pencere ilan detayındaki "Paylaş"tan açılır ve herkes kullanabilir (3. aşamada "İlanlarım"dan da). Karakter şablonu ilanın mevcut özelliklerini (aşılı, kısır, mikroçipli, çocuk dostu) gösterir; ayrı karakter alanı yok. Görseller depolanmaz, istek anında üretilip önbelleğe alınır; ilan detayının Open Graph görseli de budur.
- İçerik filtresinde yalnızca "engelle" vardır; şüpheli içeriği admin'e düşüren bir seçenek yoktur.
- Kurum kampanyaları v1.1'de yayına alınır. MVP'de kodlanır ama `campaigns` özellik bayrağı kapalı kalır: Kurum paneli menüsündeki "Kampanyalar", klinik profilindeki kampanya kutusu ve randevu formundaki kampanya seçimi görünmez.
- E-posta servisi Resend (doğrulama, şifre sıfırlama, bildirim e-postaları).
- Geliştirmede veritabanı ve dosya depolama yerelde çalışır; yayına alırken Supabase'e, uygulamalar Vercel'e geçer. Bağlantı bilgileri yalnızca `.env` dosyalarındadır.
- Supabase yalnızca yönetilen PostgreSQL olarak kullanılır; Supabase Auth, Storage ve Realtime kullanılmaz. Geliştirmede bilgisayardaki yerel PostgreSQL 17 kullanılır, Supabase CLI gerekmez.
- Çevrilebilir sözlük adları (tür, ırk; ileride kategori) veritabanında `{ tr, en }` biçiminde jsonb tutulur; Türkçe zorunlu, çevirisi olmayan dilde Türkçe gösterilir. API `?locale=` ile tek dilde döndürür. İl/ilçe adları özel isimdir, çevrilmez.
- İlan taslakları sunucuda tutulur (`draft`): kullanıcı başka cihazdan devam eder ve "İlanlarım"da görür; taslakta yalnızca ilan türü zorunludur, diğer zorunlu alanlar "Onaya gönder"de denetlenir.
- İlanı onaya göndermek için en az 1 fotoğraf zorunludur (en fazla 5).
- Şifre değiştiğinde (sıfırlama veya değiştirme) kullanıcının tüm oturumları otomatik kapanır; "Yeni şifre belirle" ekranındaki "Diğer tüm cihazlardaki oturumlarımı kapat" onay kutusu kaldırıldı, yerine bunu bildiren bir not gösterilir.
- Site çok dilli kurulur (next-intl): varsayılan Türkçe, ikinci dil İngilizce. Yayına yalnızca Türkçe ile çıkılır; İngilizce kodda hazırdır ve `NEXT_PUBLIC_LOCALES` ile açılır. Türkçe adresler öneksiz (`/ilanlar`), İngilizce `/en` önekli ve çevrilmiş (`/en/listings`). Tarayıcı diline göre otomatik yönlendirme yapılmaz; dil, dil seçiciyle değişir. API hata kodu döndürür, metni istemci çevirir; e-postalar kullanıcının diline (`user.locale`) göre gönderilir. Kullanıcı içeriği (ilan, yorum, konu) çevrilmez.
- Geliştirme sırasında sayfalar demo içerikle doldurulur (`pnpm db:demo`): gerçek hayvan fotoğrafları (Wikimedia Commons, serbest lisanslı) ve hayali ilan/kullanıcılar. Demo içerik yayından önce `pnpm db:demo:clear` ile silinir; yayın veritabanına yazılmaz.
- Profil ve ayarlar (3. aşama): hesap silme anında kapatır ve anonimleştirir (ilanlar yayından kalkar; ad, e-posta, telefon, fotoğraf silinir; aynı e-postayla yeniden kayıt olunabilir). Bildirim tercihleri Profil ve ayarlar'da konu × kanal tablosudur (site içi / e-posta). KVKK veri kopyası MVP sonunda, SMS ile telefon doğrulama sağlayıcı seçilince yapılır. "Hakkımda" metni ilan metniyle aynı içerik filtresi kurallarından geçer. "Yeni ilanlarda telefonumu varsayılan olarak göster" tercihi ilan formundaki "Telefonumu ilanda göster"in başlangıç değeridir.
- Bildirimler (3. aşama): konular "İlan onay / red sonucu" (onaylandı, reddedildi, düzeltme istendi — varsayılan site içi + e-posta) ve "Favori ilanımın durumu" (favorideki ilan sahiplendirildi / kavuştu / kaldırıldı — varsayılan yalnız site içi; ilan sahibine gitmez). Yeni mesaj, sorularıma cevap ve kayıtlı arama konuları o özelliklerle eklenir. E-posta yalnız e-postası doğrulanmış kullanıcıya, `user.locale` dilinde gider; gönderim hatası işlemi durdurmaz. Okunmamış sayısı polling ile (dakikada bir, sekme görünürken). Bildirim metni saklanmaz; tür + veri saklanır, metni arayüz kullanıcının dilinde üretir.
- Mesajlaşma (3. aşama): "Yeni mesaj" bildirimi (site içi + e-posta, tercihten kapatılabilir) konuşma başına bir kez gider: konuşmada okunmamış mesaj yokken gelen ilk mesajda; alıcı okuyana kadar aynı konuşmadan yenisi gitmez. Arayüzde yalnız "Okundu" bilgisi var; "çevrimiçi" ve "yazıyor…" gerçek zamanlı iletim (WebSocket) gelince eklenir. Özel mesajlarda içerik filtresi yalnız yasaklı kelimeleri ve IBAN/fiyat ifadelerini engeller (satış yasağı); telefon ve e-posta paylaşımı serbesttir. Yeni konuşma yalnız yayındaki ilanda başlar, ilan sonradan kapansa da konuşma sürer; kendi ilanına ve hesabını kapatmış kişiye mesaj yazılamaz; e-postası doğrulanmamış kullanıcı yazamaz. İstek sınırı: dakikada 30 mesaj, saatte 20 yeni konuşma.
- Mesajlar arayüzü (3. aşama): mobilde (tasarımı yok) önce konuşma listesi, seçilen konuşma tam ekran açılır (geri oku listeye döner). İlan detayındaki "Mesaj gönder" Mesajlar sayfasını o ilanla açar: konuşma varsa o, yoksa ilk mesaj taslağı; ilk mesajla konuşma oluşur. Panel özetinde "Toplam görüntülenme" kartının yerini "Okunmamış mesaj" aldı (tasarım), altına "Son mesajlar" eklendi. Demo konuşmalar yerelde `DEMO_INBOX_EMAIL` hesabına eklenir.
- İlan yorumları (3. aşama): düz liste (cevap yok; ilan sahibinin yorumu "İlan sahibi" rozetiyle). Yorumu yazan, ilan sahibi ve admin silebilir. İlan sahibine "İlanıma yorum" bildirimi gider (varsayılan site içi; e-posta tercihten açılır). Yorumlar yalnız yayındaki ilanda görünür ve yazılır; hesap silinince kişinin yorumları da gizlenir.
- Şikayet (3. aşama): hazır nedenler (hedefe göre) + isteğe bağlı açıklama ("Diğer"de zorunlu). Şikayet edilen içerik otomatik gizlenmez; admin karar verir. Yeni şikayette admin'lere site içi bildirim gider (e-posta kapalı). Kullanıcı şikayeti Mesajlar'daki konuşma başlığından yapılır (engelleme v1.1). Aynı kişi aynı içeriği açık şikayeti varken tekrar şikayet edemez; kendi içeriğini şikayet edemez.
- Topluluk ve içerik (4. aşama): konuya en fazla 3 fotoğraf, konu takibi ve cevap bildirimi, isteğe bağlı hayvan türü bu aşamada; etiketler ve "Yanıtla"/@bahsetme v1.1'e kaldı. Konu ve cevap metinlerinde yalnız kalın, italik ve liste biçimi vardır (bağlantı yok). Blog/haber editörü (Tiptap) bu aşamada admin için tek sayfa olarak yapılır, 5. aşamada admin paneline taşınır; klinik ve barınakların yazı önermesi sonraya kaldı.
- Topluluk API'si (4. aşama): soru sahibine yeni cevap bildirimi her durumda gider, takip edenlere de gider (varsayılan site içi; e-posta tercihten). Soru sahibi konusunu otomatik takip eder. Kendi cevabı "Faydalı" işaretlenemez. Hesap silindiğinde topluluk konu ve cevapları kalır, yazar "Silinmiş kullanıcı" görünür (başkalarının cevapları kaybolmasın).
- Topluluk adresleri: kategori `/topluluk/[kategori]`, konu `/topluluk/[kategori]/[konu]` (konu sayfası mobilde ayrı düzen kullandığı için). Toplulukta bireysel üyelerin adı "Ad S." biçiminde, kurum hesaplarının adı tam gösterilir (tasarım).
- Blog ve haberler (4. aşama): yazı yayın durumundaysa ya da planlı yayın saati geldiyse görünür (ayrı zamanlanmış iş yok). Haberin bölgesi ülkeye göre: `TR` Türkiye, diğerleri (ve ülkesi boş olan) Dünya; haberde kategori "tür"dür. Etiketler yalnız gösterilir (etiket sayfası yok). "Haftalık bülten" kutusunda e-posta alanı yok: üye tek tıkla abone olur (`marketingOptIn`, Ayarlar'daki bülten tercihi), misafire kayıt / giriş bağlantısı; ayrı bülten aboneliği (`/newsletter/*`) v1.1'de.
- Blog/haber editörü (4. aşama): otomatik kayıt yalnız taslakta (yayındaki ya da planlı yazı ana eylemle kaydedilir, kaydedilmemiş değişiklikte çıkış uyarısı). Admin sayfaları şimdilik sade bir üst çubukla (`/admin/yazilar`); koyu sol menülü panel 5. aşamada. Yazıların okunma sayısı tutulur (admin listesinde "Okunma"). Yayındaki yazının adresi başlıkla değişmez; elle değiştirilebilir (uyarıyla). İçerikteki görsele alternatif metin zorunlu.
- Anasayfa (4. aşama): "Topluluktan sorular" en yeni 3 konuyu, "Blogdan son yazılar" en yeni 3 blog yazısını (öne çıkan dahil) gösterir.
- Admin paneli (5. aşama): kapsam Dashboard, İlan onayı, İlanlar, Kullanıcılar, Kurum başvuruları (kullanıcı başvuru formu dahil; kurum paneli ve klinik dizini v1.1), Topluluk, Şikayetler, Blog/Haberler, Sözlük (içerik filtreleri ve red gerekçeleri dahil), Raporlar + CSV. Denetim kaydı sayfası şimdilik yok (kayıtlar tutulur). İlan onayındaki otomatik kontroller basit (yeni üye, yasaklı kelime/fiyat, benzer başlık, kurum hesabı); görsel benzerliği ve YZ moderasyonu v1.1. Üst çubukta genel arama (ilan no, kullanıcı, e-posta) var. Menüde yalnız yapılmış sayfalar görünür.
- İlan onayı (5. aşama): red için hazır gerekçeler (`rejection_reason`, Sözlük › Red gerekçeleri) + isteğe bağlı not; düzeltme isteğinde not zorunlu, düzeltilecek bölümler isteğe bağlı. Karardan sonra kuyruktaki sonraki ilan açılır; kısayollar A / R / J / K.
- Admin › İlanlar (5. aşama): taslaklar gösterilmez. "Yayından kaldır" yayındaki ilanı kapatır (gerekçe istenmez, sahibi yeniden yayına alamaz, sahibine ve favorileyenlere bildirim). "Sil" hazır gerekçe + not ister; sahibine gerekçeli bildirim ve e-posta gider.
- Şikayetler (5. aşama): aynı içeriğe gelen şikayetler tek dosyada toplanır; sekmeler Açık / Sonuçlanan ("İncelemede" yok). İşlemler: içeriği kaldır, kullanıcıyı uyar (hazır metin + neden; site içi + e-posta, kapatılamaz), hesabı askıya al (7 gün / 30 gün / kalıcı; oturumlar kapanır); en az biri seçilir ya da şikayet asılsız sayılır. Şikayet edenlere sonuç yalnız site içinde bildirilir; kimin şikayet ettiği gösterilmez. Admin hesabına yaptırım uygulanmaz.
- Kullanıcılar (5. aşama): admin rolü yalnız Üye ↔ Admin arasında değiştirir; klinik / barınak rolü kurum başvurusunun onayıyla gelir. Admin kendi rolünü değiştiremez, son admin düşürülemez, askıdaki hesap admin yapılamaz. Satırdan yan panelde ayrıntı açılır; CSV dışa aktarma geçerli süzgeçlerle (UTF-8, noktalı virgül ayraçlı). Üst çubuktaki genel arama ilan numarasını İlanlar'da, diğerlerini Kullanıcılar'da arar.
- Sözlük (5. aşama): kayıtların adres parçası (slug) oluşturulurken belirlenir ve sonra değişmez (bağlantılar ve süzgeç adresleri kırılmasın). Kullanımda olan tür, ırk, kategori ya da ilçe silinemez; ırk ve red gerekçesi pasife alınır (pasif ırk yeni ilan formunda, pasif gerekçe ilan onayında görünmez). "Melez / Bilinmiyor" her türde sabittir. 81 il sabittir; ilçe eklenebilir, adı düzeltilebilir. Irkların sırası ilan formundaki sırayı belirler. İçerik filtresi istatistiğinde yalnız engellenen içerik sayılır; kurala takılınca gösterilen mesajlar çeviri dosyalarında kalır.
- Topluluk yönetimi (5. aşama): admin konu ya da cevabı hazır gerekçeyle (uygunsuz, spam, satış, yanlış bilgi, diğer) ve isteğe bağlı notla siler; yazara site içi bildirim ve e-posta gider. Admin konuyu başka kategoriye taşıyabilir (eski adres yönlenir), kilitleyebilir (yeni cevap yazılamaz) ve sabitleyebilir (topluluk listesinde "En yeni" sıralamada, arama yokken en üstte). Silinen içerik admin panelinde salt okunur görünür; geri alma yok.
- Kurum başvurusu (5. aşama): konum/harita alanı yok (dizinle birlikte v1.1); kurum için "Yetkili kişi" ayrıca saklanır (`organization.contact_name`). Hizmet listeleri türe göre sabit (klinik: aşı, kısırlaştırma, acil 7/24, ameliyat, diş bakımı, laboratuvar, mikroçip; barınak: sahiplendirme, geçici yuva, kurtarma, tedavi, kısırlaştırma, gönüllülük). Reddedilen başvuru gerekçeyle bildirilir ve kullanıcı bilgileri düzeltip yeniden gönderebilir (admin önceki gerekçeyi görür). Onaylanan kurum hesapları (klinik / barınak) şimdilik üye menüsünü kullanır; hesap türü "Doğrulanmış" rozetiyle gösterilir — kurum paneli v1.1. Sonuç bildirimleri sabit kanallıdır (site içi + e-posta).
- Admin Dashboard ve Raporlar (5. aşama 9. adım): aralık seçimi Bugün / 7 / 14 / 30 gün / Özel (Dashboard varsayılanı 14, Raporlar 30 gün; en fazla 366 gün; İstanbul takvimi). "Sahiplendirildi" yalnız sahiplendirme ve geçici yuva ilanlarını sayar; kayıp/bulunanda "Kavuştu" ayrı gösterilir. "En çok aranan ırk/şehir" için arama kaydı tutulmaz (v1.1); yerine şehirlere göre aktif ilan. Raporlar sayfası özet tablolar + CSV (her tablo, özet ve ham ilan listesi); denetim kaydı sayfası yok.
- Oturum süresi 1 gündür ve kayan sürelidir: site kullanıldıkça oturum saatte en fazla bir kez yeniden 1 güne uzar; 1 gün hiç kullanılmayan oturum düşer (Better Auth `session.expiresIn` 1 gün, `updateAge` 1 saat — `apps/api/src/auth/auth.ts`). "Beni hatırla" işaretsizse çerez tarayıcı kapanınca silinir. Şifre değişince diğer cihazlardaki, şifre sıfırlanınca / hesap askıya alınınca ya da kapatılınca tüm oturumlar kapanır.
- Test ve yayın (6. aşama) sırası: genel sayfalar → SEO → Playwright akış testleri → performans + erişilebilirlik → yayın hazırlığı. Yasal metinler (KVKK, gizlilik, çerez, kullanım şartları, kurumsal üyelik şartları) proje işleyişine göre taslak olarak yazılır; yayından önce hukuki inceleme gerekir, veri sorumlusu bilgileri gibi eksikler `[…]` ile işaretlidir. Sitede yalnız zorunlu çerez (oturum, dil) kullanıldığı için çerez onay penceresi yoktur. Veteriner ve barınak dizini v1.1'e kadar "Çok yakında" sayfasıdır. İletişim formu mesajı e-postayla iletir ve admin panelinde de listelenir.
- SEO (6. aşama 2): olmayan ilan / konu / yazı / kategori adresleri yumuşak 404'tür (200 + noindex, canonical yok) — sayfa geçişleri anında kalır, Google bu sayfaları dizine almaz. Sitemap yalnız gerçekten var olan herkese açık sayfaları listeler (ilanlar dahil). `NEXT_PUBLIC_SITE_ENV=production` olmayan ortamlar (Vercel preview, yerel) arama motorlarına kapalıdır. Yapılandırılmış veri: Organization + WebSite araması, yol izleri, BlogPosting / NewsArticle, topluluk konularında QAPage; ilanlara ürün şeması verilmez (satış yok).
- Uçtan uca testler (6. aşama 3): Playwright, `apps/web/e2e`; ayrı yerel test veritabanı (`patidostu_e2e` — sözlük korunur, diğer tablolar her koşuda boşaltılır), testler kendi sunucularını ayrı portlarda başlatır, Docker (Mailpit + RustFS) gerekir. Dört akış: üyelik ve ilan döngüsü, etkileşim, topluluk ve içerik, genel sayfalar ve admin. CI'a eklenmesi yayın hazırlığında.
- Performans ve erişilebilirlik (6. aşama 4): her sayfa axe-core ile WCAG 2.1 AA'ya göre masaüstü ve mobilde taranır (`e2e/a11y.spec.ts`; ciddi / kritik ihlal olmamalı). Fotoğraflar yüklenirken API küçük WebP kopyalar üretir (480 px kartlar, 1080 px detay; orijinal JPEG yalnız paylaşım görseli için) — istek başına görsel dönüştürme hizmeti (Vercel / Cloudflare) kullanılmaz; eski görseller için `pnpm db:images`. Kalıcı görseller bir yıllık değişmez önbellekle yazılır. Sunucu verisini bekleyen formlar yedek form + gerçek form düzeniyle değil tek formla çizilir (sayfa yüklenirken yazılanlar silinmesin).
- Yayın hazırlığı (6. aşama 5): kurulum `docs/yayin-rehberi.md`'de. Alan adı DNS'i Cloudflare'de (R2 özel alan adı için); web `patidostu.org`, API `api.patidostu.org` (iki Vercel projesi, oturum çerezi `.patidostu.org`), fotoğraflar `cdn.patidostu.org`. Bölge Frankfurt (Vercel `fra1`, Supabase, Upstash; R2 EEUR). Supabase'in Data API'si kapatılır (yalnız veritabanı). Web derlemesi API'ye bağımlı değildir. Uçtan uca testler GitHub Actions'ta her push ve PR'da çalışır. İlk admin `pnpm db:make-admin` ile atanır; sonrakiler panelden.
- Sayfa kabı 1320 px'tir (`--container-site`, iç boşluk dahil; masaüstünde içerik 1272 px). Tasarım görselleri 1200 px içerikle çizildi; genişlikte görseller değil bu karar geçerlidir.
- Favoriler sayfası (`/hesabim/favoriler`) 2. aşamada yapılır; Hesabım sol menüsü 3. aşamada eklenir. Favorideki ilan sahiplendirilir ya da kapatılırsa listede "artık yayında değil" notuyla soluk ve bağlantısız kalır (kalple çıkarılabilir); silinen ilan listeden düşer. Onay bekleyen / düzeltme istenen / reddedilen ilan favorilerde gösterilmez (onaylanmamış içerik görünmesin); yeniden yayına girince geri gelir.
- Dosyalar (ilan fotoğrafları, avatar, blog kapakları) Cloudflare R2'de tutulur; S3 API'siyle erişildiği için sağlayıcı değiştirilebilir. Geliştirmede docker-compose'daki RustFS (S3 uyumlu) kullanılır.
- İstek sınırları (yayın hazırlığı): giriş 5 dakikada 20, kayıt 10 dakikada 10, şifre sıfırlama ve doğrulama e-postası 10 dakikada 5 (IP başına; mobil operatörlerde IP paylaşıldığı için geniş tutuldu, IP'nin yalnız özeti saklanır); fotoğraf yükleme saatte 100, yeni ilan saatte 20, kurum başvurusu saatte 5 (kullanıcı başına). Kimlik uçlarının dokümanı yayında kapalıdır. İçerik filtresi `patidostu.org` bağlantılarına izin verir; alt alan adları ve benzer adresler engellenir.
- İçerik ajanı: Claude'un zamanlanmış bulut görevi günde 3 kez (10.00, 14.00, 16.00) blog / haber taslağı hazırlar; yayınlayan her zaman admin'dir ve yazının yazarı olarak onun adı görünür. Yapay zekâ notu eklenmez. Kapaklar Wikimedia Commons'tan, fotoğrafçı ve lisans yazıda gösterilir. Konu listesini kullanıcı belirler (`docs/icerik-ajani.md`). Kapak görselleri yalnız Wikimedia Commons'tan (gerçek, serbest lisanslı fotoğraf); yapay zekâ ile görsel üretilmez (karar). Uygun fotoğraf yoksa yazı kapaksız gelir, admin isterse elle ekler. Yazılar arama motorları ve yapay zekâ yanıtları için düzenlenir (karar, SEO / GEO denetimi): ilk paragraf 2–3 cümlelik doğrudan cevap, doğal yerde soru biçimli ara başlık, blogda sonda "Sık sorulanlar", kaynaklar metin içi bağlantıyla.
- Tür / şehir adresleri (Aralık 2026): `/kedi-sahiplendirme`, `/izmir-sahiplendirme`, `/izmir-kedi-sahiplendirme` (kökte); ırk seçilince sonuna eklenir: `/kedi-sahiplendirme/tekir`, `/izmir-kedi-sahiplendirme/tekir`. İlan detayı da türün altındadır: `/kedi-sahiplendirme/{slug}-{ilanNo}` (kayıp / bulunan dahil; ırk sayfasından sondaki ilan numarasıyla ayrılır); `/ilan/{slug}-{ilanNo}` e-posta, bildirim ve QR için kısa kalıcı bağlantı olarak kalır, 308 ile yönlenir. Bu sayfalar tip seçilmemişse sahiplendirme + geçici yuva ilanlarını gösterir; kayıp / bulunan aynı adreste `?tip=` ile açılır (`/izmir-kedi-sahiplendirme?tip=kayip`). Eski `/ilanlar/kedi/izmir` ve `/ilanlar?sehir=izmir` adresleri kalıcı (308) yönlenir.
- SEO / GEO (yayın öncesi denetim): `/llms.txt` (yapay zekâ araçları için site özeti), SSS'de FAQPage, ilan detayında ItemPage (ürün / teklif şeması kullanılmaz — satış yok), yazılarda `dateModified`, PNG logo. Sosyal hesap bağlantıları (`sameAs`) hesaplar açılınca güncellenecek.
