import { useMemo } from "react"
import { Color, Shape } from "three"

import { COLORS, NATURE } from "../theme"
import { Blob, RoundedBox } from "./parts"
import { Bush } from "./props"

const WALL = { width: 3.2, height: 2.1, depth: 2.2 } as const
const ROOF = { rise: 1.25, overhang: 0.32, thickness: 0.2 } as const

/** Işığı yanabilen, bölmeli pencere. */
function Window({ x, y, light }: { x: number; y: number; light: number }) {
  const glass = useMemo(() => new Color("#a99fca").lerp(new Color("#ffd75e"), light), [light])
  return (
    <group position={[x, y, WALL.depth / 2]}>
      <RoundedBox size={[0.86, 0.86, 0.12]} radius={0.05} color={COLORS.white} />
      <mesh position={[0, 0, 0.062]}>
        <planeGeometry args={[0.68, 0.68]} />
        <meshBasicMaterial color={glass} />
      </mesh>
      <RoundedBox size={[0.7, 0.05, 0.05]} radius={0.02} color={COLORS.white} position={[0, 0, 0.07]} />
      <RoundedBox size={[0.05, 0.7, 0.05]} radius={0.02} color={COLORS.white} position={[0, 0, 0.07]} />
      <RoundedBox size={[1, 0.1, 0.22]} radius={0.04} color={COLORS.purple} position={[0, -0.47, 0.05]} />
    </group>
  )
}

/** Menteşesinden açılan kapı (`open` 0–1); arkasında aydınlık giriş. Üstündeki pati markaya gönderme. */
function Door({ open, light }: { open: number; light: number }) {
  const inside = useMemo(() => new Color("#4b4168").lerp(new Color("#ffe49a"), light), [light])
  return (
    <group position={[-0.62, 0, WALL.depth / 2]}>
      <RoundedBox size={[1.12, 1.72, 0.12]} radius={0.05} color={COLORS.white} position={[0, 0.84, 0]} />
      <mesh position={[0, 0.79, 0.062]}>
        <planeGeometry args={[0.9, 1.54]} />
        <meshBasicMaterial color={inside} />
      </mesh>
      <group position={[-0.45, 0.85, 0.09]} rotation={[0, -open * 1.75, 0]}>
        <RoundedBox size={[0.9, 1.46, 0.08]} radius={0.035} color={COLORS.purple} position={[0.45, 0, 0]} />
        <Blob size={[0.045, 0.045, 0.045]} color={COLORS.light} position={[0.78, -0.05, 0.07]} roughness={0.3} />
        <group position={[0.45, 0.32, 0.045]}>
          <Blob size={[0.13, 0.1, 0.015]} color={COLORS.white} position={[0, -0.05, 0]} />
          {[-0.15, -0.055, 0.055, 0.15].map((x) => (
            <Blob
              key={x}
              size={[0.036, 0.05, 0.015]}
              color={COLORS.orange}
              position={[x, 0.12 - Math.abs(x) * 0.55, 0]}
              rotation={[0, 0, -x * 2]}
            />
          ))}
        </group>
      </group>
      <RoundedBox size={[1.5, 0.12, 0.6]} radius={0.05} color={NATURE.trim} position={[0, 0.05, 0.3]} />
    </group>
  )
}

/** Ev: beşik çatı, baca, açılan kapı, ışığı yanan pencere ve çalılar. Önü +z yönünde, zemini y = 0. */
export function House({ light = 0, door = 0 }: { light?: number; door?: number }) {
  const walls = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-WALL.width / 2, 0)
    shape.lineTo(WALL.width / 2, 0)
    shape.lineTo(WALL.width / 2, WALL.height)
    shape.lineTo(0, WALL.height + ROOF.rise)
    shape.lineTo(-WALL.width / 2, WALL.height)
    shape.closePath()
    return shape
  }, [])
  const half = WALL.width / 2
  const slope = Math.atan2(ROOF.rise, half)
  const length = Math.hypot(half, ROOF.rise) + ROOF.overhang
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0, -WALL.depth / 2]}>
        <extrudeGeometry args={[walls, { depth: WALL.depth, bevelEnabled: false }]} />
        <meshStandardMaterial color={NATURE.wall} roughness={0.75} />
      </mesh>
      <RoundedBox size={[0.42, 1, 0.42]} radius={0.05} color={NATURE.trim} position={[0.85, 2.95, -0.45]} />
      <RoundedBox size={[0.54, 0.14, 0.54]} radius={0.05} color={COLORS.purple} position={[0.85, 3.48, -0.45]} />
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[0, WALL.height + ROOF.rise - 0.02, 0]} rotation={[0, 0, -side * slope]}>
          <RoundedBox
            size={[length, ROOF.thickness, WALL.depth + 0.5]}
            radius={0.08}
            color={COLORS.orange}
            position={[side * (length / 2 - 0.07), 0.03, 0]}
          />
        </group>
      ))}
      <mesh position={[0, WALL.height + 0.42, WALL.depth / 2 + 0.005]}>
        <circleGeometry args={[0.22, 48]} />
        <meshBasicMaterial color={NATURE.trim} />
      </mesh>
      <Door open={door} light={light} />
      <Window x={0.75} y={1.15} light={light} />
      <group position={[0.85, 0, WALL.depth / 2 + 0.35]}>
        <Bush scale={0.85} />
      </group>
      <group position={[-1.75, 0, WALL.depth / 2 + 0.1]}>
        <Bush />
      </group>
    </group>
  )
}
