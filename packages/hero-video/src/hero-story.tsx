import { useThree } from "@react-three/fiber"
import { ThreeCanvas } from "@remotion/three"
import { useLayoutEffect } from "react"
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion"

import { COLORS } from "./theme"

/** Patinin yürüdüğü yolun başı ve sonu (x ekseni). */
const PATH = { from: -2.6, to: 1.5 } as const
/** Yürüyüşün başladığı ve bittiği saniyeler. */
const WALK = { start: 3, end: 12 } as const
const STEP_COUNT = 9

/** Verilen saniyede patinin yol üzerindeki yeri. */
function walkX(second: number): number {
  return interpolate(second, [WALK.start, WALK.end], [PATH.from, PATH.to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  })
}

/** Kamera: patiyi hafifçe izler, sonda eve yaklaşır. Her kare yalnız kare numarasından hesaplanır (tekrarlanabilir). */
function CameraRig({ second }: { second: number }) {
  const camera = useThree((state) => state.camera)
  const zoom = interpolate(second, [0, 11, 14], [0, 0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  })
  const x = walkX(second) * 0.25 + zoom * 1.1
  useLayoutEffect(() => {
    camera.position.set(x, 3.4 - zoom * 0.6, 9.2 - zoom * 2)
    camera.lookAt(x, 1.1, 0)
  }, [camera, x, zoom])
  return null
}

/** Işıklar: yumuşak ortam ışığı ve gölge düşüren güneş. */
function Lights() {
  return (
    <>
      <hemisphereLight args={[COLORS.white, COLORS.ground, 2]} />
      <directionalLight
        position={[-4, 7, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={6}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
    </>
  )
}

/** Logodaki pati işareti (üç boyutlu): mor taban ve dört turuncu parmak. Deneme sahnesinde köpeğin yerini tutar. */
function Paw({ second }: { second: number }) {
  const moving = second > WALK.start && second < WALK.end
  const hop = moving ? Math.abs(Math.sin((second - WALK.start) * Math.PI * 1.5)) * 0.35 : 0
  const tilt = Math.sin(second * Math.PI) * (moving ? 0.08 : 0.04)
  const toes = [
    [-0.62, 0.55],
    [-0.23, 0.86],
    [0.23, 0.86],
    [0.62, 0.55],
  ] as const
  return (
    <group position={[walkX(second), 0.62 + hop, 0.6]} rotation={[0, 0.25, tilt]}>
      <mesh castShadow scale={[0.68, 0.52, 0.34]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial color={COLORS.purple} roughness={0.55} />
      </mesh>
      {toes.map(([x, y]) => (
        <mesh key={x} castShadow position={[x, y, 0]} rotation={[0, 0, -x * 0.5]} scale={[0.19, 0.25, 0.18]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial color={COLORS.orange} roughness={0.55} />
        </mesh>
      ))}
    </group>
  )
}

/** Yol boyunca, pati geçtikçe beliren izler. */
function Trail({ second }: { second: number }) {
  return Array.from({ length: STEP_COUNT }, (_, index) => {
    const x = PATH.from + ((PATH.to - PATH.from) * index) / STEP_COUNT
    const scale = interpolate(walkX(second) - x, [0.35, 0.7], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
    if (scale === 0) return null
    return (
      <mesh
        key={index}
        position={[x, 0.01, 0.6 + (index % 2 ? 0.18 : -0.18)]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={scale}
      >
        <circleGeometry args={[0.11, 32]} />
        <meshBasicMaterial color={COLORS.purple} transparent opacity={0.35} />
      </mesh>
    )
  })
}

/** Basit ev: pati ulaşınca penceresi yanar. */
function House({ second }: { second: number }) {
  const light = interpolate(second, [WALK.end, WALK.end + 0.8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  return (
    <group position={[2.6, 0, -0.9]} rotation={[0, -0.3, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[2, 1.8, 1.7]} />
        <meshStandardMaterial color={COLORS.white} roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.75, 1.15, 4]} />
        <meshStandardMaterial color={COLORS.orange} roughness={0.7} flatShading />
      </mesh>
      <mesh position={[-0.45, 0.6, 0.86]}>
        <boxGeometry args={[0.6, 1.2, 0.06]} />
        <meshStandardMaterial color={COLORS.purple} roughness={0.6} />
      </mesh>
      <mesh position={[0.5, 1.05, 0.86]}>
        <boxGeometry args={[0.55, 0.55, 0.06]} />
        <meshStandardMaterial color={COLORS.ink} emissive={COLORS.light} emissiveIntensity={light * 1.4} />
      </mesh>
    </group>
  )
}

/**
 * Anasayfa hero videosu. Şimdilik **deneme sahnesi** (1. adım): logodaki pati eve yürür, pencere yanar; üretim
 * akışını ve dosya boyutunu ölçmek için. Gerçek modeller ve beş sahnelik hikâye sonraki adımlarda.
 */
export function HeroStory() {
  const { width, height, fps } = useVideoConfig()
  const second = useCurrentFrame() / fps
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" flat camera={{ fov: 35, position: [0, 3.4, 9.2] }}>
      <color attach="background" args={[COLORS.smoke]} />
      <fog attach="fog" args={[COLORS.smoke, 11, 20]} />
      <CameraRig second={second} />
      <Lights />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} />
      </mesh>
      <Trail second={second} />
      <House second={second} />
      <Paw second={second} />
    </ThreeCanvas>
  )
}
