import { useThree } from "@react-three/fiber"
import { ThreeCanvas } from "@remotion/three"
import { useLayoutEffect, type ReactNode } from "react"
import { useCurrentFrame, useVideoConfig } from "remotion"

import { House } from "./models/house"
import type { Vec3 } from "./models/parts"
import { Person } from "./models/person"
import { Pet, type Species } from "./models/pet"
import { ApprovalStamp, Heart, ListingCard, MessageBubble, PawPrint, Phone } from "./models/props"
import { Stage } from "./stage"
import { COLORS } from "./theme"

interface ModelView {
  camera: Vec3
  target: Vec3
  content: ReactNode
}

/** Bir hayvanın oturan ve yürüyen hâli yan yana. */
function PetPoses({ species }: { species: Species }) {
  return (
    <>
      <group position={[-0.85, 0, 0]} rotation={[0, 0.35, 0]}>
        <Pet species={species} pose={{ sit: 1, wag: 0.3, head: [0, 0, 0.1] }} />
      </group>
      <group position={[0.85, 0, 0]} rotation={[0, 1.15, 0]}>
        <Pet species={species} pose={{ stride: 1.2, head: [0, -0.4, 0] }} />
      </group>
    </>
  )
}

/** Onay damgalı ilan kartı. */
function ApprovedCard({ species }: { species: Species }) {
  return (
    <>
      <ListingCard species={species} />
      <group position={[0.75, 0.95, 0.15]} rotation={[0, 0, -0.2]}>
        <ApprovalStamp />
      </group>
    </>
  )
}

/** Her kare bir görünüm: `pnpm still Models out/model.png --frame=N`. */
export const MODEL_VIEWS: ModelView[] = [
  // 0 — hepsi bir arada (oranlar)
  {
    camera: [0, 2.6, 11.5],
    target: [0, 1.35, 0],
    content: (
      <>
        <group position={[1.7, 0, -1.6]} rotation={[0, -0.25, 0]}>
          <House light={1} door={0.8} />
        </group>
        <group position={[-0.65, 0, 1.2]} rotation={[0, 0.2, 0]}>
          <Person pose={{ right: { shoulder: [0, 0, 2.5], elbow: -0.3 } }} />
        </group>
        <group position={[0.45, 0, 2]} rotation={[0, -0.3, 0]}>
          <Pet species="dog" pose={{ sit: 1, wag: 0.3, head: [0, 0, 0.1] }} />
        </group>
        <group position={[1.5, 0, 2.2]} rotation={[0, -0.45, 0]}>
          <Pet species="cat" pose={{ sit: 1, wag: -0.1 }} />
        </group>
        <group position={[-2.45, 1.5, 0.6]} rotation={[0, 0.3, 0]}>
          <ApprovedCard species="dog" />
        </group>
      </>
    ),
  },
  // 1 — köpek, 2 — kedi
  { camera: [0, 1.5, 5.6], target: [0, 0.72, 0], content: <PetPoses species="dog" /> },
  { camera: [0, 1.5, 5.6], target: [0, 0.72, 0], content: <PetPoses species="cat" /> },
  // 3 — kadın: selam veren ve yürüyen (erkek 0. karede)
  {
    camera: [0, 1.7, 6.4],
    target: [0, 1, 0],
    content: (
      <>
        <group position={[-0.8, 0, 0]} rotation={[0, 0.2, 0]}>
          <Person look="woman" sweater={COLORS.orange} pose={{ right: { shoulder: [0, 0, 2.5], elbow: -0.3 } }} />
        </group>
        <group position={[0.85, 0, 0]} rotation={[0, -0.8, 0]}>
          <Person look="woman" sweater={COLORS.orange} pose={{ stride: 1.2 }} />
        </group>
      </>
    ),
  },
  // 4 — telefon ve ilan kartı
  {
    camera: [0, 1.6, 6.2],
    target: [0, 1.3, 0],
    content: (
      <>
        <group position={[-1.15, 1.3, 0]} rotation={[0, 0.3, 0]}>
          <Phone species="dog" />
        </group>
        <group position={[0.75, 1.35, 0]} rotation={[0, -0.25, 0]}>
          <ApprovedCard species="cat" />
        </group>
      </>
    ),
  },
  // 5 — ev
  {
    camera: [-1.4, 2.6, 9],
    target: [0, 1.6, 0],
    content: (
      <group rotation={[0, -0.2, 0]}>
        <House light={1} door={0.8} />
      </group>
    ),
  },
  // 6 — kalp, mesaj balonu, pati izi
  {
    camera: [0, 1.6, 4.4],
    target: [0, 0.75, 0],
    content: (
      <>
        <group position={[-0.8, 1, 0]} rotation={[0, 0.3, 0]}>
          <Heart />
        </group>
        <group position={[0.55, 1.05, 0]} rotation={[0, -0.3, 0]}>
          <MessageBubble />
        </group>
        {[0, 1, 2, 3].map((index) => (
          <group
            key={index}
            position={[-0.75 + index * 0.45, 0.01, 0.9 + (index % 2) * 0.22]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <PawPrint />
          </group>
        ))}
      </>
    ),
  },
]

/** Kamerayı görünümün bakış noktasına yöneltir. */
function ViewCamera({ view }: { view: ModelView }) {
  const camera = useThree((state) => state.camera)
  useLayoutEffect(() => {
    camera.position.set(...view.camera)
    camera.lookAt(...view.target)
  }, [camera, view])
  return null
}

/** Modelleri hareketsiz inceleme çizelgesi (videoya girmez); kare numarası görünümü seçer. */
export function ModelSheet() {
  const { width, height } = useVideoConfig()
  const view = MODEL_VIEWS[useCurrentFrame()]
  if (!view) return null
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" flat camera={{ fov: 35, position: view.camera }}>
      <Stage />
      <ViewCamera view={view} />
      {view.content}
    </ThreeCanvas>
  )
}
