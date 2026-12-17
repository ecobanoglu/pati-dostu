import { useMemo } from "react"
import { Shape } from "three"

import { COLORS, NATURE } from "../theme"
import { Panel, Plate, Tube, type Vec3 } from "./parts"
import { CatHead, DogHead, type Species } from "./pet"

/** Hayvanın "fotoğrafı": aynı baş modeli ince bir kabartmaya yassıltılır — ilanda görünen, sahnedeki hayvanın kendisi. */
function Portrait({ species, scale }: { species: Species; scale: number }) {
  const Head = species === "dog" ? DogHead : CatHead
  return (
    <group scale={[scale, scale, 0.04]}>
      <Head />
    </group>
  )
}

/** Telefon: kamera ekranı (odak köşeleri, deklanşör) ve ekranda hayvanın görüntüsü. Ekran +z yönünde. */
export function Phone({ species, flash = 0 }: { species: Species; flash?: number }) {
  const [x, y, arm] = [0.27, 0.3, 0.11]
  return (
    <group>
      <Plate size={[0.86, 1.6, 0.09]} radius={0.13} color={COLORS.ink} roughness={0.35} />
      <Panel width={0.77} height={1.51} radius={0.09} color={COLORS.smoke} position={[0, 0, 0.047]} />
      <Panel width={0.2} height={0.035} radius={0.017} color={COLORS.ink} position={[0, 0.68, 0.049]} />
      <group position={[0, 0.12, 0.055]}>
        <Portrait species={species} scale={0.48} />
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sy) => (
            <group key={`${sx}${sy}`} position={[0, 0, 0.03]}>
              <Tube
                color={COLORS.orange}
                radius={0.01}
                points={[
                  [sx * (x - arm), sy * y, 0],
                  [sx * (x - 0.02), sy * y, 0],
                  [sx * x, sy * (y - 0.02), 0],
                  [sx * x, sy * (y - arm), 0],
                ]}
              />
            </group>
          ))
        )}
      </group>
      <group position={[0, -0.54, 0.05]}>
        <mesh>
          <ringGeometry args={[0.095, 0.115, 48]} />
          <meshBasicMaterial color={COLORS.purple} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.078, 48]} />
          <meshBasicMaterial color={COLORS.purple} />
        </mesh>
      </group>
      {flash > 0 && (
        <mesh position={[0, 0, 0.12]}>
          <planeGeometry args={[0.78, 1.5]} />
          <meshBasicMaterial color={COLORS.white} transparent opacity={flash} />
        </mesh>
      )}
    </group>
  )
}

/**
 * İlan kartı (sitedeki karta benzer): fotoğraf, başlık satırları, özellik çipleri. Çipler tek tek yerine oturabilsin
 * diye her birinin görünürlüğü ayrı (0–1). Üstünde yazı yoktur; metinler sitede HTML olarak eklenir.
 */
export function ListingCard({
  species,
  chips = [1, 1, 1],
  lines = 1,
}: {
  species: Species
  chips?: [number, number, number]
  lines?: number
}) {
  const chipColors = [COLORS.purple, COLORS.orange, COLORS.success]
  return (
    <group>
      <Plate size={[1.7, 2.2, 0.08]} radius={0.16} color={COLORS.white} />
      <Panel width={1.54} height={1.18} radius={0.1} color={COLORS.smoke} position={[0, 0.43, 0.043]} />
      <group position={[0, 0.39, 0.055]}>
        <Portrait species={species} scale={1.15} />
      </group>
      {lines > 0 && (
        <group position={[-0.77, 0, 0.043]} scale={[lines, 1, 1]}>
          <Panel width={1.1} height={0.12} radius={0.06} color={COLORS.ink} position={[0.55, -0.34, 0]} />
          <Panel width={0.75} height={0.085} radius={0.042} color={COLORS.line} position={[0.375, -0.53, 0]} />
        </group>
      )}
      {chips.map(
        (amount, index) =>
          amount > 0 && (
            <group key={index} position={[-0.54 + index * 0.54, -0.84, 0.05]} scale={amount}>
              <Plate size={[0.47, 0.22, 0.07]} radius={0.11} color={chipColors[index] ?? COLORS.purple} />
            </group>
          )
      )}
    </group>
  )
}

const CHECK: Vec3[][] = [
  [
    [-0.15, 0, 0.065],
    [-0.045, -0.11, 0.065],
  ],
  [
    [-0.045, -0.11, 0.065],
    [0.16, 0.12, 0.065],
  ],
]

/** Onay damgası: yeşil disk üstünde beyaz tik. */
export function ApprovalStamp() {
  return (
    <group>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.1, 64]} />
        <meshStandardMaterial color={COLORS.success} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <torusGeometry args={[0.3, 0.014, 12, 64]} />
        <meshStandardMaterial color={COLORS.white} roughness={0.5} />
      </mesh>
      {CHECK.map((points, index) => (
        <Tube key={index} points={points} radius={0.036} color={COLORS.white} roughness={0.5} />
      ))}
    </group>
  )
}

/** Kabarık kalp (favori). */
export function Heart({ color = COLORS.heart }: { color?: string }) {
  const shape = useMemo(() => {
    const heart = new Shape()
    heart.moveTo(0, -0.3)
    heart.bezierCurveTo(-0.12, -0.18, -0.34, -0.04, -0.34, 0.13)
    heart.bezierCurveTo(-0.34, 0.32, -0.1, 0.36, 0, 0.17)
    heart.bezierCurveTo(0.1, 0.36, 0.34, 0.32, 0.34, 0.13)
    heart.bezierCurveTo(0.34, -0.04, 0.12, -0.18, 0, -0.3)
    return heart
  }, [])
  const bevel = { bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelOffset: -0.03, bevelSegments: 16 }
  return (
    <mesh castShadow position={[0, 0, -0.01]}>
      <extrudeGeometry args={[shape, { depth: 0.04, curveSegments: 32, ...bevel }]} />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
  )
}

/** Mesaj balonu: gövde, kuyruk ve üç nokta. */
export function MessageBubble({ color = COLORS.purple }: { color?: string }) {
  return (
    <group>
      <Plate size={[0.95, 0.58, 0.2]} radius={0.24} bevel={0.07} color={color} roughness={0.55} />
      <mesh castShadow position={[-0.24, -0.31, 0]} rotation={[0, 0, Math.PI + 0.45]} scale={[1, 1, 0.6]}>
        <coneGeometry args={[0.11, 0.26, 32]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      {[-0.22, 0, 0.22].map((x) => (
        <mesh key={x} position={[x, 0, 0.1]} scale={[1, 1, 0.5]}>
          <sphereGeometry args={[0.062, 24, 16]} />
          <meshStandardMaterial color={COLORS.white} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

/** Pati izinin parmakları: [x, y, eğim]. */
const PRINT_TOES: Vec3[] = [
  [-0.1, 0.05, 0.4],
  [-0.04, 0.1, 0.12],
  [0.04, 0.1, -0.12],
  [0.1, 0.05, -0.4],
]

/** Yerdeki pati izi (logodaki oranlarla); yukarı bakar, yürüyüş yönü -z. */
export function PawPrint({ opacity = 0.4 }: { opacity?: number }) {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, -0.04, 0]} scale={[0.085, 0.068, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color={COLORS.purple} transparent opacity={opacity} />
      </mesh>
      {PRINT_TOES.map(([x, y, angle]) => (
        <mesh key={x} position={[x, y, 0]} rotation={[0, 0, angle]} scale={[0.026, 0.036, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color={COLORS.purple} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  )
}

/** Çalının öbekleri: [x, y, z, yarıçap, renk]. */
const BUSH = [
  [0, 0.3, 0, 0.36, NATURE.leaf],
  [0.32, 0.22, 0.05, 0.27, NATURE.leafDark],
  [-0.3, 0.2, 0.08, 0.25, NATURE.leafDark],
] as const

/** Yuvarlak çalı (evin önü). */
export function Bush({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {BUSH.map(([x, y, z, radius, color]) => (
        <mesh key={x} castShadow receiveShadow position={[x, y, z]}>
          <sphereGeometry args={[radius, 32, 24]} />
          <meshStandardMaterial color={color} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}
