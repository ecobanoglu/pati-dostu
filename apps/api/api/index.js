// Vercel Function girişi: tüm istekler buraya yönlenir (vercel.json › rewrites). Nest uygulaması derlenmiş
// dist/serverless.js'tedir (Vercel'in kendi TypeScript derleyicisi Nest dekoratör üst verisini üretmediği için
// kaynak değil derleme çıktısı kullanılır).
export { default } from "../dist/serverless.js"
