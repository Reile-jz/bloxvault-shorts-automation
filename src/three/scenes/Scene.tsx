import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { interpolate, spring } from 'remotion';
import { Protagonist } from '../../components/characters/Protagonist';
import { Zombie } from '../../components/characters/Zombie';
import { Bedroom } from '../../components/environments/Bedroom';
import { Street } from '../../components/environments/Street';
import { CameraRig } from '../../components/cameras/CameraRig';
import { Lighting } from '../../scenes/Lighting';

interface SceneProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
  overallProgress: number;
}

export function Scene({ 
  frame, 
  shot1Progress, 
  shot2Progress, 
  shot3Progress, 
  shot4Progress, 
  shot5Progress, 
  overallProgress 
}: SceneProps) {
  return (
    <>
      <Lighting 
        frame={frame} 
        shot1Progress={shot1Progress} 
        shot2Progress={shot2Progress} 
        shot3Progress={shot3Progress} 
        shot4Progress={shot4Progress} 
        shot5Progress={shot5Progress} 
      />
      <Bedroom />
      <Street />
      <Protagonist 
        frame={frame} 
        shot1Progress={shot1Progress} 
        shot2Progress={shot2Progress} 
        shot3Progress={shot3Progress} 
        shot4Progress={shot4Progress} 
        shot5Progress={shot5Progress} 
        overallProgress={overallProgress} 
      />
      <Zombie 
        frame={frame} 
        shot1Progress={shot1Progress} 
        shot2Progress={shot2Progress} 
        shot3Progress={shot3Progress} 
        shot4Progress={shot4Progress} 
        shot5Progress={shot5Progress} 
        overallProgress={overallProgress} 
      />
      <CameraRig 
        frame={frame} 
        shot1Progress={shot1Progress} 
        shot2Progress={shot2Progress} 
        shot3Progress={shot3Progress} 
        shot4Progress={shot4Progress} 
        shot5Progress={shot5Progress} 
        overallProgress={overallProgress} 
      />
    </>
  );
}