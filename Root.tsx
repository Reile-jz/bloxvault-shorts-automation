import { Composition, registerRoot } from 'remotion';
import { makeMorningEverythingChangedComposition } from './src/compositions/TheMorningEverythingChanged';
import { NeverTrustTheRedDoor } from './src/compositions/NeverTrustTheRedDoor/NeverTrustTheRedDoor';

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
  </>
));
