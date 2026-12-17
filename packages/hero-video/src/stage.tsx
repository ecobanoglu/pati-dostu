import { COLORS } from "./theme"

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
        shadow-normalBias={0.04}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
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
