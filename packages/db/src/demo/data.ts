/**
 * Demo (sahte) içerik: geliştirme ve tasarım kontrolü için. Yayından önce `pnpm db:demo:clear` ile silinir.
 * Tüm demo kullanıcıların e-postası DEMO_EMAIL_DOMAIN ile biter; silme bu işarete göre yapılır.
 * Metinler gerçekçi ama hayalidir; telefon/fiyat içermez (içerik filtresi kurallarına uygun).
 */

/** Demo kullanıcıların e-posta alanı (.test gerçek bir alan adı olamaz; gerçek veriyle karışmaz). */
export const DEMO_EMAIL_DOMAIN = "demo.pati-dostu.test"

type Role = "user" | "clinic" | "shelter" | "admin"

export type DemoUser = { key: string; name: string; role: Role; phone: string | null }

export const demoUsers: DemoUser[] = [
  { key: "zeynep", name: "Zeynep Demir", role: "user", phone: "+905321234547" },
  { key: "mert", name: "Mert Yılmaz", role: "user", phone: "+905441112233" },
  { key: "elif", name: "Elif Kaya", role: "user", phone: "+905059876543" },
  { key: "can", name: "Can Öztürk", role: "user", phone: null },
  { key: "barinak", name: "Patiler Barınağı", role: "shelter", phone: "+905301002030" },
  { key: "klinik", name: "Can Dostlar Veteriner Kliniği", role: "clinic", phone: "+905367778899" },
  // Kurum başvurusu bekleyen üyeler (Admin › Kurum başvuruları).
  { key: "cigli", name: "Deniz Arslan", role: "user", phone: "+905332224455" },
  { key: "buca", name: "Dr. Selin Aydın", role: "user", phone: "+905426667788" },
  { key: "patievi", name: "Burak Şahin", role: "user", phone: null },
  // Blog ve haber yazılarının yazarı (giriş yapılamaz; yalnız içerik sahibi).
  { key: "editor", name: "Pati Dostu Editör", role: "admin", phone: null },
]

type Species = "kedi" | "kopek" | "kus" | "tavsan"
type ListingType = "adoption" | "foster" | "lost" | "found"
type Age = "puppy" | "young" | "adult" | "senior"
type Size = "small" | "medium" | "large"
type Source = "foster_home" | "street" | "shelter" | "clinic"

export type DemoListing = {
  key: string
  species: Species
  /** Irkın Türkçe adı (seed'deki gibi); null = "Melez / Bilinmiyor". */
  breed: string | null
  /** Wikimedia Commons araması (İngilizce; ırka uygun fotoğraf için). */
  query: string
  photos: number
  type: ListingType
  title: string
  name: string | null
  gender: "male" | "female" | "unknown"
  age: Age
  size: Size
  vaccinated?: boolean
  neutered?: boolean
  microchipped?: boolean
  childFriendly?: boolean
  source?: Source
  city: string
  district: string
  owner: string
  showPhone?: boolean
  /** İlana özel telefon (E.164); yoksa sahibinin profilindeki numara gösterilir. */
  contactPhone?: string
  /** Kaç gün önce yayınlandı (sıralama ve "en yeni" için). */
  daysAgo: number
  status?: "active" | "adopted" | "closed"
  /** Kayıp/bulunan: son görüldüğü / bulunduğu yer. */
  lastSeen?: string
  /** Hayvana özgü 1–2 cümle; açıklamanın gövdesi. */
  about: string
}

export const demoListings: DemoListing[] = [
  // --- Kedi -----------------------------------------------------------------------------------------------------
  {
    key: "luna",
    species: "kedi",
    breed: "Tekir",
    query: "tabby kitten",
    photos: 3,
    type: "adoption",
    title: "Luna – 2 aylık tekir yavru",
    name: "Luna",
    gender: "female",
    age: "puppy",
    size: "small",
    vaccinated: true,
    microchipped: true,
    childFriendly: true,
    source: "foster_home",
    city: "izmir",
    district: "Bornova",
    owner: "zeynep",
    showPhone: true,
    daysAgo: 0,
    about:
      "Luna'yı iki hafta önce sitenin bahçesinde annesiz bulduk. Mamasını kendisi yiyor, kum kabını kullanıyor; oyuncu ve insan seven bir yavru.",
  },
  {
    key: "pamuk",
    species: "kedi",
    breed: "Van Kedisi",
    query: "odd-eyed white cat",
    photos: 2,
    type: "lost",
    title: "Pamuk – beyaz Van kedisi kayıp",
    name: "Pamuk",
    gender: "female",
    age: "adult",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    city: "istanbul",
    district: "Kadıköy",
    owner: "mert",
    showPhone: true,
    contactPhone: "+905550000199",
    daysAgo: 1,
    lastSeen: "Moda sahili, çay bahçesinin arkası",
    about:
      "Bir gözü mavi bir gözü sarı, boynunda kırmızı tasma var. İnsanlardan çekinir; görürseniz lütfen yaklaşmadan haber verin.",
  },
  {
    key: "minnos",
    species: "kedi",
    breed: null,
    query: "kitten",
    photos: 2,
    type: "foster",
    title: "Minnoş – 3 aylık yavruya geçici yuva",
    name: "Minnoş",
    gender: "female",
    age: "puppy",
    size: "small",
    vaccinated: true,
    source: "street",
    city: "ankara",
    district: "Çankaya",
    owner: "elif",
    daysAgo: 1,
    about:
      "Minnoş göz enfeksiyonundan yeni iyileşti; kalıcı yuva bulunana kadar bir ay kadar sakin bir eve ihtiyacı var. Mama ve kum desteğini biz sağlıyoruz.",
  },
  {
    key: "duman",
    species: "kedi",
    breed: "British Shorthair",
    query: "British Shorthair cat",
    photos: 2,
    type: "adoption",
    title: "Duman – 1 yaşında British Shorthair",
    name: "Duman",
    gender: "male",
    age: "young",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "shelter",
    city: "istanbul",
    district: "Beşiktaş",
    owner: "barinak",
    daysAgo: 2,
    about:
      "Duman sahibi yurt dışına taşınınca barınağımıza geldi. Sakin, kucak seven bir kedi; apartman hayatına alışkın.",
  },
  {
    key: "tarcin",
    species: "kedi",
    breed: null,
    query: "orange tabby cat",
    photos: 2,
    type: "adoption",
    title: "Tarçın – 3 yaşında sarman erkek",
    name: "Tarçın",
    gender: "male",
    age: "adult",
    size: "medium",
    vaccinated: true,
    neutered: true,
    childFriendly: true,
    source: "foster_home",
    city: "izmir",
    district: "Karşıyaka",
    owner: "zeynep",
    daysAgo: 3,
    about:
      "Tarçın çocuklarla büyüdü, çok sabırlı ve uysal. Diğer kedilerle de anlaşıyor; tek beklentisi pencere kenarında güneşlenmek.",
  },
  {
    key: "boncuk",
    species: "kedi",
    breed: "Siyam Kedisi",
    query: "Siamese cat",
    photos: 2,
    type: "adoption",
    title: "Boncuk – 1 yaşında Siyam kedisi",
    name: "Boncuk",
    gender: "female",
    age: "young",
    size: "small",
    vaccinated: true,
    neutered: true,
    source: "foster_home",
    city: "antalya",
    district: "Muratpaşa",
    owner: "can",
    daysAgo: 3,
    about:
      "Boncuk konuşkan ve meraklı; evin her köşesini sizinle birlikte gezer. Gün boyu yalnız kalmayacağı bir yuva arıyoruz.",
  },
  {
    key: "komur",
    species: "kedi",
    breed: null,
    query: "black kitten",
    photos: 1,
    type: "adoption",
    title: "Kömür – 2 aylık siyah yavru",
    name: "Kömür",
    gender: "male",
    age: "puppy",
    size: "small",
    vaccinated: true,
    source: "clinic",
    city: "bursa",
    district: "Nilüfer",
    owner: "klinik",
    daysAgo: 4,
    about:
      "Kömür kliniğimize kardeşleriyle birlikte getirildi; kardeşleri yuvalandı, sıra onda. İlk aşıları yapıldı, sağlık kontrolü temiz.",
  },
  {
    key: "zeytin",
    species: "kedi",
    breed: null,
    query: "senior cat",
    photos: 2,
    type: "adoption",
    title: "Zeytin – 9 yaşında sakin bir dişi",
    name: "Zeytin",
    gender: "female",
    age: "senior",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "shelter",
    city: "istanbul",
    district: "Üsküdar",
    owner: "barinak",
    daysAgo: 5,
    about:
      "Zeytin'in sahibi vefat etti; yaşlı ama sağlıklı ve çok sevecen. Huzurlu bir evde emekliliğini geçirmek istiyor.",
  },
  {
    key: "findik",
    species: "kedi",
    breed: "Tekir",
    query: "tabby cat outdoor",
    photos: 1,
    type: "found",
    title: "Tekir erkek kedi bulundu – Keçiören",
    name: null,
    gender: "male",
    age: "young",
    size: "medium",
    city: "ankara",
    district: "Keçiören",
    owner: "elif",
    daysAgo: 5,
    lastSeen: "Kuşcağız parkı, oyun alanının yanı",
    about:
      "Tasmasız ama çok insancıl, ev kedisi olduğu belli. Şu an bizde misafir; sahibini tanıyan varsa mesaj atsın.",
  },
  {
    key: "seker",
    species: "kedi",
    breed: "Ankara Kedisi",
    query: "Turkish Angora cat",
    photos: 2,
    type: "adoption",
    title: "Şeker – 4 yaşında Ankara kedisi",
    name: "Şeker",
    gender: "female",
    age: "adult",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "foster_home",
    city: "ankara",
    district: "Yenimahalle",
    owner: "elif",
    daysAgo: 6,
    about:
      "Uzun beyaz tüyleri haftada iki kez taranmalı. Sessiz, kibar ve çok temiz bir kedi; ilk kez kedi sahiplenecekler için ideal.",
  },
  {
    key: "mia",
    species: "kedi",
    breed: "Scottish Fold",
    query: "Scottish Fold kitten",
    photos: 2,
    type: "adoption",
    title: "Mia – 1 yaşında Scottish Fold",
    name: "Mia",
    gender: "female",
    age: "young",
    size: "small",
    vaccinated: true,
    neutered: true,
    source: "foster_home",
    city: "istanbul",
    district: "Şişli",
    owner: "mert",
    daysAgo: 7,
    about:
      "Mia'nın kulak ve eklem kontrolleri düzenli yapılıyor. Oyuncu ama sakin; tüy yumağı oyuncağından vazgeçmiyor.",
  },
  {
    key: "pasa",
    species: "kedi",
    breed: null,
    query: "longhair cat",
    photos: 2,
    type: "adoption",
    title: "Paşa – 5 yaşında uzun tüylü erkek",
    name: "Paşa",
    gender: "male",
    age: "adult",
    size: "medium",
    vaccinated: true,
    neutered: true,
    source: "foster_home",
    city: "izmir",
    district: "Konak",
    owner: "zeynep",
    daysAgo: 8,
    about:
      "Paşa adının hakkını veriyor: sakin, ağırbaşlı ve rahatına düşkün. Uzun tüyleri haftada birkaç kez taranmalı.",
  },
  {
    key: "bulut",
    species: "kedi",
    breed: null,
    query: "white kitten",
    photos: 1,
    type: "adoption",
    title: "Bulut – 3 aylık beyaz yavru",
    name: "Bulut",
    gender: "male",
    age: "puppy",
    size: "small",
    vaccinated: true,
    source: "shelter",
    city: "eskisehir",
    district: "Tepebaşı",
    owner: "barinak",
    daysAgo: 9,
    about: "Bulut'un işitme testi yapıldı, sorun yok. Çok enerjik; onunla oynayacak vakti olan bir aile arıyoruz.",
  },
  {
    key: "karamel",
    species: "kedi",
    breed: "Maine Coon",
    query: "Maine Coon cat",
    photos: 2,
    type: "lost",
    title: "Karamel – Maine Coon erkek kayıp",
    name: "Karamel",
    gender: "male",
    age: "young",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    city: "bursa",
    district: "Osmangazi",
    owner: "can",
    showPhone: false,
    daysAgo: 10,
    lastSeen: "Çekirge caddesi, otobüs durağı civarı",
    about:
      "Balkondan kaçtı, kalabalıktan korkar. Mikroçipli; bulan veteriner okutursa bize ulaşır. Görenlerin mesaj atmasını rica ediyoruz.",
  },
  {
    key: "limon",
    species: "kedi",
    breed: null,
    query: "calico kitten",
    photos: 2,
    type: "foster",
    title: "Limon – üç renkli yavruya geçici yuva",
    name: "Limon",
    gender: "female",
    age: "puppy",
    size: "small",
    vaccinated: true,
    source: "street",
    city: "izmir",
    district: "Buca",
    owner: "zeynep",
    daysAgo: 11,
    about:
      "Limon kısırlaştırma için yaşının dolmasını bekliyor; o zamana kadar iki aylık geçici yuva arıyoruz. Masrafları biz karşılıyoruz.",
  },
  {
    key: "gece",
    species: "kedi",
    breed: "Rus Mavisi",
    query: "Russian Blue cat portrait",
    photos: 1,
    type: "adoption",
    title: "Gece – 4 yaşında Rus Mavisi",
    name: "Gece",
    gender: "female",
    age: "adult",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "foster_home",
    city: "antalya",
    district: "Konyaaltı",
    owner: "can",
    daysAgo: 12,
    about:
      "Gece çekingen başlıyor ama güvendiğinde çok bağlanıyor. Sessiz bir ev ve sabırlı bir aile ona en iyi gelecek.",
  },
  {
    key: "tekir",
    species: "kedi",
    breed: "Tekir",
    query: "tabby cat",
    photos: 1,
    type: "adoption",
    title: "Tekir – 2 yaşında uysal erkek",
    name: "Tekir",
    gender: "male",
    age: "young",
    size: "medium",
    vaccinated: true,
    neutered: true,
    source: "shelter",
    city: "istanbul",
    district: "Kadıköy",
    owner: "barinak",
    daysAgo: 20,
    status: "adopted",
    about: "Tekir barınağımızın en uysal sakiniydi; diğer kedilerle ve köpeklerle sorunsuz yaşadı.",
  },
  {
    key: "prenses",
    species: "kedi",
    breed: "Ragdoll",
    query: "Ragdoll cat",
    photos: 2,
    type: "adoption",
    title: "Prenses – 1 yaşında Ragdoll",
    name: "Prenses",
    gender: "female",
    age: "young",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    childFriendly: true,
    source: "foster_home",
    city: "ankara",
    district: "Çankaya",
    owner: "elif",
    daysAgo: 13,
    about:
      "Prenses kucağa alınmayı gerçekten seviyor. Alerji nedeniyle yeni bir yuva arıyoruz; çocuklu evlere uygundur.",
  },

  // --- Köpek ----------------------------------------------------------------------------------------------------
  {
    key: "karabas",
    species: "kopek",
    breed: "Kangal",
    query: "Kangal dog",
    photos: 2,
    type: "adoption",
    title: "Karabaş – 1 yaşında Kangal",
    name: "Karabaş",
    gender: "male",
    age: "young",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "shelter",
    city: "ankara",
    district: "Gölbaşı",
    owner: "barinak",
    daysAgo: 0,
    about: "Karabaş bahçeli bir ev için ideal; apartmana uygun değil. Eğitime yatkın, sakin ve koruyucu bir köpek.",
  },
  {
    key: "max",
    species: "kopek",
    breed: "Golden Retriever",
    query: "Golden Retriever",
    photos: 3,
    type: "adoption",
    title: "Max – 4 yaşında Golden Retriever",
    name: "Max",
    gender: "male",
    age: "adult",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    childFriendly: true,
    source: "foster_home",
    city: "istanbul",
    district: "Sarıyer",
    owner: "mert",
    showPhone: true,
    daysAgo: 1,
    about:
      "Max çocuklarla büyüdü; temel komutları biliyor, tasmayla yürüyüşü çok iyi. Taşınma nedeniyle yuva arıyoruz.",
  },
  {
    key: "comar",
    species: "kopek",
    breed: null,
    query: "mixed breed puppy",
    photos: 2,
    type: "adoption",
    title: "Çomar – 3 aylık melez yavru",
    name: "Çomar",
    gender: "male",
    age: "puppy",
    size: "medium",
    vaccinated: true,
    source: "street",
    city: "izmir",
    district: "Bornova",
    owner: "zeynep",
    daysAgo: 2,
    about:
      "Çomar yağmurlu bir günde inşaat alanında bulundu. Şimdi sağlıklı ve neşeli; orta boy olacağını düşünüyoruz.",
  },
  {
    key: "bal",
    species: "kopek",
    breed: "Labrador Retriever",
    query: "Labrador Retriever",
    photos: 2,
    type: "adoption",
    title: "Bal – 1 yaşında Labrador",
    name: "Bal",
    gender: "female",
    age: "young",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    childFriendly: true,
    source: "foster_home",
    city: "antalya",
    district: "Muratpaşa",
    owner: "can",
    daysAgo: 2,
    about:
      "Bal suyu ve top oyunlarını çok seviyor. Enerjik bir köpek; günde en az iki uzun yürüyüş yapabilecek bir aile arıyoruz.",
  },
  {
    key: "rocky",
    species: "kopek",
    breed: "Alman Çoban Köpeği",
    query: "German Shepherd dog",
    photos: 2,
    type: "lost",
    title: "Rocky – Alman Çoban köpeği kayıp",
    name: "Rocky",
    gender: "male",
    age: "adult",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    city: "bursa",
    district: "Nilüfer",
    owner: "can",
    daysAgo: 3,
    lastSeen: "Görükle, üniversite kampüsünün arka kapısı",
    about: "Siyah-kahverengi, sol kulağı hafif düşük. Adını duyunca gelir; yabancılara karşı çekingen olabilir.",
  },
  {
    key: "lokum",
    species: "kopek",
    breed: "Pomeranian",
    query: "Pomeranian dog",
    photos: 1,
    type: "found",
    title: "Pomeranian dişi köpek bulundu – Ataşehir",
    name: null,
    gender: "female",
    age: "adult",
    size: "small",
    city: "istanbul",
    district: "Ataşehir",
    owner: "mert",
    daysAgo: 4,
    lastSeen: "Ataşehir bulvarı, AVM otoparkı",
    about:
      "Pembe tasmalı, bakımlı ve sağlıklı. Veterinere okuttuk, mikroçipi yok. Sahibi ayırt edici bir özelliğini yazarak mesaj atabilir.",
  },
  {
    key: "sari",
    species: "kopek",
    breed: null,
    query: "old dog",
    photos: 2,
    type: "adoption",
    title: "Sarı – 8 yaşında sakin melez",
    name: "Sarı",
    gender: "male",
    age: "senior",
    size: "medium",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "shelter",
    city: "eskisehir",
    district: "Odunpazarı",
    owner: "barinak",
    daysAgo: 5,
    about: "Sarı yıllarını sokakta geçirdi, artık sıcak bir minder istiyor. Kısa yürüyüşler ve bol sevgi yeterli.",
  },
  {
    key: "badem",
    species: "kopek",
    breed: "Beagle",
    query: "Beagle dog",
    photos: 2,
    type: "foster",
    title: "Badem – Beagle'a 1 aylık geçici yuva",
    name: "Badem",
    gender: "female",
    age: "young",
    size: "medium",
    vaccinated: true,
    neutered: true,
    source: "clinic",
    city: "ankara",
    district: "Çankaya",
    owner: "elif",
    daysAgo: 6,
    about:
      "Badem bacak ameliyatı sonrası dinlenmeli; bir ay boyunca sakin bir ev arıyoruz. Kontroller ve ilaçlar bizden.",
  },
  {
    key: "kar",
    species: "kopek",
    breed: "Samoyed",
    query: "Samoyed puppy",
    photos: 2,
    type: "adoption",
    title: "Kar – 4 aylık Samoyed yavru",
    name: "Kar",
    gender: "female",
    age: "puppy",
    size: "large",
    vaccinated: true,
    source: "clinic",
    city: "istanbul",
    district: "Beşiktaş",
    owner: "klinik",
    daysAgo: 7,
    about:
      "Kar kliniğimize terk edilmiş olarak getirildi. Yoğun tüy bakımı ve serin bir ortam ister; deneyimli bir aile tercih ediyoruz.",
  },
  {
    key: "oscar",
    species: "kopek",
    breed: "Fransız Bulldog",
    query: "French Bulldog",
    photos: 2,
    type: "adoption",
    title: "Oscar – 3 yaşında Fransız Bulldog",
    name: "Oscar",
    gender: "male",
    age: "adult",
    size: "small",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    childFriendly: true,
    source: "foster_home",
    city: "izmir",
    district: "Karşıyaka",
    owner: "zeynep",
    daysAgo: 8,
    about: "Oscar sıcak havalarda yorulur, klimalı bir ev ona iyi gelir. Çok sosyal; misafir gelince kapıda karşılar.",
  },
  {
    key: "zipzip",
    species: "kopek",
    breed: "Jack Russell Terrier",
    query: "Jack Russell Terrier",
    photos: 1,
    type: "adoption",
    title: "Zıpzıp – 2 yaşında Jack Russell",
    name: "Zıpzıp",
    gender: "male",
    age: "young",
    size: "small",
    vaccinated: true,
    neutered: true,
    source: "clinic",
    city: "bursa",
    district: "Osmangazi",
    owner: "klinik",
    daysAgo: 9,
    about: "Adı gibi enerjik; koşmayı, saklambacı ve zeka oyunlarını seviyor. Aktif bir aile için harika bir dost.",
  },
  {
    key: "dost",
    species: "kopek",
    breed: "Akbaş",
    query: "Akbash dog",
    photos: 1,
    type: "adoption",
    title: "Dost – 5 yaşında Akbaş",
    name: "Dost",
    gender: "male",
    age: "adult",
    size: "large",
    vaccinated: true,
    neutered: true,
    microchipped: true,
    source: "shelter",
    city: "ankara",
    district: "Etimesgut",
    owner: "barinak",
    daysAgo: 10,
    about: "Dost bir çiftlikte büyüdü; geniş bahçeli bir eve uygun. Sakin, sadık ve çocuklara karşı çok nazik.",
  },
  {
    key: "toprak",
    species: "kopek",
    breed: "Border Collie",
    query: "Border Collie",
    photos: 1,
    type: "adoption",
    title: "Toprak – 1 yaşında Border Collie",
    name: "Toprak",
    gender: "male",
    age: "young",
    size: "medium",
    vaccinated: true,
    neutered: true,
    source: "foster_home",
    city: "antalya",
    district: "Kepez",
    owner: "can",
    daysAgo: 25,
    status: "adopted",
    about: "Toprak çok zeki; yeni komutları birkaç günde öğreniyor. Bol hareket ve zihinsel uğraş istiyor.",
  },
  {
    key: "fistik",
    species: "kopek",
    breed: null,
    query: "puppy",
    photos: 2,
    type: "found",
    title: "Dişi melez yavru bulundu – Buca",
    name: null,
    gender: "female",
    age: "puppy",
    size: "medium",
    city: "izmir",
    district: "Buca",
    owner: "zeynep",
    daysAgo: 11,
    lastSeen: "Buca Göleti, yürüyüş yolu",
    about: "Yaklaşık üç aylık, çok sevimli bir yavru. Sahibi çıkmazsa sahiplendirme ilanına çevireceğiz.",
  },

  // --- Kuş ------------------------------------------------------------------------------------------------------
  {
    key: "mavis",
    species: "kus",
    breed: "Muhabbet Kuşu",
    query: "budgerigar pet",
    photos: 1,
    type: "adoption",
    title: "Maviş – genç erkek muhabbet kuşu",
    name: "Maviş",
    gender: "male",
    age: "young",
    size: "small",
    source: "foster_home",
    city: "istanbul",
    district: "Kadıköy",
    owner: "mert",
    daysAgo: 2,
    about: "Maviş birkaç kelime söylüyor ve elden yem yiyor. Kafesi ve oyuncaklarıyla birlikte veriyoruz.",
  },
  {
    key: "sultan",
    species: "kus",
    breed: "Sultan Papağanı",
    query: "Nymphicus hollandicus cockatiel",
    photos: 2,
    type: "lost",
    title: "Sultan papağanı kayıp – Çankaya",
    name: "Limon",
    gender: "male",
    age: "adult",
    size: "small",
    city: "ankara",
    district: "Çankaya",
    owner: "elif",
    daysAgo: 4,
    lastSeen: "Kuğulu Park çevresi",
    about:
      "Sarı başlı, turuncu yanaklı; ıslıkla Çanakkale türküsü çalar. Açık pencereden uçtu, yakın ağaçlarda olabilir.",
  },
  {
    key: "limoncu",
    species: "kus",
    breed: "Kanarya",
    query: "domestic canary bird",
    photos: 1,
    type: "adoption",
    title: "Cıvıl – öten erkek kanarya",
    name: "Cıvıl",
    gender: "male",
    age: "young",
    size: "small",
    source: "foster_home",
    city: "izmir",
    district: "Bornova",
    owner: "zeynep",
    daysAgo: 6,
    about: "Cıvıl sabahları çok güzel ötüyor. Yaşlı annemin artık bakamaması nedeniyle yuva arıyoruz.",
  },
  {
    key: "cennet",
    species: "kus",
    breed: "Cennet Papağanı",
    query: "Agapornis lovebird",
    photos: 1,
    type: "foster",
    title: "Cennet papağanı çiftine geçici yuva",
    name: "Pıtır",
    gender: "unknown",
    age: "adult",
    size: "small",
    source: "clinic",
    city: "bursa",
    district: "Nilüfer",
    owner: "klinik",
    daysAgo: 12,
    about: "İki cennet papağanı birlikte kalmalı. Sahipleri tedavi gördüğü için üç haftalık geçici yuva arıyoruz.",
  },

  // --- Tavşan ---------------------------------------------------------------------------------------------------
  {
    key: "pofuduk",
    species: "tavsan",
    breed: "Hollanda Lop",
    query: "Holland Lop rabbit",
    photos: 2,
    type: "adoption",
    title: "Pofuduk – 1 yaşında Hollanda Lop",
    name: "Pofuduk",
    gender: "female",
    age: "young",
    size: "small",
    vaccinated: true,
    neutered: true,
    source: "shelter",
    city: "istanbul",
    district: "Üsküdar",
    owner: "barinak",
    daysAgo: 3,
    about: "Pofuduk ev ortamına alışık, tuvalet eğitimi var. Kablolardan uzak, gezinebileceği güvenli bir alan şart.",
  },
  {
    key: "havuc",
    species: "tavsan",
    breed: "Aslan Baş",
    query: "Lionhead rabbit",
    photos: 1,
    type: "adoption",
    title: "Havuç – 2 yaşında Aslan Baş tavşan",
    name: "Havuç",
    gender: "male",
    age: "young",
    size: "small",
    vaccinated: true,
    neutered: true,
    source: "foster_home",
    city: "antalya",
    district: "Muratpaşa",
    owner: "can",
    daysAgo: 7,
    about: "Havuç meraklı ve sevecen; taze sebze görünce mutluluk zıplaması yapıyor. Düzenli tüy bakımı gerekiyor.",
  },
  {
    key: "kartopu",
    species: "tavsan",
    breed: "Cüce Tavşan (Netherland Dwarf)",
    query: "Netherland Dwarf rabbit",
    photos: 1,
    type: "foster",
    title: "Kartopu – cüce tavşana geçici yuva",
    name: "Kartopu",
    gender: "female",
    age: "young",
    size: "small",
    vaccinated: true,
    source: "foster_home",
    city: "ankara",
    district: "Çankaya",
    owner: "elif",
    daysAgo: 9,
    about:
      "Bayram tatili boyunca on gün bakabilecek, daha önce tavşan beslemiş birini arıyoruz. Saman ve yemi biz getiriyoruz.",
  },
  {
    key: "ponpon",
    species: "tavsan",
    breed: null,
    query: "domestic rabbit",
    photos: 1,
    type: "found",
    title: "Evcil tavşan bulundu – Karşıyaka",
    name: null,
    gender: "unknown",
    age: "adult",
    size: "small",
    city: "izmir",
    district: "Karşıyaka",
    owner: "zeynep",
    daysAgo: 13,
    lastSeen: "Bostanlı sahil parkı",
    about:
      "Parkta çalıların arasında bulduk; ürkek ama sağlıklı. Sahibi tavşanın rengini ve özelliklerini yazarak ulaşabilir.",
  },
]

/** Açıklamanın ilan türüne göre kapanış cümlesi (gövde + bu cümle = açıklama). */
export const closings: Record<ListingType, string> = {
  adoption: "Sahiplenecek kişiden düzenli veteriner kontrolü ve ilk aylarda fotoğrafla haber vermesini rica ediyoruz.",
  foster: "Geçici yuva süresince mama, kum ve veteriner masrafları ilan sahibine aittir.",
  lost: "Gördüyseniz lütfen site içi mesajla haber verin; yaklaşmaya çalışmanız onu ürkütebilir.",
  found: "Sahibi değilseniz lütfen mesaj atmayın; sahibini tanıyorsanız ilanı paylaşabilirsiniz.",
}

/**
 * Elle incelenip reddedilen Commons fotoğrafları (dosya adı): ilana uymuyor (iskelet, heykel, bina, yanlış ırk,
 * bulanık, reklam yazılı…). Betik bunları seçmez; önbellekte varsa silip yerine yenisini indirir.
 */
export const rejectedPhotos = new Set([
  "Golden Retriever dog at MAV-USP.jpg",
  "German Shepherd dog. “Canis lupus familiaris”.jpg",
  "Puppy de Jeff Koons -- 2021 -- Bilbao, España.jpg",
  "The Old Dog Inn - geograph.org.uk - 2815600.jpg",
  "Samoyed-dog.jpg",
  "Cat Sphynx. Kittens. img 11.jpg",
  "Cat playing with a lizard.jpg",
  "June odd-eyed-cat cropped.jpg",
  "Turkish Van Cat 2.jpg",
  "Turkish van.jpg",
  "Melopsittacus undulatus -pet shop-January2009.jpg",
  "Scottish fold cat named Oreo.jpg",
  "Orange tabby cat lying on her back on a futon.jpg",
  "John Jay (Gilbert Stuart portrait).jpg",
  "Obsidian - Maine coon yeux vairons - Odd eyed - Red Eye Effect.jpg",
  "Guangzhou-Kitten-and-bowl-of-rice-0552.jpg",
  "Photograph of a Standard Winter Sports Area Shelter at Parkinstown Area - NARA - 2128343.jpg",
  "Dentist's Chair - Flickr - Thomas James Caldwell.jpg",
  "Sleeping, homeless children - Jacob Riis.jpg",
  "Lindsey Pearlman with foster kittens in 2020.jpg",
  "Stray mom cat gets a veterinary exam at West Point.jpg",
  "Kittens for adoption at Dog Days 2013 (9358355661) (2).jpg",
])

/**
 * Demo konuşma. `starter`: ilana yazan — "inbox" = `.env › DEMO_INBOX_EMAIL`'deki gerçek hesap (Mesajlar sayfası
 * kendi hesabınızda dolu görünsün diye; değişken yoksa yerine "can" yazar), ya da demo kullanıcı anahtarı.
 * Mesajlar eskiden yeniye; `ago` dakika önce (sonraki mesajın `ago`'su daha küçük olmalı). `unread: true` → alıcı henüz okumadı (diğerleri birkaç dakika sonra okundu).
 */
export type DemoConversation = {
  listing: string
  starter: "inbox" | string
  messages: Array<{ from: "starter" | "owner"; ago: number; body: string; unread?: true }>
}

const HOUR = 60
const DAY = 24 * HOUR

export const demoConversations: DemoConversation[] = [
  {
    listing: "luna",
    starter: "inbox",
    messages: [
      { from: "starter", ago: 2 * DAY + 3 * HOUR, body: "Merhaba, Luna hâlâ sahiplendirilmeyi bekliyor mu?" },
      {
        from: "owner",
        ago: 2 * DAY + 2 * HOUR,
        body: "Merhaba, evet bekliyor! Kum ve mama düzeni oturdu, çok oyuncu ve insan seven bir yavru.",
      },
      {
        from: "starter",
        ago: 2 * DAY + HOUR,
        body: "Çok sevindim. Evde başka hayvan yok, daha önce kedi baktım. Hafta sonu görmeye gelebilir miyim?",
      },
      {
        from: "owner",
        ago: 40,
        body: "Tabii, cumartesi öğleden sonra uygun. Aşı kartını da yanımda getiririm, birlikte bakarız.",
        unread: true,
      },
      { from: "owner", ago: 38, body: "Bu arada geçen hafta mikroçipi de takıldı.", unread: true },
    ],
  },
  {
    listing: "pamuk",
    starter: "inbox",
    messages: [
      {
        from: "starter",
        ago: DAY - 3 * HOUR,
        body: "Merhaba, dün akşam Moda sahiline yakın bir apartman bahçesinde beyaz, gözleri farklı renkte bir kedi gördüm. Pamuk olabilir mi?",
      },
      {
        from: "owner",
        ago: DAY - 4 * HOUR + 30,
        body: "Çok teşekkürler! Pamuk'un bir gözü mavi bir gözü kehribar. Hangi sokak olduğunu yazabilir misiniz? Bu akşam bakmaya gideceğim.",
        unread: true,
      },
    ],
  },
  {
    listing: "karabas",
    starter: "inbox",
    messages: [
      {
        from: "starter",
        ago: 3 * DAY,
        body: "Merhaba, Karabaş için yazıyorum. Bahçeli bir evde yaşıyoruz, daha önce Kangal baktık.",
      },
      {
        from: "owner",
        ago: 3 * DAY - 2 * HOUR,
        body: "Merhaba, ilginiz için teşekkürler. Karabaş enerjik bir genç, geniş bahçe onun için çok iyi olur. Barınağımızı hafta içi 10:00–17:00 arası ziyaret edebilirsiniz.",
      },
      {
        from: "starter",
        ago: 3 * DAY - 3 * HOUR,
        body: "Perşembe öğleden sonra uğrarız. Yanımızda getirmemiz gereken bir şey var mı?",
      },
      {
        from: "owner",
        ago: 3 * DAY - 3 * HOUR - 15,
        body: "Kimliğiniz yeterli. Görüşmeden sonra kısa bir ev ziyareti yapıyoruz, onu da birlikte planlarız.",
      },
      { from: "starter", ago: 3 * DAY - 3 * HOUR - 25, body: "Harika, perşembe görüşmek üzere." },
    ],
  },
  {
    listing: "komur",
    starter: "inbox",
    messages: [
      {
        from: "starter",
        ago: 5 * DAY,
        body: "Merhaba, Kömür'ün aşıları başladı mı? Kliniğinizden mi teslim alınıyor?",
      },
      {
        from: "owner",
        ago: 5 * DAY - 3 * HOUR,
        body: "Merhaba, ilk karma aşısı yapıldı, ikinci doz önümüzdeki hafta. Sahiplenme kliniğimizden, kısa bir bilgilendirme görüşmesiyle oluyor.",
      },
      { from: "starter", ago: 5 * DAY - 4 * HOUR, body: "Teşekkürler, ikinci dozdan sonra tekrar yazacağım." },
    ],
  },
  {
    listing: "tekir",
    starter: "inbox",
    messages: [
      {
        from: "starter",
        ago: 22 * DAY,
        body: "Merhaba, Tekir'i sahiplenmek isteriz. Başvuru için ne yapmamız gerekiyor?",
      },
      {
        from: "owner",
        ago: 21 * DAY,
        body: "Merhaba, ilginiz için çok teşekkürler. Tekir dün yeni yuvasına gitti; benzer karakterde başka kedilerimiz de var, ilanlarımıza göz atabilirsiniz.",
      },
    ],
  },
  {
    listing: "pofuduk",
    starter: "inbox",
    messages: [
      {
        from: "starter",
        ago: 40 * DAY,
        body: "Merhaba, Pofuduk'un kafesi ve beslenme düzeni hakkında bilgi alabilir miyim? İlk kez tavşan sahiplenmeyi düşünüyoruz.",
      },
    ],
  },
  // Yalnız demo kullanıcılar arasında (veritabanında örnek; giriş yapılamadığı için arayüzde görünmez).
  {
    listing: "oscar",
    starter: "mert",
    messages: [
      { from: "starter", ago: 6 * HOUR, body: "Merhaba, Oscar apartman dairesine uyum sağlar mı?" },
      {
        from: "owner",
        ago: 5 * HOUR,
        body: "Merhaba, evet; sakin bir köpek, günde iki yürüyüş yeterli oluyor.",
      },
    ],
  },
  {
    listing: "max",
    starter: "elif",
    messages: [{ from: "starter", ago: 2 * DAY, body: "Max'in diğer köpeklerle arası nasıl?", unread: true }],
  },
]

/**
 * Demo ilan yorumları (herkese açık; düz liste). `author`: demo kullanıcı anahtarı — ilan sahibiyse arayüzde "İlan
 * sahibi" rozetiyle görünür. `ago` dakika önce; listede en yeni önce gösterilir.
 */
export type DemoComment = { listing: string; author: string; ago: number; body: string }

export const demoComments: DemoComment[] = [
  { listing: "luna", author: "elif", ago: 3 * HOUR, body: "Çok tatlı! Aşı kartı var mı, bir de kum eğitimi aldı mı?" },
  {
    listing: "luna",
    author: "zeynep",
    ago: 2 * HOUR,
    body: "Aşı kartı var, ilk karma aşısı yapıldı. Kumu ilk günden kullanıyor.",
  },
  { listing: "luna", author: "mert", ago: 40, body: "Bornova'dayım, hafta sonu görmeye gelebilir miyim?" },
  {
    listing: "pamuk",
    author: "zeynep",
    ago: 20 * HOUR,
    body: "Kadıköy'deki veteriner kliniklerine de haber vermenizi öneririm, bulunan kedileri genelde oraya getiriyorlar.",
  },
  { listing: "pamuk", author: "mert", ago: 18 * HOUR, body: "Teşekkürler, bugün hepsine afiş bıraktım." },
  {
    listing: "karabas",
    author: "can",
    ago: 2 * DAY,
    body: "Apartman dairesi için uygun mu, yoksa mutlaka bahçe mi gerekiyor?",
  },
  {
    listing: "karabas",
    author: "barinak",
    ago: 2 * DAY - 3 * HOUR,
    body: "Kangallar geniş alana ihtiyaç duyar; Karabaş için bahçeli ev arıyoruz.",
  },
  { listing: "mia", author: "elif", ago: 4 * DAY, body: "Scottish Fold'ların kulak ve eklem kontrolleri yapıldı mı?" },
  {
    listing: "mia",
    author: "mert",
    ago: 4 * DAY - 5 * HOUR,
    body: "Evet, geçen ay genel kontrolden geçti; raporu sahiplenecek kişiyle paylaşırım.",
  },
  { listing: "kar", author: "zeynep", ago: 6 * DAY, body: "Samoyedler çok tüy döker mi? İlk köpeğimiz olacak." },
  { listing: "pofuduk", author: "elif", ago: 2 * DAY, body: "Tavşanlar için kafes dışında gezme alanı şart mı?" },
  {
    listing: "pofuduk",
    author: "barinak",
    ago: 2 * DAY - 2 * HOUR,
    body: "Günde birkaç saat güvenli bir alanda serbest dolaşması gerekiyor; kablolara dikkat etmek yeterli.",
  },
]

/**
 * Demo şikâyetler (yalnız admin görür; admin paneli 5. aşamada bunları listeler). `target`: ilan anahtarı, yorumun
 * ilanı + sırası (`demoComments` içinde o ilana ait n. yorum) ya da kullanıcı anahtarı.
 */
export type DemoReport = {
  reporter: string
  target:
    | { type: "listing"; listing: string }
    | { type: "comment"; listing: string; index: number }
    | { type: "user"; user: string }
  reason:
    | "sale"
    | "fake"
    | "animal_abuse"
    | "inappropriate"
    | "spam"
    | "misinformation"
    | "harassment"
    | "fake_account"
    | "other"
  details?: string
  ago: number
}

export const demoReports: DemoReport[] = [
  {
    reporter: "elif",
    target: { type: "listing", listing: "mia" },
    reason: "sale",
    details: "Mesajda sahiplendirme için ücret istendiğini yazdı.",
    ago: 5 * HOUR,
  },
  { reporter: "can", target: { type: "listing", listing: "lokum" }, reason: "fake", ago: DAY },
  {
    reporter: "zeynep",
    target: { type: "comment", listing: "kar", index: 0 },
    reason: "other",
    details: "Yorum ilanla ilgili değil, aynı soruyu birçok ilana yazmış.",
    ago: 2 * DAY,
  },
  {
    reporter: "mert",
    target: { type: "user", user: "can" },
    reason: "harassment",
    details: "Mesajlarda kaba bir dil kullandı.",
    ago: 3 * DAY,
  },
]

/** Gün grubu + saat aralığı: [[0, 1, 2], "09:00", "19:00"] = pazartesi–çarşamba 09:00–19:00 (0 = pazartesi). */
type DemoHours = Array<[number[], string, string]>

export type DemoOrganization = {
  owner: string
  type: "clinic" | "shelter"
  name: string
  registryNo: string
  contactName: string
  phone: string
  email: string
  city: string
  district: string
  address: string
  services: string[]
  is24h?: boolean
  hours: DemoHours
  status: "approved" | "pending"
  /** Bekleyende: daha önce reddedilip yeniden gönderilmiş (admin önceki gerekçeyi görür). */
  previousRejection?: string
  /** Kaç gün önce gönderildi. */
  daysAgo: number
}

const WEEKDAYS = [0, 1, 2, 3, 4]

/**
 * Kurum kayıtları: demo klinik ve barınak hesaplarının onaylı başvuruları (rolleri zaten clinic / shelter) ve
 * Admin › Kurum başvuruları için üç bekleyen başvuru (biri reddedilip düzeltilerek yeniden gönderilmiş).
 */
export const demoOrganizations: DemoOrganization[] = [
  {
    owner: "klinik",
    type: "clinic",
    name: "Can Dostlar Veteriner Kliniği",
    registryNo: "4810372615",
    contactName: "Dr. Ahmet Kara",
    phone: "+902323456789",
    email: "klinik@demo.pati-dostu.test",
    city: "izmir",
    district: "Bornova",
    address: "Kazımdirik Mah. 372. Sok. No: 12",
    services: ["vaccination", "neutering", "emergency", "surgery", "microchip"],
    hours: [
      [WEEKDAYS, "09:00", "19:00"],
      [[5], "10:00", "13:00"],
      [[5], "14:00", "17:00"],
    ],
    status: "approved",
    daysAgo: 60,
  },
  {
    owner: "barinak",
    type: "shelter",
    name: "Patiler Barınağı",
    registryNo: "35-123-045",
    contactName: "Ayten Yıldız",
    phone: "+902324441122",
    email: "barinak@demo.pati-dostu.test",
    city: "izmir",
    district: "Karşıyaka",
    address: "Örnekköy Mah. Barınak Yolu No: 4",
    services: ["adoption", "foster", "rescue", "volunteering"],
    hours: [[[...WEEKDAYS, 5, 6], "10:00", "16:00"]],
    status: "approved",
    daysAgo: 90,
  },
  {
    owner: "cigli",
    type: "shelter",
    name: "Çiğli Can Dostlar Barınağı",
    registryNo: "35-456-112",
    contactName: "Deniz Arslan",
    phone: "+902323862030",
    email: "cigli@demo.pati-dostu.test",
    city: "izmir",
    district: "Çiğli",
    address: "Ataşehir Mah. 8019. Sok. No: 3",
    services: ["adoption", "rescue", "treatment"],
    hours: [[[...WEEKDAYS, 5], "09:00", "17:00"]],
    status: "pending",
    daysAgo: 6,
  },
  {
    owner: "buca",
    type: "clinic",
    name: "Buca Vet Kliniği",
    registryNo: "1984736251",
    contactName: "Dr. Selin Aydın",
    phone: "+902324205566",
    email: "buca@demo.pati-dostu.test",
    city: "izmir",
    district: "Buca",
    address: "Menderes Cad. No: 145/A",
    services: ["vaccination", "neutering", "dental", "laboratory"],
    is24h: true,
    hours: [],
    status: "pending",
    daysAgo: 7,
  },
  {
    owner: "patievi",
    type: "shelter",
    name: "Pati Evi Geçici Yuva",
    registryNo: "35-789-301",
    contactName: "Burak Şahin",
    phone: "+905426663344",
    email: "patievi@demo.pati-dostu.test",
    city: "izmir",
    district: "Bornova",
    address: "Erzene Mah. 85. Sok. No: 7 D: 2",
    services: ["foster", "adoption"],
    hours: [[[5, 6], "11:00", "18:00"]],
    status: "pending",
    previousRejection: "Kütük numarası dernek adıyla eşleşmiyor; dernek kaydındaki numarayı yazın.",
    daysAgo: 9,
  },
]
