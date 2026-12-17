import { Composition } from "remotion"

import { HeroStory } from "./hero-story"
import { VIDEO } from "./theme"

/** Remotion'a üretilebilecek videoları tanıtır: şimdilik yalnız anasayfa hero hikâyesi. */
export function Root() {
  return (
    <Composition
      id="HeroStory"
      component={HeroStory}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.seconds * VIDEO.fps}
    />
  )
}
