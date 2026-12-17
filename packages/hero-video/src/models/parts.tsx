import { useMemo } from "react"
import { CatmullRomCurve3, Shape, Vector3 } from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

export type Vec3 = [number, number, number]

interface PartProps {
  color: string
  position?: Vec3
  rotation?: Vec3
  roughness?: number
}

/** Yumurta / küre biçimli parça; `size` üç eksendeki yarıçap. Modellerin çoğu bundan kurulur. */
export function Blob({ size, color, position, rotation, roughness = 0.75 }: PartProps & { size: Vec3 }) {
  return (
    <mesh castShadow receiveShadow position={position} rotation={rotation} scale={size}>
      <sphereGeometry args={[1, 48, 32]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}

/** Üst ucundan asılı duran kapsül (kol, bacak): döndürünce omuzdan / kalçadan hareket eder. */
export function Limb({
  length,
  radius,
  color,
  position,
  rotation,
  roughness = 0.75,
}: PartProps & { length: number; radius: number }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow position={[0, -length / 2, 0]}>
        <capsuleGeometry args={[radius, Math.max(length - radius * 2, 0.01), 12, 32]} />
        <meshStandardMaterial color={color} roughness={roughness} />
      </mesh>
    </group>
  )
}

/** Köşeleri yuvarlatılmış kutu. */
export function RoundedBox({
  size,
  radius,
  color,
  position,
  rotation,
  roughness = 0.75,
}: PartProps & { size: Vec3; radius: number }) {
  const [width, height, depth] = size
  const geometry = useMemo(
    () => new RoundedBoxGeometry(width, height, depth, 6, radius),
    [width, height, depth, radius]
  )
  return (
    <mesh castShadow receiveShadow geometry={geometry} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}

/** Verilen noktalardan geçen yumuşak boru (kuyruk, gülümseme, bıyık, odak köşeleri). */
export function Tube({
  points,
  radius,
  color,
  roughness = 0.75,
}: {
  points: Vec3[]
  radius: number
  color: string
  roughness?: number
}) {
  const key = JSON.stringify(points)
  const curve = useMemo(
    () => new CatmullRomCurve3((JSON.parse(key) as Vec3[]).map((point) => new Vector3(...point))),
    [key]
  )
  const ends = [points[0], points.at(-1)].filter((point) => point !== undefined)
  return (
    <>
      <mesh castShadow>
        <tubeGeometry args={[curve, 40, radius, 16]} />
        <meshStandardMaterial color={color} roughness={roughness} />
      </mesh>
      {ends.map((point, index) => (
        <mesh key={index} castShadow position={point}>
          <sphereGeometry args={[radius, 16, 12]} />
          <meshStandardMaterial color={color} roughness={roughness} />
        </mesh>
      ))}
    </>
  )
}

/** Köşeleri yuvarlatılmış dikdörtgen çizimi (kart yüzeyi, ekran, çip). */
function roundedRect(width: number, height: number, radius: number): Shape {
  const [x, y] = [width / 2, height / 2]
  const shape = new Shape()
  shape.moveTo(-x + radius, -y)
  shape.lineTo(x - radius, -y)
  shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0)
  shape.lineTo(x, y - radius)
  shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2)
  shape.lineTo(-x + radius, y)
  shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI)
  shape.lineTo(-x, -y + radius)
  shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5)
  return shape
}

/** Işıktan etkilenmeyen düz, yuvarlak köşeli yüzey (ekran ve kart üstündeki bloklar). */
export function Panel({
  width,
  height,
  radius,
  color,
  position,
}: {
  width: number
  height: number
  radius: number
  color: string
  position?: Vec3
}) {
  const shape = useMemo(() => roundedRect(width, height, radius), [width, height, radius])
  return (
    <mesh position={position}>
      <shapeGeometry args={[shape, 16]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

/** Köşeleri geniş yuvarlatılmış ince levha (kart, telefon, çip, balon); `size[2]` kalınlık, `radius` köşe. */
export function Plate({
  size,
  radius,
  color,
  position,
  roughness = 0.6,
  bevel = 0.02,
}: PartProps & { size: Vec3; radius: number; bevel?: number }) {
  const [width, height, depth] = size
  const shape = useMemo(
    () => roundedRect(width - bevel * 2, height - bevel * 2, Math.max(radius - bevel, 0.001)),
    [width, height, radius, bevel]
  )
  const core = depth - bevel * 2
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0, -core / 2]}>
        <extrudeGeometry
          args={[
            shape,
            {
              depth: core,
              bevelEnabled: true,
              bevelSize: bevel,
              bevelThickness: bevel,
              bevelSegments: 8,
              curveSegments: 24,
            },
          ]}
        />
        <meshStandardMaterial color={color} roughness={roughness} />
      </mesh>
    </group>
  )
}
