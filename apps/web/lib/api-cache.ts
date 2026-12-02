/**
 * API'ye ulaşılamadığında ("use cache" fonksiyonlarının catch dalı) kullanılan önbellek ömrü: boş sonuç 1 dakika
 * sonra yeniden denenir. Neden "seconds" değil: süresi 5 dakikadan kısa önbellek derlemede ön işlenemez ve API
 * kapalıyken `next build` "Unexpected cache miss" ile düşer. Bu ayarla derleme API'den bağımsızdır (CI, Vercel);
 * yayında API'nin kısa bir kesintisinde boş sayfa en fazla ~1 dakika görünür, sonra kendiliğinden dolar.
 */
export const API_ERROR_CACHE = { stale: 30, revalidate: 60, expire: 3600 } as const
