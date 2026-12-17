import type { ReactNode } from "react"

import { COLORS, NATURE } from "../theme"
import { Blob, Limb, Tube, type Vec3 } from "./parts"

/** Kolun duruşu: omuz dönüşü ve dirsekten bükülme (radyan). */
export interface ArmPose {
  shoulder: Vec3
  elbow?: number
}

export interface PersonPose {
  left?: ArmPose
  right?: ArmPose
  /** Yürüyüş evresi (radyan). */
  stride?: number
  head?: Vec3
  /** 0 gözler açık, 1 kapalı. */
  blink?: number
}

const ARM = { upper: 0.36, lower: 0.34, radius: 0.08 } as const

/** Omuzdan ve dirsekten bükülen kol; `children` avucun içine yerleşir (telefon). */
function Arm({ side, pose, sleeve, children }: { side: 1 | -1; pose: ArmPose; sleeve: string; children?: ReactNode }) {
  return (
    <group position={[side * 0.235, 1.14, 0]} rotation={pose.shoulder}>
      <Limb length={ARM.upper + ARM.radius} radius={ARM.radius + 0.012} color={sleeve} />
      <group position={[0, -ARM.upper, 0]} rotation={[pose.elbow ?? 0, 0, 0]}>
        <Limb length={ARM.lower} radius={ARM.radius} color={sleeve} position={[0, ARM.radius, 0]} />
        <Blob size={[0.085, 0.095, 0.085]} position={[0, -ARM.lower + 0.06, 0]} color={NATURE.skin} />
        <group position={[0, -ARM.lower - 0.02, 0]}>{children}</group>
      </group>
    </group>
  )
}

/** Omuzlara inen saç: ense, yanlardan öne düşen tutamlar ve ortadan ayrılan perçem. */
function LongHair() {
  return (
    <>
      <Blob size={[0.33, 0.29, 0.3]} position={[0, 0.085, -0.065]} color={NATURE.hairLong} />
      <Blob size={[0.33, 0.4, 0.2]} position={[0, -0.14, -0.15]} color={NATURE.hairLong} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Blob
            size={[0.085, 0.32, 0.14]}
            position={[side * 0.285, -0.14, 0.0]}
            rotation={[0, 0, side * 0.08]}
            color={NATURE.hairLong}
          />
          <Blob
            size={[0.19, 0.085, 0.1]}
            position={[side * 0.135, 0.205, 0.185]}
            rotation={[0.3, 0, -side * 0.55]}
            color={NATURE.hairLong}
          />
        </group>
      ))}
    </>
  )
}

/** Kısa saç: tepe, ense, alna düşen perçem ve kulaklar. */
function ShortHair() {
  return (
    <>
      <Blob size={[0.325, 0.29, 0.3]} position={[0, 0.085, -0.065]} color={NATURE.hair} />
      <Blob size={[0.2, 0.09, 0.1]} position={[-0.1, 0.22, 0.19]} rotation={[0.3, 0, 0.35]} color={NATURE.hair} />
      <Blob size={[0.14, 0.08, 0.1]} position={[0.14, 0.215, 0.18]} rotation={[0.3, 0, -0.5]} color={NATURE.hair} />
      {[-1, 1].map((side) => (
        <Blob key={side} size={[0.05, 0.07, 0.04]} position={[side * 0.3, -0.02, 0.03]} color={NATURE.skin} />
      ))}
    </>
  )
}

/** Oyuncak oranlı insan (yaklaşık 1,9 birim); +z yönüne bakar. Kadın: uzun saç, kirpik ve tunik; erkek: kısa saç. */
export function Person({
  pose = {},
  look = "man",
  sweater = COLORS.purple,
  trousers = COLORS.ink,
  leftHand,
  rightHand,
}: {
  pose?: PersonPose
  look?: "man" | "woman"
  sweater?: string
  trousers?: string
  leftHand?: ReactNode
  rightHand?: ReactNode
}) {
  const { stride, head = [0, 0, 0], blink = 0 } = pose
  const swing = stride === undefined ? 0 : Math.sin(stride) * 0.5
  const relaxed = (side: 1 | -1): ArmPose => ({ shoulder: [side * swing * 0.8, 0, side * 0.2], elbow: -0.2 })
  return (
    <group>
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.13, 0.62, 0]} rotation={[-side * swing, 0, 0]}>
          <Limb length={0.58} radius={0.115} color={trousers} />
          <Blob size={[0.12, 0.085, 0.19]} position={[0, -0.535, 0.06]} color={COLORS.white} roughness={0.5} />
        </group>
      ))}
      <Blob size={[0.25, 0.16, 0.2]} position={[0, 0.64, 0]} color={trousers} />
      <mesh castShadow receiveShadow position={[0, 0.93, 0]} scale={[1, 1, 0.8]}>
        <capsuleGeometry args={[0.275, 0.18, 16, 48]} />
        <meshStandardMaterial color={sweater} roughness={0.85} />
      </mesh>
      {look === "woman" && (
        <mesh castShadow receiveShadow position={[0, 0.66, 0]} scale={[1, 1, 0.85]}>
          <cylinderGeometry args={[0.25, 0.35, 0.3, 48]} />
          <meshStandardMaterial color={sweater} roughness={0.85} />
        </mesh>
      )}
      <Arm side={-1} pose={pose.left ?? relaxed(-1)} sleeve={sweater}>
        {leftHand}
      </Arm>
      <Arm side={1} pose={pose.right ?? relaxed(1)} sleeve={sweater}>
        {rightHand}
      </Arm>
      <Limb length={0.22} radius={0.09} color={NATURE.skin} position={[0, 1.38, 0]} />
      <group position={[0, 1.6, 0.02]} rotation={head}>
        <Blob size={[0.3, 0.31, 0.29]} color={NATURE.skin} />
        {look === "woman" ? <LongHair /> : <ShortHair />}
        {[-1, 1].map((side) => (
          <group key={side}>
            {look === "woman" && (
              <Tube
                color={NATURE.nose}
                radius={0.007}
                points={[
                  [side * 0.128, 0.016 - blink * 0.012, 0.274],
                  [side * 0.143, 0.018 - blink * 0.013, 0.269],
                  [side * 0.156, 0.027 - blink * 0.02, 0.262],
                ]}
              />
            )}
            <Blob
              size={[0.03, Math.max(0.038 * (1 - blink), 0.005), 0.02]}
              position={[side * 0.105, 0.005, 0.273]}
              color={NATURE.nose}
              roughness={0.2}
            />
            <Blob size={[0.045, 0.028, 0.015]} position={[side * 0.17, -0.075, 0.236]} color={NATURE.pink} />
          </group>
        ))}
        <Blob size={[0.028, 0.026, 0.03]} position={[0, -0.045, 0.29]} color={NATURE.skin} />
        <Tube
          color={NATURE.nose}
          radius={0.011}
          points={[
            [-0.07, -0.115, 0.262],
            [0, -0.145, 0.262],
            [0.07, -0.115, 0.262],
          ]}
        />
      </group>
    </group>
  )
}
