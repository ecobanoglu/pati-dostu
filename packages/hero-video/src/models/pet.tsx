import { COLORS, NATURE } from "../theme"
import { Blob, Limb, Tube, type Vec3 } from "./parts"

export type Species = "dog" | "cat"

/** Hayvanın duruşu; her değer zaman çizelgesinden verilir. Model +z yönüne bakar. */
export interface PetPose {
  /** 0 ayakta, 1 oturuyor. */
  sit?: number
  /** Yürüyüş evresi (radyan); verilmezse bacaklar düz durur. */
  stride?: number
  /** Kuyruğun sağa sola açısı (radyan). */
  wag?: number
  /** Başın dönüşü: [yukarı-aşağı, sağa-sola, yana eğme]. */
  head?: Vec3
  /** 0 gözler açık, 1 kapalı. */
  blink?: number
}

const FUR = {
  dog: { base: NATURE.dogFur, dark: NATURE.dogDark, collar: COLORS.purple, tag: COLORS.orange },
  cat: { base: NATURE.catFur, dark: NATURE.catDark, collar: COLORS.orange, tag: COLORS.light },
} as const

const BODY_LENGTH = 0.58

/** İki sayı arasında orantılı geçiş. */
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

/** Parlak, yuvarlak göz; kırpınca dikey olarak kapanır. */
function Eye({ x, y, z, size, blink }: { x: number; y: number; z: number; size: number; blink: number }) {
  return (
    <group position={[x, y, z]} scale={[1, Math.max(1 - blink, 0.1), 1]}>
      <Blob size={[size, size * 1.15, size * 0.6]} color={NATURE.nose} roughness={0.2} />
      <mesh position={[size * 0.3, size * 0.42, size * 0.52]}>
        <sphereGeometry args={[size * 0.3, 16, 12]} />
        <meshBasicMaterial color={COLORS.white} />
      </mesh>
    </group>
  )
}

/** Burnun altındaki "w" biçimli gülümseme; `wrap` ağız köşelerinin yanağa doğru ne kadar geri gittiği. */
function Smile({ y, z, width, wrap }: { y: number; z: number; width: number; wrap: number }) {
  return [-1, 1].map((side) => (
    <Tube
      key={side}
      color={NATURE.nose}
      radius={0.011}
      points={[
        [0, y + 0.035, z],
        [side * width * 0.5, y - 0.015, z],
        [side * width, y + 0.032, z - wrap],
      ]}
    />
  ))
}

/** Köpek başı: sarkık kulaklar, krem burun çevresi, dil. Merkez kafanın ortası. */
export function DogHead({ blink = 0 }: { blink?: number }) {
  return (
    <group>
      <Blob size={[0.42, 0.39, 0.38]} color={NATURE.dogFur} />
      {/* Alındaki açık şerit */}
      <Blob size={[0.1, 0.25, 0.12]} position={[0, 0.14, 0.275]} rotation={[-0.35, 0, 0]} color={NATURE.cream} />
      <Blob size={[0.235, 0.17, 0.2]} position={[0, -0.12, 0.31]} color={NATURE.cream} />
      <Blob size={[0.085, 0.06, 0.05]} position={[0, -0.045, 0.5]} color={NATURE.nose} roughness={0.25} />
      <Smile y={-0.17} z={0.5} width={0.12} wrap={0.045} />
      <Blob size={[0.05, 0.065, 0.02]} position={[0, -0.225, 0.465]} rotation={[0.3, 0, 0]} color={NATURE.pink} />
      <Eye x={-0.17} y={0.06} z={0.33} size={0.056} blink={blink} />
      <Eye x={0.17} y={0.06} z={0.33} size={0.056} blink={blink} />
      {[-1, 1].map((side) => (
        <Blob
          key={side}
          size={[0.085, 0.27, 0.17]}
          position={[side * 0.4, 0, 0]}
          rotation={[0, 0, side * 0.28]}
          color={NATURE.dogDark}
        />
      ))}
    </group>
  )
}

/** Kedi başı: sivri kulaklar, alın çizgileri, bıyık. Merkez kafanın ortası. */
export function CatHead({ blink = 0 }: { blink?: number }) {
  return (
    <group>
      <Blob size={[0.4, 0.345, 0.34]} color={NATURE.catFur} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.235, 0.3, 0]} rotation={[0, 0, -side * 0.32]}>
          <mesh castShadow scale={[1, 1, 0.55]}>
            <coneGeometry args={[0.16, 0.32, 32]} />
            <meshStandardMaterial color={NATURE.catFur} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.025, 0.045]} scale={[1, 1, 0.5]}>
            <coneGeometry args={[0.1, 0.22, 32]} />
            <meshStandardMaterial color={NATURE.pink} roughness={0.75} />
          </mesh>
        </group>
      ))}
      {[-0.1, 0, 0.1].map((x) => (
        <Blob
          key={x}
          size={[0.024, x === 0 ? 0.1 : 0.075, 0.03]}
          position={[x, 0.225, 0.245 - Math.abs(x) * 0.15]}
          rotation={[-0.75, 0, 0]}
          color={NATURE.catDark}
        />
      ))}
      <Blob size={[0.1, 0.085, 0.09]} position={[-0.065, -0.11, 0.29]} color={NATURE.cream} />
      <Blob size={[0.1, 0.085, 0.09]} position={[0.065, -0.11, 0.29]} color={NATURE.cream} />
      <Blob size={[0.04, 0.03, 0.03]} position={[0, -0.05, 0.375]} color={NATURE.pink} roughness={0.35} />
      <Smile y={-0.135} z={0.383} width={0.105} wrap={0.006} />
      <Eye x={-0.165} y={0.035} z={0.285} size={0.06} blink={blink} />
      <Eye x={0.165} y={0.035} z={0.285} size={0.06} blink={blink} />
      {[-1, 1].flatMap((side) =>
        [0, 1].map((row) => (
          <Tube
            key={`${side}-${row}`}
            color={NATURE.cream}
            radius={0.006}
            points={[
              [side * 0.13, -0.1 - row * 0.035, 0.35],
              [side * 0.29, -0.085 - row * 0.055, 0.34],
              [side * 0.43, -0.1 - row * 0.075, 0.28],
            ]}
          />
        ))
      )}
    </group>
  )
}

/** Kuyruk: köpekte kısa ve kıvrık, kedide uzun ve "S" biçimli; kökünden sallanır. */
function Tail({ species, wag, position }: { species: Species; wag: number; position: Vec3 }) {
  const points: Vec3[] =
    species === "dog"
      ? [
          [0, 0, 0],
          [0, 0.16, -0.14],
          [0, 0.36, -0.14],
          [0, 0.46, -0.03],
        ]
      : [
          [0, 0, 0],
          [0, 0.06, -0.24],
          [0, 0.3, -0.36],
          [0, 0.56, -0.27],
          [0, 0.74, -0.36],
        ]
  return (
    <group position={position} rotation={[0, 0, wag]}>
      <Tube points={points} radius={species === "dog" ? 0.07 : 0.055} color={FUR[species].base} />
    </group>
  )
}

/**
 * Kedi ya da köpek. Gövde kalçadan döner: `sit` arttıkça arka taraf yere iner, ön bacaklar yerde kalır; omuz ve boyun
 * yeri bu açıdan hesaplandığı için ayakta, otururken ve aradaki geçişte parçalar birbirinden kopmaz.
 */
export function Pet({ species, pose = {} }: { species: Species; pose?: PetPose }) {
  const { sit = 0, stride, wag = 0, head = [0, 0, 0], blink = 0 } = pose
  const fur = FUR[species]
  const pitch = sit * 0.78
  const hip = { y: mix(0.52, 0.3, sit), z: -0.3 }
  const shoulder = { y: hip.y + Math.sin(pitch) * BODY_LENGTH, z: hip.z + Math.cos(pitch) * BODY_LENGTH }
  const swing = stride === undefined ? 0 : Math.sin(stride) * 0.5
  const Head = species === "dog" ? DogHead : CatHead

  return (
    <group position={[0, stride === undefined ? 0 : Math.abs(Math.sin(stride)) * 0.03, 0]}>
      {/* Gövde: kalçadan göğse tek kapsül */}
      <group position={[0, hip.y, hip.z]} rotation={[-pitch, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, 0, BODY_LENGTH / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.275, BODY_LENGTH, 24, 48]} />
          <meshStandardMaterial color={fur.base} roughness={0.75} />
        </mesh>
        {species === "cat" &&
          [0.05, 0.22, 0.39].map((z) => (
            <mesh key={z} position={[0, 0.002, z]} rotation={[0, 0, Math.PI * 0.2]}>
              <torusGeometry args={[0.268, 0.016, 10, 48, Math.PI * 0.6]} />
              <meshStandardMaterial color={fur.dark} roughness={0.8} />
            </mesh>
          ))}
      </group>
      <Blob
        size={[0.19, 0.22, 0.12]}
        position={[0, shoulder.y - 0.01, shoulder.z + 0.185]}
        rotation={[-0.15, 0, 0]}
        color={NATURE.cream}
      />
      <Tail species={species} wag={wag} position={[0, hip.y + mix(0.14, -0.08, sit), hip.z - 0.22]} />

      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Ön bacak: her zaman yere değer */}
          <group position={[side * 0.15, shoulder.y, shoulder.z + 0.02]} rotation={[side * swing, 0, 0]}>
            <Limb length={shoulder.y - 0.02} radius={0.088} color={fur.base} />
            <Blob size={[0.1, 0.065, 0.13]} position={[0, -shoulder.y + 0.065, 0.045]} color={NATURE.cream} />
          </group>
          {/* Arka bacak: ayakta düz, otururken öne katlanır */}
          <group position={[side * 0.16, hip.y, hip.z]} rotation={[-side * swing, 0, 0]}>
            <Limb length={hip.y - 0.02} radius={0.095} color={fur.base} />
            <Blob
              size={[mix(0.1, 0.14, sit), mix(0.14, 0.21, sit), mix(0.14, 0.25, sit)]}
              position={[side * 0.07 * sit, mix(-0.08, -0.06, sit), 0.08 * sit]}
              color={fur.base}
            />
            <Blob
              size={[0.1, 0.065, 0.14]}
              position={[side * 0.1 * sit, -hip.y + 0.065, mix(0.045, 0.3, sit)]}
              color={NATURE.cream}
            />
          </group>
        </group>
      ))}

      {/* Tasma ve künye */}
      <group position={[0, shoulder.y + 0.2, shoulder.z + 0.08]} rotation={[0.3, 0, 0]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.042, 16, 48]} />
          <meshStandardMaterial color={fur.collar} roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0, -0.085, 0.262]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.03, 32]} />
          <meshStandardMaterial color={fur.tag} roughness={0.4} />
        </mesh>
      </group>
      <group position={[0, shoulder.y + 0.5, shoulder.z + 0.14]} rotation={head}>
        <Head blink={blink} />
      </group>
    </group>
  )
}
