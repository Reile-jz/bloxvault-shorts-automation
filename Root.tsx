import { Composition, registerRoot } from 'remotion';
import { makeMorningEverythingChangedComposition } from './src/compositions/TheMorningEverythingChanged';
import { NeverTrustTheRedDoor } from './src/compositions/NeverTrustTheRedDoor/NeverTrustTheRedDoor';
import { LastTrainAt3AM } from './src/compositions/LastTrainAt3AM/LastTrainAt3AM';
import { LowPolyCanyonRun } from './src/compositions/LowPolyCanyonRun/LowPolyCanyonRun';
import { SolarConvoy48 } from './src/compositions/SolarConvoy48/SolarConvoy48';
import { MetaMuse } from './src/compositions/MetaMuse/MetaMuse';
import {
  FPS as META_MUSE_FPS,
  HEIGHT as META_MUSE_HEIGHT,
  TOTAL_FRAMES as META_MUSE_FRAMES,
  WIDTH as META_MUSE_WIDTH,
} from './src/compositions/MetaMuse/timeline';

registerRoot(() => (
  <>
    {makeMorningEverythingChangedComposition()}
    <Composition
      id="never-trust-the-red-door"
      component={NeverTrustTheRedDoor}
      durationInFrames={600}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="last-train-at-3am"
      component={LastTrainAt3AM}
      durationInFrames={660}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="low-poly-canyon-run"
      component={LowPolyCanyonRun}
      durationInFrames={720}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="solar-convoy-48"
      component={SolarConvoy48}
      durationInFrames={1440}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="meta-muse"
      component={MetaMuse}
      durationInFrames={META_MUSE_FRAMES}
      fps={META_MUSE_FPS}
      width={META_MUSE_WIDTH}
      height={META_MUSE_HEIGHT}
    />
  </>
));
