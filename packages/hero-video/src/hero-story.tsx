import { useThree } from "@react-three/fiber"
import { ThreeCanvas } from "@remotion/three"
import { useLayoutEffect } from "react"
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion"

import { House } from "./models/house"
import { Person } from "./models/person"
import { Pet, type Species } from "./models/pet"
import { ApprovalStamp, Heart, ListingCard, MessageBubble, PawPrint, Phone } from "./models/props"
import { Stage } from "./stage"
import { COLORS, ROUNDS, VIDEO } from "./theme"
import { blinkAt, CUES, keys, mix, pop, popInOut, ramp, stridePhase } from "./timeline"

/** Sahnedeki yerler (x ekseni); hikâye soldan sağa, eve doğru ilerler. */
const PLACE = {
  petStart: -0.75,
  petHome: 6,
  personOut: 4.8,
  personMeet: 1.25,
  personHome: 4.6,
  house: 6.6,
} as const
const PET_Z = 0.8
/** Sağa (eve doğru) bakış açısı. */
const RIGHT = Math.PI / 2
const PRINT_GAP = 0.42

interface SceneProps {
  /** Turun başından beri geçen saniye. */
  t: number
  species: Species
}

/** Hayvanın yoldaki yeri (0 başlangıç, 1 kapının önü). */
const petProgress = (t: number) => ramp(t, CUES.walk, CUES.arrive, Easing.inOut(Easing.quad))

/** Kamera: her sahnede konuya yaklaşır, yürüyüşte hayvanla birlikte eve kayar. */
function CameraRig({ t }: { t: number }) {
  const camera = useThree((state) => state.camera)
  const x = keys(t, [
    [0, 0],
    [CUES.cardIn, 0.05],
    [CUES.cardIn + 1, 0.34],
    [CUES.walk, 0.4],
    [CUES.arrive, 5.75],
  ])
  const height = keys(t, [
    [0, 1.75],
    [CUES.cardIn, 1.95],
    [CUES.walk, 2.1],
    [CUES.arrive, 2.5],
  ])
  const distance = keys(t, [
    [0, 6.2],
    [CUES.shutter, 5.8],
    [CUES.cardIn + 0.9, 6.3],
    [CUES.cardOut, 6.1],
    [CUES.personStop, 6.4],
    [CUES.walk, 6.4],
    [CUES.arrive, 9],
    [VIDEO.seconds, 8.6],
  ])
  const lookY = keys(t, [
    [0, 0.95],
    [CUES.cardIn + 0.9, 1.2],
    [CUES.walk, 1.2],
    [CUES.arrive, 1.65],
  ])
  useLayoutEffect(() => {
    camera.position.set(x, height, distance)
    camera.lookAt(x, lookY, 0)
  }, [camera, x, height, distance, lookY])
  return null
}

/** Kedi ya da köpek: poz verir, onaya sevinir, gelen kişiye döner, eve yürür ve kapının önüne oturur. */
function Hero({ t, species }: SceneProps) {
  const progress = petProgress(t)
  const x = mix(PLACE.petStart, PLACE.petHome, progress)
  const excited = ramp(t, CUES.stamp + 0.3, CUES.stamp + 0.5) * (1 - ramp(t, CUES.stamp + 1.4, CUES.stamp + 1.6))
  const hop = Math.abs(Math.sin((t - CUES.stamp - 0.3) * Math.PI * 1.9)) * 0.14 * excited
  // Köpek hızlı, kedi yavaş sallar; heyecanlanınca ikisi de hızlanır.
  const happy = t > CUES.personIn || excited > 0
  const wag = Math.sin(t * (species === "dog" ? (happy ? 18 : 12) : 4)) * (species === "dog" ? 0.45 : 0.22)
  return (
    <group
      position={[x, hop, PET_Z * ramp(t, CUES.walk - 0.4, CUES.walk + 0.6)]}
      rotation={[
        0,
        keys(t, [
          [0, 0.3],
          [CUES.personIn + 0.4, 0.3],
          [CUES.personStop, 0.75],
          [CUES.walk - 0.4, 0.75],
          [CUES.walk + 0.1, RIGHT],
          [CUES.arrive - 0.15, RIGHT],
          [CUES.home, -0.12],
        ]),
        0,
      ]}
    >
      <Pet
        species={species}
        pose={{
          sit: 1 - ramp(t, CUES.walk - 0.4, CUES.walk) + ramp(t, CUES.arrive - 0.1, CUES.home),
          stride: stridePhase(progress, PLACE.petHome - PLACE.petStart, 0.46),
          wag,
          head: [
            0,
            // Önce telefona, sonra karta, sonra gelen kişiye bakar.
            keys(t, [
              [0.9, 0],
              [1.3, 0.12],
              [CUES.cardIn, 0.12],
              [CUES.cardIn + 0.7, 0.4],
              [CUES.cardOut, 0.4],
              [CUES.personStop, 0.2],
              [CUES.walk, 0],
            ]),
            keys(t, [
              [1.2, 0],
              [1.6, 0.16],
              [2.8, 0.16],
              [3.2, 0],
              [CUES.home, 0],
              [CUES.home + 0.5, -0.12],
            ]),
          ],
          blink: blinkAt(t, [0.8, 2.75, 5.6, 8.9, 10.9, 15.1]),
        }}
      />
    </group>
  )
}

/** Telefon: sağdan girer, hayvanı kadraja alır, fotoğrafı çeker ve çekilir. */
function Photo({ t, species }: SceneProps) {
  const enter = ramp(t, CUES.phoneIn, CUES.phoneIn + 1, Easing.out(Easing.cubic))
  const leave = ramp(t, CUES.cardIn + 0.1, CUES.cardIn + 0.8, Easing.in(Easing.cubic))
  if (enter === 0 || leave === 1) return null
  const press = 1 - 0.06 * Math.max(0, 1 - Math.abs(t - CUES.shutter) / 0.12)
  const flash = t < CUES.shutter ? 0 : 0.85 * (1 - ramp(t, CUES.shutter, CUES.shutter + 0.45, Easing.linear))
  return (
    <group
      position={[mix(3, 0.8, enter) + leave * 2.6, 1.08 + Math.sin(t * 2.2) * 0.02, 1.9]}
      rotation={[0, -0.28, mix(-0.4, -0.06, enter) - leave * 0.4]}
      scale={0.88 * press}
    >
      <Phone species={species} flash={flash} />
    </group>
  )
}

/** Damganın vurduğu anda çevresine saçılan küçük noktalar. */
function Burst({ t }: { t: number }) {
  const amount = ramp(t, 0, 0.6, Easing.out(Easing.cubic))
  if (amount === 0 || amount === 1) return null
  return Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2
    const radius = 0.4 + amount * 0.5
    return (
      <mesh key={index} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]} scale={(1 - amount) * 0.06}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color={index % 2 ? COLORS.orange : COLORS.light} />
      </mesh>
    )
  })
}

/** Fotoğraftan doğan ilan kartı: satırlar ve çipler dolar, onay damgası vurulur, kart yükselip kaybolur. */
function Listing({ t, species }: SceneProps) {
  const enter = ramp(t, CUES.cardIn, CUES.cardIn + 0.9)
  const leave = ramp(t, CUES.cardOut, CUES.cardOut + 0.7, Easing.in(Easing.cubic))
  if (enter === 0 || leave === 1) return null
  const hit = CUES.stamp + 0.28
  const shake = t < hit ? 0 : Math.sin((t - hit) * 26) * Math.exp(-(t - hit) * 6) * 0.07
  const fall = ramp(t, CUES.stamp, hit, Easing.in(Easing.quad))
  const [first, second, third] = CUES.chips
  return (
    <group
      position={[
        mix(0.8, 1, enter),
        mix(1.22, 1.36, enter) + leave * 1.6 + Math.sin(t * 1.6) * 0.025 * enter,
        mix(1.95, 0.3, enter),
      ]}
      rotation={[0, -0.24, shake]}
      scale={mix(0.3, 1, enter) * (1 - leave)}
    >
      <ListingCard
        species={species}
        lines={ramp(t, CUES.lines, CUES.lines + 0.5, Easing.out(Easing.cubic))}
        chips={[pop(t, first), pop(t, second), pop(t, third)]}
      />
      {fall > 0 && (
        <group position={[0.7, 0.96, mix(1.6, 0.12, fall)]} rotation={[0, 0, mix(0.5, -0.18, fall)]}>
          <group scale={mix(1.7, 1, fall) * ramp(t, CUES.stamp, CUES.stamp + 0.12)}>
            <ApprovalStamp />
          </group>
        </group>
      )}
      <group position={[0.7, 0.96, 0.15]}>
        <Burst t={t - hit} />
      </group>
    </group>
  )
}

/** Sahiplenen kişi (köpekte erkek, kedide kadın): sağdan gelir, el sallar, hayvanla birlikte eve yürür. */
function Adopter({ t, species }: SceneProps) {
  if (t < CUES.personIn) return null
  const arrive = ramp(t, CUES.personIn, CUES.personStop, Easing.out(Easing.quad))
  const home = ramp(t, CUES.walk + 0.2, CUES.arrive + 0.1, Easing.inOut(Easing.quad))
  const wave = ramp(t, CUES.personStop, CUES.personStop + 0.35) * (1 - ramp(t, CUES.walk - 0.5, CUES.walk - 0.1))
  const swing = Math.sin(t * 11) * 0.22
  return (
    <group
      position={[
        mix(mix(PLACE.personOut, PLACE.personMeet, arrive), PLACE.personHome, home),
        0,
        mix(0, 0.35, ramp(t, CUES.walk, CUES.arrive)),
      ]}
      rotation={[
        0,
        keys(t, [
          [CUES.personStop - 0.2, -RIGHT],
          [CUES.personStop + 0.25, -0.55],
          [CUES.walk - 0.2, -0.55],
          [CUES.walk + 0.3, RIGHT],
          [CUES.arrive, RIGHT],
          [CUES.home, 0.3],
        ]),
        0,
      ]}
    >
      <Person
        look={species === "dog" ? "man" : "woman"}
        sweater={species === "dog" ? COLORS.purple : COLORS.orange}
        pose={{
          stride:
            stridePhase(arrive, PLACE.personOut - PLACE.personMeet, 0.56) ??
            stridePhase(home, PLACE.personHome - PLACE.personMeet, 0.56),
          right: wave > 0 ? { shoulder: [0, 0, mix(0.2, 2.5 + swing, wave)], elbow: mix(-0.2, -0.3, wave) } : undefined,
          head: [
            keys(t, [
              [CUES.personStop, 0.02],
              [CUES.personStop + 0.4, 0.14],
              [CUES.walk, 0.05],
              [CUES.home, 0.05],
              [CUES.home + 0.4, 0.16],
            ]),
            keys(t, [
              [CUES.home, 0],
              [CUES.home + 0.4, 0.35],
            ]),
            0,
          ],
          blink: blinkAt(t, [9.2, 10.7, 12.4, 15.4]),
        }}
      />
    </group>
  )
}

/** Tanışmada yükselen mesaj balonları ve kalp; eve varınca beliren ve son karede kalan kalpler. */
function Feelings({ t }: { t: number }) {
  const leave = CUES.walk + 0.2
  const rise = (start: number) => (t - start) * 0.1
  const beat = 1 + Math.sin(t * 7) * 0.04
  return (
    <>
      <group position={[0.62, 2.15 + rise(CUES.message), 0.2]} scale={popInOut(t, CUES.message, leave) * 0.72}>
        <MessageBubble color={COLORS.purple} />
      </group>
      <group
        position={[-0.95, 1.72 + rise(CUES.heart), 0.2]}
        rotation={[0, 0.15, 0.12]}
        scale={popInOut(t, CUES.heart, leave) * 0.62 * beat}
      >
        <Heart />
      </group>
      <group
        position={[-0.28, 2.12 + rise(CUES.reply), 0]}
        rotation={[0, 0.1, -0.12]}
        scale={popInOut(t, CUES.reply, leave) * 0.42 * beat}
      >
        <Heart color={COLORS.orange} />
      </group>
      <group position={[5.35, 1.85, 0.8]} rotation={[0, 0, 0.1]} scale={pop(t, CUES.home) * 0.66 * beat}>
        <Heart />
      </group>
      <group position={[5.82, 2.2, 0.6]} rotation={[0, 0, -0.16]} scale={pop(t, CUES.home + 0.25) * 0.4 * beat}>
        <Heart color={COLORS.orange} />
      </group>
    </>
  )
}

/** Hayvanın ardında beliren pati izleri. */
function Trail({ t }: { t: number }) {
  const x = mix(PLACE.petStart, PLACE.petHome, petProgress(t))
  const count = Math.floor((PLACE.petHome - PLACE.petStart) / PRINT_GAP) - 1
  return Array.from({ length: count }, (_, index) => {
    const place = PLACE.petStart + 0.5 + index * PRINT_GAP
    const amount = Math.min(Math.max((x - 0.45 - place) / 0.25, 0), 1)
    if (amount === 0) return null
    return (
      <group
        key={index}
        position={[place, 0.012, PET_Z + (index % 2 ? 0.15 : -0.15)]}
        rotation={[0, -RIGHT, 0]}
        scale={amount}
      >
        <PawPrint />
      </group>
    )
  })
}

/** Tek tur: bir hayvanın fotoğraftan yuvaya yolculuğu. */
function Round({ t, species }: SceneProps) {
  return (
    <>
      <CameraRig t={t} />
      <Photo t={t} species={species} />
      <Listing t={t} species={species} />
      <Adopter t={t} species={species} />
      <Feelings t={t} />
      <Trail t={t} />
      <Hero t={t} species={species} />
      <group position={[PLACE.house, 0, -1.9]}>
        <House
          light={ramp(t, CUES.doorOpen - 0.4, CUES.doorOpen + 0.5)}
          door={ramp(t, CUES.doorOpen, CUES.arrive, Easing.out(Easing.cubic))}
        />
      </group>
    </>
  )
}

/**
 * Anasayfa hero videosu: "Bir dostun yuva yolculuğu". İlk turda köpek, ikincisinde kedi. Her tur zemin renginden açılıp
 * zemin rengine kapanır; video sitede kesintisiz döndüğü için sonundan başına geçiş de böyle yumuşak olur.
 */
export function HeroStory() {
  const { width, height, fps } = useVideoConfig()
  const second = useCurrentFrame() / fps
  const round = Math.min(Math.floor(second / VIDEO.seconds), ROUNDS.length - 1)
  const t = second - round * VIDEO.seconds
  const fadeIn = 1 - ramp(t, 0, 0.4)
  const fadeOut = ramp(t, VIDEO.seconds - 0.4, VIDEO.seconds - 0.04)
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows="soft" flat camera={{ fov: 35, position: [0, 1.75, 6.2] }}>
        <Stage />
        <Round t={t} species={ROUNDS[round] ?? "dog"} />
      </ThreeCanvas>
      <AbsoluteFill style={{ backgroundColor: COLORS.smoke, opacity: Math.max(fadeIn, fadeOut) }} />
    </AbsoluteFill>
  )
}
