/**
 * Yasal metinler (Türkçe taslak — karar, 6. aşama 1a). Bunlar arayüz metni değil, belge içeriğidir; bu yüzden dil
 * dosyalarında değil burada tutulur (blog içeriği gibi). İngilizce sürüm yayına kadar yok: İngilizce sitede bu metin
 * "yalnızca Türkçe" notuyla gösterilir. Köşeli parantezli yerler ([…]) yayından önce doldurulacak bilgilerdir.
 * **Yayından önce hukuki inceleme gerekir.**
 */

/** Paragraf ya da madde listesi. */
export type LegalBlock = string | { list: string[] }
export type LegalSection = { id: string; title: string; blocks: LegalBlock[] }
export type LegalDoc = {
  title: string
  subtitle: string
  version: string
  /** Son güncelleme (YYYY-MM-DD); taslakta null. */
  updatedAt: string | null
  sections: LegalSection[]
}

/** Adres parçaları (`/yasal/{slug}`); sıra = sekme sırası (tasarım 06-genel-sayfalar/06). */
export const legalSlugs = ["kvkk", "gizlilik", "cerez", "kullanim-sartlari", "kurumsal-uyelik-sartlari"] as const
export type LegalSlug = (typeof legalSlugs)[number]

const CONTROLLER = "[Veri sorumlusunun adı / unvanı]"
const CONTACT = "iletisim@patidostu.org"

/** Yurt dışındaki hizmet sağlayıcılar (aktarım bölümleri ortak). */
const PROCESSORS = [
  "Vercel Inc. — web sitesinin ve API'nin barındırılması (ABD)",
  "Supabase Inc. — veritabanı barındırma (AB — Frankfurt, Almanya)",
  "Cloudflare Inc. — fotoğraf ve dosya depolama (R2); telefon numarası görüntülenirken robot kontrolü (Turnstile)",
  "Resend (Plus Five Five Inc.) — işlem ve bildirim e-postalarının gönderimi (ABD)",
  "Upstash Inc. — kötüye kullanımı önlemek için istek sınırlama (AB — Frankfurt, Almanya)",
]

export const legalDocs: Record<LegalSlug, LegalDoc> = {
  kvkk: {
    title: "KVKK Aydınlatma Metni",
    subtitle: "Kişisel verilerinizin nasıl işlendiğine dair bilgilendirme.",
    version: "1.0",
    updatedAt: null,
    sections: [
      {
        id: "veri-sorumlusu",
        title: "1. Veri sorumlusu",
        blocks: [
          `6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca kişisel verileriniz, veri sorumlusu sıfatıyla ${CONTROLLER} ("Pati Dostu") tarafından aşağıda açıklanan kapsamda işlenmektedir.`,
          `Adres: [Açık adres] · E-posta: ${CONTACT}`,
          "Pati Dostu; sahiplendirme, geçici yuva, kayıp ve bulunan hayvan ilanlarını bir araya getiren, gelir amacı gütmeyen bir sosyal sorumluluk platformudur. Platformda reklam, ücretli ilan ya da bağış aracılığı yoktur ve kişisel verileriniz satılmaz.",
        ],
      },
      {
        id: "islenen-veriler",
        title: "2. İşlenen kişisel veriler",
        blocks: [
          "Platformu kullanımınıza bağlı olarak aşağıdaki veriler işlenir:",
          {
            list: [
              'Kimlik ve iletişim: ad soyad, e-posta adresi, isteğe bağlı telefon numarası (profilinizde ya da yalnızca bir ilan için girdiğiniz), isteğe bağlı profil fotoğrafı ve "Hakkımda" metni.',
              "Hesap: şifrenizin geri döndürülemez özeti (şifrenin kendisi saklanmaz), dil ve bildirim tercihleri, e-posta doğrulama durumu, Google ile giriş yaptıysanız Google hesap kimliğiniz.",
              "Konum: il ve ilçe; kayıp / bulunan ilanlarında hayvanın son görüldüğü ya da bulunduğu yerin adresi.",
              "Paylaştığınız içerikler: ilan metinleri ve fotoğrafları, mesajlar, yorumlar, topluluk soru ve cevapları, şikayet açıklamaları.",
              "Kurum başvurusu (klinik / barınak): kurum adı, vergi veya kütük numarası, adres, yetkili kişinin adı ve telefonu, çalışma saatleri ve hizmetler.",
              "İletişim formu: adınız, e-posta adresiniz, konu, mesajınız ve varsa ilgili ilan numarası.",
              "İşlem güvenliği: oturum bilgileri, IP adresi, tarayıcı ve cihaz bilgisi, yönetim işlemlerinin denetim kayıtları.",
              "Pazarlama: bülten almayı seçtiyseniz bu tercihiniz.",
            ],
          },
          "T.C. kimlik numarası, ödeme bilgisi ve özel nitelikli kişisel veri (sağlık, din vb.) istenmez. Lütfen ilan ve mesajlarda bu tür bilgileri paylaşmayın.",
        ],
      },
      {
        id: "isleme-amaclari",
        title: "3. İşleme amaçları",
        blocks: [
          {
            list: [
              "Üyelik hesabının oluşturulması, kimlik doğrulama ve hesap güvenliği.",
              "İlanların yayına alınmadan önce incelenmesi ve yayınlanması.",
              "Kullanıcılar arasında site içi mesajlaşma, yorum ve topluluk özelliklerinin sağlanması.",
              "Bildirimlerin ve tercih ettiğiniz e-postaların gönderilmesi.",
              "Satış, kötüye kullanım, dolandırıcılık ve hayvana kötü muamelenin önlenmesi; şikayetlerin incelenmesi.",
              "Klinik ve barınak başvurularının değerlendirilmesi ve doğrulanmış kurum rozetinin verilmesi.",
              "Yasal yükümlülüklerin yerine getirilmesi ve yetkili mercilerin taleplerinin karşılanması.",
              "Platformun işleyişinin istatistiksel olarak izlenmesi (kişiyi tanımlamayan toplu sayılar).",
            ],
          },
        ],
      },
      {
        id: "hukuki-sebepler",
        title: "4. Hukuki sebepler",
        blocks: [
          "Kişisel verileriniz KVKK m.5/2 kapsamında; üyelik sözleşmesinin kurulması ve ifası (c), veri sorumlusunun hukuki yükümlülüğü (ç), alenileştirdiğiniz veriler bakımından ilgili kişinin kendisi tarafından alenileştirilmiş olması (d), bir hakkın tesisi, kullanılması veya korunması (e) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaat (f) hukuki sebeplerine dayanılarak işlenir.",
          "Bülten gönderimi gibi açık rızaya bağlı işlemler yalnızca onay vermeniz hâlinde yapılır; onayınızı ayarlarınızdan her zaman geri alabilirsiniz.",
        ],
      },
      {
        id: "aktarim",
        title: "5. Aktarım",
        blocks: [
          'İlanlarınızda yayınlanan bilgiler (ilan metni, fotoğraflar, il / ilçe, adınızın kısaltılmış hâli) herkese açıktır. Telefon numaranız varsayılan olarak gizlidir; yalnız siz açarsanız giriş yapmış kullanıcılara, ayrıca "Üye olmayanlar da numaramı görebilsin" seçeneği açıksa robot kontrolünü geçen ziyaretçilere gösterilir.',
          "Platformun çalışması için aşağıdaki hizmet sağlayıcılarla, yalnız hizmetin gerektirdiği ölçüde veri paylaşılır. Bu sağlayıcıların bir kısmı yurt dışındadır; aktarım KVKK m.9 kapsamındaki güvencelerle (ör. standart sözleşme) yapılır [hukuki danışmanla teyit edilecek]:",
          { list: PROCESSORS },
          "Bunun dışında kişisel verileriniz yalnızca yasal zorunluluk hâlinde yetkili kamu kurum ve kuruluşlarına aktarılır; reklam veya pazarlama amacıyla üçüncü kişilerle paylaşılmaz.",
        ],
      },
      {
        id: "saklama-suresi",
        title: "6. Saklama süresi",
        blocks: [
          "Verileriniz hesabınız açık olduğu sürece saklanır. Hesabınızı kapattığınızda adınız, e-posta adresiniz, telefonunuz ve profil fotoğrafınız silinir ya da anonimleştirilir; ilanlarınız yayından kaldırılır.",
          'Topluluk soru ve cevapları başkalarının katkılarını da içerdiği için yayında kalır ve yazarı "Silinmiş kullanıcı" olarak görünür.',
          "Güvenlik ve yasal yükümlülükler için tutulan kayıtlar (denetim kayıtları, işlem güvenliği kayıtları) [süre] boyunca saklanır, süre sonunda silinir veya anonimleştirilir.",
          "İçerik filtresine takılan metinler kaydedilmez; yalnızca hangi kuralın tetiklendiği sayılır.",
        ],
      },
      {
        id: "haklariniz",
        title: "7. Haklarınız (KVKK m.11)",
        blocks: [
          "KVKK'nın 11. maddesi uyarınca veri sorumlusuna başvurarak;",
          {
            list: [
              "kişisel verilerinizin işlenip işlenmediğini öğrenme,",
              "işlenmişse buna ilişkin bilgi talep etme,",
              "işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,",
              "yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,",
              "eksik veya yanlış işlenmişse düzeltilmesini isteme,",
              "KVKK m.7'deki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,",
              "düzeltme, silme ve yok etme işlemlerinin aktarıldığı üçüncü kişilere bildirilmesini isteme,",
              "münhasıran otomatik sistemlerle analiz edilmesi nedeniyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,",
              "kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme",
            ],
          },
          "haklarına sahipsiniz. Profil bilgilerinizi Hesabım › Profil ve ayarlar sayfasından düzeltebilir, hesabınızı aynı sayfadan kapatabilirsiniz.",
        ],
      },
      {
        id: "basvuru-yolu",
        title: "8. Başvuru yolu",
        blocks: [
          `Haklarınıza ilişkin taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak, hesabınıza kayıtlı e-posta adresinizden ${CONTACT} adresine ya da [açık adres] adresine yazılı olarak iletebilirsiniz.`,
          "Başvurunuz, niteliğine göre en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. Başvurunuzun reddedilmesi, verilen cevabı yetersiz bulmanız veya süresinde cevap verilmemesi hâlinde Kişisel Verileri Koruma Kurulu'na şikayette bulunabilirsiniz.",
        ],
      },
    ],
  },

  gizlilik: {
    title: "Gizlilik Politikası",
    subtitle: "Pati Dostu'yu kullanırken gizliliğinizi nasıl koruduğumuz.",
    version: "1.0",
    updatedAt: null,
    sections: [
      {
        id: "ilkeler",
        title: "1. Temel ilkeler",
        blocks: [
          "Pati Dostu gelir amacı gütmez: reklam göstermez, verilerinizi satmaz veya pazarlama amacıyla paylaşmaz. Yalnızca platformun çalışması için gereken verileri toplarız.",
          "Kişisel verilerinizin hangi hukuki sebeplerle işlendiği ve haklarınız KVKK Aydınlatma Metni'nde ayrıntılı olarak açıklanmıştır.",
        ],
      },
      {
        id: "herkese-acik",
        title: "2. Herkese açık olan bilgiler",
        blocks: [
          {
            list: [
              'Onaylanan ilanlarınız: başlık, açıklama, fotoğraflar, hayvanın özellikleri, il / ilçe ve adınızın kısaltılmış hâli (ör. "Zeynep D.").',
              "Topluluk soru ve cevaplarınız, ilan yorumlarınız ve bunlarda görünen adınız.",
              "Klinik ve barınak hesaplarında kurum adı ve onaylanan kurum bilgileri.",
            ],
          },
          'E-posta adresiniz hiçbir zaman herkese gösterilmez. Telefon numaranız varsayılan olarak gizlidir; ilanda göstermeyi seçerseniz giriş yapmış kullanıcılar "Numarayı göster" ile görebilir. "Üye olmayanlar da numaramı görebilsin" seçeneği açıksa ziyaretçiler de robot kontrolünü geçerek görebilir; bu seçeneği ilan formunda kapatabilirsiniz. Kontrol sırasında ziyaretçinin IP adresi ve tarayıcı bilgileri Cloudflare (Turnstile) tarafından işlenir. Paylaşım görsellerinde telefon numarası asla yer almaz.',
        ],
      },
      {
        id: "mesajlar",
        title: "3. Mesajlar",
        blocks: [
          "Site içi mesajlar yalnızca konuşmanın tarafları tarafından görülür. Güvenlik amacıyla bir mesaj şikayet edildiğinde, ilgili konuşma Pati Dostu ekibi tarafından incelenebilir.",
          "Mesajlarda IBAN ve fiyat ifadeleri, ilan ve yorumlarda ayrıca telefon, e-posta ve bağlantılar otomatik içerik filtresiyle engellenir. Filtreye takılan metin kaydedilmez.",
        ],
      },
      {
        id: "guvenlik",
        title: "4. Güvenlik",
        blocks: [
          "Şifreniz geri döndürülemez biçimde özetlenerek saklanır. Bağlantılar şifrelidir (HTTPS). Şifrenizi değiştirdiğinizde diğer cihazlardaki oturumlarınız kapatılır.",
          "Oturumunuz 1 gün kullanılmazsa kendiliğinden sona erer. Hesabınızda şüpheli bir işlem fark ederseniz şifrenizi değiştirin ve bize yazın.",
        ],
      },
      {
        id: "cocuklar",
        title: "5. Çocukların gizliliği",
        blocks: [
          "Pati Dostu'na üye olmak için 18 yaşını doldurmuş olmak gerekir [yaş sınırı hukuki danışmanla teyit edilecek]. Hayvan sahiplenmek isteyen reşit olmayanlar ebeveyn veya vasileriyle birlikte başvurmalıdır.",
        ],
      },
      {
        id: "degisiklikler",
        title: "6. Değişiklikler ve iletişim",
        blocks: [
          `Bu politikada yapılacak önemli değişiklikler site üzerinden duyurulur. Sorularınız için ${CONTACT} adresine yazabilirsiniz.`,
        ],
      },
    ],
  },

  cerez: {
    title: "Çerez Politikası",
    subtitle: "Sitede hangi çerezlerin neden kullanıldığı.",
    version: "1.0",
    updatedAt: null,
    sections: [
      {
        id: "cerez-nedir",
        title: "1. Çerez nedir?",
        blocks: [
          "Çerezler, ziyaret ettiğiniz sitenin tarayıcınıza kaydettiği küçük metin dosyalarıdır. Benzer amaçla tarayıcının yerel depolama alanı da kullanılabilir.",
        ],
      },
      {
        id: "kullandiklarimiz",
        title: "2. Kullandığımız çerezler",
        blocks: [
          "Pati Dostu yalnızca sitenin çalışması için zorunlu çerezleri kullanır:",
          {
            list: [
              'Oturum çerezi: giriş yaptığınızı hatırlar ve hesabınızı korur (en fazla 1 gün kullanılmazsa sona erer; "Beni hatırla" işaretli değilse tarayıcı kapanınca silinir).',
              "Dil tercihi: siteyi hangi dilde gördüğünüzü hatırlar.",
            ],
          },
          "Üye olmadan bir ilanın telefon numarasını görmek istediğinizde robot kontrolü için Cloudflare Turnstile yüklenir; bu hizmet yalnızca güvenlik amacıyla tarayıcınızdan teknik bilgiler okuyabilir.",
          "Ayrıca tarayıcınızın yerel depolamasında, size kolaylık sağlayan ve sunucuya gönderilmeyen tercihler tutulur (ör. ilanları ızgara mı liste olarak gördüğünüz, bir ilanı bu oturumda görüntülediğiniz).",
        ],
      },
      {
        id: "kullanmadiklarimiz",
        title: "3. Kullanmadığımız çerezler",
        blocks: [
          "Reklam, yeniden hedefleme veya üçüncü taraf analiz çerezi kullanılmaz. Bu nedenle sitede çerez onay penceresi gösterilmez. İleride analiz amaçlı çerez kullanılırsa önce onayınız istenecek ve bu politika güncellenecektir.",
        ],
      },
      {
        id: "yonetim",
        title: "4. Çerezleri yönetme",
        blocks: [
          "Tarayıcınızın ayarlarından çerezleri silebilir veya engelleyebilirsiniz. Zorunlu çerezleri engellerseniz giriş yapamaz ve hesabınıza bağlı özellikleri kullanamazsınız.",
        ],
      },
    ],
  },

  "kullanim-sartlari": {
    title: "Kullanım Şartları",
    subtitle: "Pati Dostu'yu kullanırken uymanız gereken kurallar.",
    version: "1.0",
    updatedAt: null,
    sections: [
      {
        id: "taraflar",
        title: "1. Taraflar ve kapsam",
        blocks: [
          `Bu şartlar, ${CONTROLLER} tarafından işletilen patidostu.org sitesini ve ilgili hizmetleri ("Pati Dostu") kullanan herkes için geçerlidir. Üye olarak bu şartları kabul etmiş sayılırsınız.`,
          "Pati Dostu ücretsiz ve gelir amacı gütmeyen bir sosyal sorumluluk platformudur. Hayvan sahiplendirme, geçici yuva, kayıp ve bulunan ilanlarının yayınlanmasına aracılık eder; ilanlardaki hayvanların sahibi veya taraflardan biri değildir.",
        ],
      },
      {
        id: "uyelik",
        title: "2. Üyelik",
        blocks: [
          {
            list: [
              "Üye olmak için 18 yaşını doldurmuş olmanız [teyit edilecek] ve doğru bilgi vermeniz gerekir.",
              "İlan vermek ve mesaj göndermek için e-posta adresinizi doğrulamanız gerekir.",
              "Hesabınızın güvenliğinden siz sorumlusunuz; şifrenizi kimseyle paylaşmayın.",
              "Hesabınızı istediğiniz zaman Hesabım › Profil ve ayarlar sayfasından kapatabilirsiniz.",
            ],
          },
        ],
      },
      {
        id: "ilan-kurallari",
        title: "3. İlan kuralları",
        blocks: [
          {
            list: [
              'Satış yasaktır: ücret, kapora, "masraf karşılığı" veya herhangi bir bedel isteyen ilan yayınlanmaz.',
              "Her ilan yayından önce Pati Dostu ekibince incelenir; yayındaki bir ilan her düzenlemede yeniden incelemeye girer.",
              "İlan bilgileri ve fotoğraflar gerçek olmalı, ilandaki hayvana ait olmalıdır.",
              "Hayvan refahına aykırı, yanıltıcı veya başkasının haklarını ihlal eden içerik paylaşılamaz.",
              'Hayvan yuvasına kavuşunca ilanı "Sahiplendirildi" ya da "Kavuştu" olarak işaretleyin.',
            ],
          },
          "Pati Dostu kurallara uymayan ilanı gerekçe belirterek reddedebilir, düzeltme isteyebilir, yayından kaldırabilir veya silebilir.",
        ],
      },
      {
        id: "icerik-ve-iletisim",
        title: "4. İçerik ve iletişim kuralları",
        blocks: [
          {
            list: [
              "Hakaret, taciz, nefret söylemi, spam ve aynı içeriğin tekrar tekrar gönderilmesi yasaktır.",
              "Yorum, topluluk ve iletişim alanlarında telefon, e-posta, bağlantı, IBAN ve fiyat ifadesi paylaşılamaz; bu içerikler otomatik filtreyle engellenir.",
              "Kişisel bilgilerinizi ve başkalarının kişisel bilgilerini herkese açık alanlarda paylaşmayın.",
              "Paylaştığınız içeriklerden siz sorumlusunuz. İçeriklerinizi Pati Dostu'nda gösterilmek ve paylaşım görseli oluşturmak üzere kullanma izni vermiş olursunuz.",
            ],
          },
        ],
      },
      {
        id: "sahiplendirme",
        title: "5. Sahiplendirme ve sorumluluk",
        blocks: [
          "Sahiplendirme, ilan sahibi ile sahiplenmek isteyen kişi arasında gerçekleşir. Pati Dostu tarafların beyanlarının doğruluğunu, hayvanın sağlık durumunu veya sahiplendirmenin sonucunu garanti etmez.",
          "Hayvanı teslim almadan önce yüz yüze görüşmenizi, sağlık kayıtlarını ve aşı kartını incelemenizi, ücret talep edilmesi hâlinde ilanı şikayet etmenizi öneririz.",
          "Pati Dostu, yürürlükteki mevzuatın izin verdiği ölçüde, kullanıcılar arasındaki ilişkilerden doğan zararlardan sorumlu tutulamaz [hukuki danışmanla teyit edilecek].",
        ],
      },
      {
        id: "yaptirimlar",
        title: "6. Şikayet ve yaptırımlar",
        blocks: [
          'Kurallara aykırı içerikleri ilgili sayfadaki "Şikayet et" bağlantısıyla bildirebilirsiniz. Şikayetler Pati Dostu ekibince incelenir.',
          "Kurallara uymayan hesaplar uyarılabilir, 7 gün, 30 gün veya süresiz olarak askıya alınabilir; içerikleri kaldırılabilir.",
        ],
      },
      {
        id: "degisiklik",
        title: "7. Değişiklikler, uygulanacak hukuk",
        blocks: [
          "Bu şartlar güncellenebilir; önemli değişiklikler site üzerinden duyurulur. Güncellemeden sonra siteyi kullanmaya devam etmeniz değişiklikleri kabul ettiğiniz anlamına gelir.",
          "Bu şartlara Türkiye Cumhuriyeti hukuku uygulanır; uyuşmazlıklarda [yetkili mahkeme ve icra daireleri] yetkilidir.",
          `Sorularınız için ${CONTACT} adresine yazabilirsiniz.`,
        ],
      },
    ],
  },

  "kurumsal-uyelik-sartlari": {
    title: "Kurumsal Üyelik Şartları",
    subtitle: "Klinik ve barınak hesapları için ek kurallar.",
    version: "1.0",
    updatedAt: null,
    sections: [
      {
        id: "kapsam",
        title: "1. Kapsam",
        blocks: [
          "Bu şartlar, Pati Dostu'na veteriner kliniği veya barınak / hayvan koruma kuruluşu olarak katılan hesaplar için Kullanım Şartları'na ek olarak uygulanır. Kurumsal üyelik ücretsizdir.",
        ],
      },
      {
        id: "basvuru",
        title: "2. Başvuru ve doğrulama",
        blocks: [
          {
            list: [
              "Başvuruda kurum adı, vergi veya kütük numarası, adres, yetkili kişi, telefon, çalışma saatleri ve hizmetler istenir; belge yüklemesi gerekmez.",
              'Başvurular Pati Dostu ekibince incelenir; onaylanan hesap "Doğrulanmış" rozeti alır. Ekip gerekirse kurumla iletişime geçerek bilgileri teyit edebilir.',
              "Reddedilen başvuru, gerekçesi doğrultusunda düzeltilip yeniden gönderilebilir.",
              "Başvuruyu yapan kişi, kurumu temsil etmeye yetkili olduğunu beyan eder.",
            ],
          },
        ],
      },
      {
        id: "yukumlulukler",
        title: "3. Kurumun yükümlülükleri",
        blocks: [
          {
            list: [
              "Kurum bilgilerinin (adres, telefon, çalışma saatleri) doğru ve güncel tutulması.",
              "Kurum hesabıyla verilen ilanların da satış yasağı ve ilan kurallarına uyması; kurum ilanları da yayından önce incelenir.",
              "Topluluktaki veteriner cevaplarının genel bilgilendirme amacı taşıdığının, muayenenin yerini tutmadığının gözetilmesi.",
              "Kullanıcılardan edinilen kişisel verilerin yalnızca ilgili talep için ve mevzuata uygun kullanılması.",
            ],
          },
        ],
      },
      {
        id: "sonlandirma",
        title: "4. Doğrulamanın kaldırılması",
        blocks: [
          "Bilgilerin gerçeğe aykırı olduğunun anlaşılması veya kuralların ihlali hâlinde Pati Dostu doğrulanmış rozeti kaldırabilir, hesabı askıya alabilir veya kurumsal üyeliği sonlandırabilir.",
          `Sorularınız için ${CONTACT} adresine yazabilirsiniz.`,
        ],
      },
    ],
  },
}
