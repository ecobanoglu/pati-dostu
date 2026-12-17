import { useMemo } from "react"
import { Object3D } from "three"

import { COLORS } from "./theme"

/** Gölge alanının ortası (x): hikâyenin başladığı yerle evin ortası. */
const CENTER = 3

/**
 * Işıklar: yumuşak ortam ışığı ve gölge düşüren güneş. Güneş kamerayı izlemez, bütün yolu birden kapsar — izleseydi
 * gölge kenarları yürüyüş boyunca titrerdi.
 */
function Lights() {
  const target = useMemo(() => new Object3D(), [])
  return (
    <>
      <hemisphereLight args={[COLORS.white, COLORS.ground, 2]} />
      <primitive object={target} position={[CENTER, 0, 0]} />
      <directionalLight
        target={target}
        position={[CENTER - 4, 7, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-radius={6}
        shadow-normalBias={0.04}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
    </>
  )
}

/** Her sahnenin ortak ortamı: açık mor zemin, ufukta zemine karışan sis, ışıklar ve gölge alan yer. */
export function Stage() {
  return (
    <>
      <color attach="background" args={[COLORS.smoke]} />
      <fog attach="fog" args={[COLORS.smoke, 11, 20]} />
      <Lights />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} />
      </mesh>
    </>
  )
}
