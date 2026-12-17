import { Composition } from "remotion"

import { HeroStory } from "./hero-story"
import { MODEL_VIEWS, ModelSheet } from "./model-sheet"
import { ROUNDS, VIDEO } from "./theme"

/** Remotion'a üretilebilecek videoları tanıtır: anasayfa hero hikâyesi ve modelleri tek tek inceleme çizelgesi. */
export function Root() {
  return (
    <>
      <Composition
        id="HeroStory"
        component={HeroStory}
        width={VIDEO.width}
        height={VIDEO.height}
        fps={VIDEO.fps}
        durationInFrames={ROUNDS.length * VIDEO.seconds * VIDEO.fps}
      />
      <Composition
        id="Models"
        component={ModelSheet}
        width={VIDEO.width}
        height={VIDEO.height}
        fps={VIDEO.fps}
        durationInFrames={MODEL_VIEWS.length}
      />
    </>
  )
}
