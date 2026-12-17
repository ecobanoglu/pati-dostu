/**
 * Marka karakterlerinin konuşma balonu (anasayfa videosu, Hakkımızda adımları): kuyruğunun ucu verilen noktada (görsel
 * alanının yüzdesi), o noktadan büyüyerek belirir. `relative` bir kabın içinde kullanılır.
 */
export function SpeechBubble({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <div className="absolute bottom-2.5 left-0 -translate-x-1/2">
        <p className="relative origin-bottom animate-in rounded-2xl bg-background px-4 py-2.5 text-sm font-extrabold whitespace-nowrap text-primary drop-shadow-md duration-300 fade-in zoom-in-50 after:absolute after:-bottom-1.5 after:left-1/2 after:size-4 after:-translate-x-1/2 after:rotate-45 after:rounded-xs after:bg-background motion-reduce:animate-none xl:text-base">
          {children}
        </p>
      </div>
    </div>
  )
}
