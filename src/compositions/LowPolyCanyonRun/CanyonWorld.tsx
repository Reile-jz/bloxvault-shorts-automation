import React, { useMemo } from 'react';
import * as THREE from 'three';
import { SPEED, createHighwayTexture, createSignTexture, createSkyTexture } from './assets';

// Endless-feeling low-poly desert canyon: sunset sky dome, warm terracotta
// fog, scrolling dual-lane highway, stepped mesas, saguaros, roadside signs,
// rockfall set-pieces and the collapsed-bridge gorge. Everything scrolls in +z
// past the hovering car (car at z = 0) via modular wrap. All instanced matrices
// update in the render body with needsUpdate = true — fully deterministic.

const SPAN = 220; // wrap span for scrolling scenery
const ROAD_LEN = 220;
const GAP_LEN = 26;
const GAP_PASS_FRAME = 505; // gorge center crosses the car mid-leap

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// Scroll a base z into the visible wrap window.
function wrapZ(base: number, scroll: number): number {
  return ((((base + scroll) % SPAN) + SPAN) % SPAN) - SPAN / 2;
}

// Rockfall set-pieces: pass frames land exactly on the audio whooshes
// (165 / 290 / 410) plus slalom + seal-the-road-behind boulders.
const BOULDERS: Array<{ pass: number; x: number; scale: number }> = [
  { pass: 165, x: -1.2, scale: 1.5 },
  { pass: 240, x: -3.3, scale: 1.3 },
  { pass: 290, x: 3.1, scale: 1.6 },
  { pass: 320, x: 3.3, scale: 1.25 },
  { pass: 410, x: -2.9, scale: 1.7 },
  { pass: 456, x: -1.1, scale: 1.5 },
  { pass: 463, x: 0.9, scale: 1.9 },
  { pass: 471, x: -0.3, scale: 1.4 },
  { pass: 479, x: 1.3, scale: 1.7 },
];

const SIGNS: Array<{ pass: number; side: number; line1: string; line2: string; accent: string }> = [
  { pass: 120, side: -1, line1: 'RED ROCK PASS', line2: '// DANGER', accent: '#f87171' },
  { pass: 370, side: 1, line1: 'BRIDGE OUT', line2: 'AHEAD', accent: '#facc15' },
  { pass: 435, side: -1, line1: 'NITRO', line2: 'READY', accent: '#fb923c' },
  { pass: 620, side: 1, line1: 'SUNSET', line2: 'OUTPOST', accent: '#fde68a' },
];

export function CanyonWorld({ frame }: { frame: number }) {
  // ---------- cached textures ----------
  const tex = useMemo(() => {
    const sky = createSkyTexture();
    const highway = createHighwayTexture();
    return {
      sky,
      highway,
      sign1: createSignTexture('RED ROCK PASS', '// DANGER', '#f87171'),
      sign2: createSignTexture('BRIDGE OUT', 'AHEAD', '#facc15'),
      sign3: createSignTexture('NITRO', 'READY', '#fb923c'),
      sign4: createSignTexture('SUNSET', 'OUTPOST', '#fde68a'),
    };
  }, []);

  // ---------- geometry ----------
  const geo = useMemo(() => {
    return {
      skyDome: new THREE.SphereGeometry(150, 24, 16),
      floor: new THREE.PlaneGeometry(320, 360),
      road: new THREE.PlaneGeometry(7.2, ROAD_LEN),
      post: new THREE.BoxGeometry(0.14, 0.95, 0.14),
      mesaT1: new THREE.BoxGeometry(1, 1, 1),
      mesaT2: new THREE.BoxGeometry(1, 1, 1),
      mesaT3: new THREE.BoxGeometry(1, 1, 1),
      cactusTrunk: new THREE.CylinderGeometry(0.26, 0.34, 2.4, 6),
      cactusArm: new THREE.CylinderGeometry(0.15, 0.17, 0.95, 6),
      rock: new THREE.IcosahedronGeometry(0.55, 0),
      boulder: new THREE.IcosahedronGeometry(1.6, 0),
      mote: new THREE.TetrahedronGeometry(0.09),
      trench: new THREE.BoxGeometry(26.4, 9, GAP_LEN),
      trenchWall: new THREE.BoxGeometry(0.8, 11, GAP_LEN + 8),
      brokenSlab: new THREE.BoxGeometry(7.4, 0.35, 4.2),
      signPost: new THREE.BoxGeometry(0.16, 2.5, 0.16),
      signPanel: new THREE.BoxGeometry(3.4, 1.7, 0.12),
    };
  }, []);

  // ---------- materials ----------
  const mats = useMemo(() => {
    return {
      floor: new THREE.MeshStandardMaterial({ color: '#9c5a44', flatShading: true, roughness: 1, metalness: 0 }),
      road: new THREE.MeshStandardMaterial({ map: null, roughness: 0.92, metalness: 0.05 }),
      post: new THREE.MeshStandardMaterial({ color: '#e8d9c8', flatShading: true, roughness: 0.8, metalness: 0.1 }),
      mesa1: new THREE.MeshStandardMaterial({ color: '#b86b4b', flatShading: true, roughness: 0.95, metalness: 0 }),
      mesa2: new THREE.MeshStandardMaterial({ color: '#c97a57', flatShading: true, roughness: 0.95, metalness: 0 }),
      mesa3: new THREE.MeshStandardMaterial({ color: '#a35638', flatShading: true, roughness: 0.95, metalness: 0 }),
      cactus: new THREE.MeshStandardMaterial({ color: '#4d8b55', flatShading: true, roughness: 0.85, metalness: 0 }),
      rock: new THREE.MeshStandardMaterial({ color: '#7a4a38', flatShading: true, roughness: 1, metalness: 0 }),
      boulder: new THREE.MeshStandardMaterial({ color: '#a35638', flatShading: true, roughness: 1, metalness: 0 }),
      mote: new THREE.MeshBasicMaterial({ color: '#f5d9a8', toneMapped: false, transparent: true, opacity: 0.65 }),
      trench: new THREE.MeshStandardMaterial({ color: '#4a2a22', flatShading: true, roughness: 1, metalness: 0 }),
      trenchWall: new THREE.MeshStandardMaterial({ color: '#7a4534', flatShading: true, roughness: 1, metalness: 0 }),
      brokenSlab: new THREE.MeshStandardMaterial({ color: '#5e4947', flatShading: true, roughness: 0.95, metalness: 0.05 }),
      signPost: new THREE.MeshStandardMaterial({ color: '#4a382e', flatShading: true, roughness: 0.9, metalness: 0.1 }),
      signBack: new THREE.MeshStandardMaterial({ color: '#241c28', flatShading: true, roughness: 0.85, metalness: 0.1 }),
      signFronts: [
        new THREE.MeshStandardMaterial({ map: null, roughness: 0.85, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ map: null, roughness: 0.85, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ map: null, roughness: 0.85, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ map: null, roughness: 0.85, metalness: 0.1 }),
      ],
    };
  }, []);

  useMemo(() => {
    mats.road.map = tex.highway;
    mats.road.needsUpdate = true;
    // Wire the cached sign textures into the pre-made front materials.
    const maps = [tex.sign1, tex.sign2, tex.sign3, tex.sign4];
    for (let i = 0; i < 4; i++) {
      mats.signFronts[i].map = maps[i];
      mats.signFronts[i].needsUpdate = true;
    }
  }, [mats, tex]);

  // ---------- instanced meshes ----------
  const inst = useMemo(() => {
    const dummy = new THREE.Object3D();
    const make = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
      const mesh = new THREE.InstancedMesh(g, m, n);
      mesh.frustumCulled = false;
      return mesh;
    };
    const mesas1 = make(geo.mesaT1, mats.mesa1, 26);
    const mesas2 = make(geo.mesaT2, mats.mesa2, 26);
    const mesas3 = make(geo.mesaT3, mats.mesa3, 26);
    const trunks = make(geo.cactusTrunk, mats.cactus, 35);
    const arms = make(geo.cactusArm, mats.cactus, 70);
    const rocks = make(geo.rock, mats.rock, 40);
    const posts = make(geo.post, mats.post, 28);
    const motes = make(geo.mote, mats.mote, 90);

    // Seeded layout data (deterministic).
    const mesaData: Array<{ side: number; x: number; z: number; s: number; h: number; tint: number }> = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      mesaData.push({
        side,
        x: side * (14 + hash(i * 3.7) * 42),
        z: (i / 26) * SPAN + hash(i * 9.1) * 6,
        s: 9 + hash(i * 5.3) * 11,
        h: 5 + hash(i * 7.9) * 6,
        tint: hash(i * 11.3),
      });
    }
    // Per-instance color variation on the mesa base tier.
    const c = new THREE.Color();
    for (let i = 0; i < 26; i++) {
      const t = mesaData[i].tint;
      c.setRGB(0.72 + t * 0.08, 0.42 + t * 0.06, 0.29 + t * 0.05);
      mesas1.setColorAt(i, c);
    }
    if (mesas1.instanceColor) mesas1.instanceColor.needsUpdate = true;

    const cactusData: Array<{ x: number; z: number; s: number; lean: number; a1: number; a2: number }> = [];
    for (let i = 0; i < 35; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      cactusData.push({
        x: side * (5.2 + hash(i * 4.1) * 6.5),
        z: (i / 35) * SPAN + hash(i * 8.7) * 5,
        s: 0.7 + hash(i * 6.1) * 0.8,
        lean: (hash(i * 2.3) - 0.5) * 0.16,
        a1: hash(i * 12.9),
        a2: hash(i * 14.7),
      });
    }
    const rockData: Array<{ x: number; z: number; s: number; ry: number }> = [];
    for (let i = 0; i < 40; i++) {
      const side = hash(i * 17.3) > 0.5 ? -1 : 1;
      rockData.push({
        x: side * (4.6 + hash(i * 19.1) * 8),
        z: (i / 40) * SPAN + hash(i * 21.7) * 4,
        s: 0.4 + hash(i * 23.9) * 1.1,
        ry: hash(i * 25.1) * Math.PI * 2,
      });
    }
    const moteData: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 90; i++) {
      moteData.push([
        (hash(i * 31.7) - 0.5) * 26,
        0.5 + hash(i * 33.1) * 5,
        (i / 90) * SPAN,
        hash(i * 37.3) * Math.PI * 2,
      ]);
    }
    return { dummy, mesas1, mesas2, mesas3, trunks, arms, rocks, posts, motes, mesaData, cactusData, rockData, moteData };
  }, [geo, mats]);

  // ---------- per-frame instanced updates (render body) ----------
  const dummy = inst.dummy;
  const scroll = frame * SPEED;

  for (let i = 0; i < 26; i++) {
    const d = inst.mesaData[i];
    const z = wrapZ(d.z, scroll);
    const s = d.s;
    dummy.rotation.set(0, d.tint * 0.6, 0);
    dummy.position.set(d.x, d.h / 2, z);
    dummy.scale.set(s, d.h, s * (0.8 + d.tint * 0.5));
    dummy.updateMatrix();
    inst.mesas1.setMatrixAt(i, dummy.matrix);
    dummy.position.set(d.x, d.h + (d.h * 0.45) / 2, z);
    dummy.scale.set(s * 0.66, d.h * 0.45, s * (0.8 + d.tint * 0.5) * 0.66);
    dummy.updateMatrix();
    inst.mesas2.setMatrixAt(i, dummy.matrix);
    dummy.position.set(d.x, d.h + d.h * 0.45 + (d.h * 0.3) / 2, z);
    dummy.scale.set(s * 0.42, d.h * 0.3, s * (0.8 + d.tint * 0.5) * 0.42);
    dummy.updateMatrix();
    inst.mesas3.setMatrixAt(i, dummy.matrix);
  }
  inst.mesas1.instanceMatrix.needsUpdate = true;
  inst.mesas2.instanceMatrix.needsUpdate = true;
  inst.mesas3.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 35; i++) {
    const d = inst.cactusData[i];
    const z = wrapZ(d.z, scroll);
    dummy.rotation.set(0, 0, d.lean);
    dummy.position.set(d.x, 1.2 * d.s, z);
    dummy.scale.set(d.s, d.s, d.s);
    dummy.updateMatrix();
    inst.trunks.setMatrixAt(i, dummy.matrix);
    // Two arms: nub out + raised forearm (one instanced mesh, 2 per cactus).
    for (let a = 0; a < 2; a++) {
      const side = a === 0 ? -1 : 1;
      const h = a === 0 ? d.a1 : d.a2;
      const armY = 1.1 + h * 0.9;
      dummy.rotation.set(0, 0, side * -1.35);
      dummy.position.set(d.x + side * 0.42 * d.s, armY * d.s, z);
      dummy.scale.set(d.s * 0.9, d.s, d.s * 0.9);
      dummy.updateMatrix();
      inst.arms.setMatrixAt(i * 2 + a, dummy.matrix);
    }
  }
  inst.trunks.instanceMatrix.needsUpdate = true;
  inst.arms.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 40; i++) {
    const d = inst.rockData[i];
    const z = wrapZ(d.z, scroll);
    dummy.rotation.set(0, d.ry, 0.2 * hash(i));
    dummy.position.set(d.x, d.s * 0.3, z);
    dummy.scale.set(d.s, d.s * 0.8, d.s);
    dummy.updateMatrix();
    inst.rocks.setMatrixAt(i, dummy.matrix);
  }
  inst.rocks.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = wrapZ((i / 28) * SPAN, scroll);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(side * 4.05, 0.475, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.posts.setMatrixAt(i, dummy.matrix);
  }
  inst.posts.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 90; i++) {
    const [mx, my, mz, ph] = inst.moteData[i];
    const z = wrapZ(mz, scroll * 0.92);
    dummy.rotation.set(frame * 0.02 + ph, ph, 0);
    dummy.position.set(
      mx + Math.sin(frame * 0.03 + ph) * 0.8,
      my + Math.sin(frame * 0.045 + ph * 2) * 0.5,
      z,
    );
    const s = 0.7 + 0.6 * hash(i * 3.3);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.motes.setMatrixAt(i, dummy.matrix);
  }
  inst.motes.instanceMatrix.needsUpdate = true;

  // Scrolling highway texture (dashes stream toward the camera).
  tex.highway.offset.y = ((frame * SPEED) / (ROAD_LEN / 30)) % 1;

  // Collapsed-bridge gorge position (crosses the car mid-leap).
  const gapZ = -SPEED * GAP_PASS_FRAME + scroll;
  const gapVisible = frame >= 340;

  return (
    <group>
      {/* Sunset gradient sky dome (BackSide, unfogged) */}
      <mesh geometry={geo.skyDome} position={[0, 0, -20]}>
        <meshBasicMaterial map={tex.sky} side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>

      {/* Terracotta desert floor */}
      <mesh geometry={geo.floor} material={mats.floor} position={[0, 0, -30]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Desert highway with golden dashes */}
      <mesh geometry={geo.road} material={mats.road} position={[0, 0.04, -10]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Collapsed bridge gorge (345+): dark slab over the road + canyon walls */}
      <group visible={gapVisible}>
        <mesh geometry={geo.trench} material={mats.trench} position={[0, -4.42, gapZ]} />
        <mesh geometry={geo.trenchWall} material={mats.trenchWall} position={[-13.4, -4.4, gapZ]} />
        <mesh geometry={geo.trenchWall} material={mats.trenchWall} position={[13.4, -4.4, gapZ]} />
        <mesh
          geometry={geo.brokenSlab}
          material={mats.brokenSlab}
          position={[0, 0.12, gapZ - GAP_LEN / 2 - 1.6]}
          rotation={[-0.42, 0, 0.06]}
        />
        <mesh
          geometry={geo.brokenSlab}
          material={mats.brokenSlab}
          position={[0, 0.12, gapZ + GAP_LEN / 2 + 1.6]}
          rotation={[0.38, 0, -0.05]}
        />
      </group>

      {/* Mesas / cacti / rocks / posts / motes */}
      <primitive object={inst.mesas1} />
      <primitive object={inst.mesas2} />
      <primitive object={inst.mesas3} />
      <primitive object={inst.trunks} />
      <primitive object={inst.arms} />
      <primitive object={inst.rocks} />
      <primitive object={inst.posts} />
      <primitive object={inst.motes} />

      {/* Rockfall set-pieces (fall exactly on the whoosh frames) */}
      {BOULDERS.map((b, i) => {
        const fallStart = b.pass - 45;
        if (frame < fallStart) return null;
        const z = -SPEED * b.pass + scroll;
        const rest = 0.85 * b.scale;
        const y = Math.max(rest, 3.4 - (frame - fallStart) * 0.075);
        return (
          <mesh
            key={`bld${i}`}
            geometry={geo.boulder}
            material={mats.boulder}
            position={[b.x, y, z]}
            rotation={[frame * 0.014 + i, i * 1.9, 0.3 * hash(i * 2.7)]}
            scale={[b.scale, b.scale * 0.9, b.scale]}
          />
        );
      })}

      {/* Roadside story signs (outer shoulder, angled ~25 deg toward camera) */}
      {SIGNS.map((s, i) => {
        const z = -SPEED * s.pass + scroll;
        if (z > 40 || z < -140) return null;
        const rotationY = s.side < 0 ? Math.PI / 2 + 0.4363 : -Math.PI / 2 - 0.4363;
        const signMats = [
          mats.signBack,
          mats.signBack,
          mats.signBack,
          mats.signBack,
          mats.signFronts[i],
          mats.signBack,
        ];
        return (
          <group key={`sign${i}`} position={[s.side * 7.5, 0, z]} rotation={[0, rotationY, 0]}>
            <mesh geometry={geo.signPost} material={mats.signPost} position={[0, 1.25, 0]} />
            <mesh geometry={geo.signPanel} material={signMats} position={[0, 2.55, 0]} />
          </group>
        );
      })}

      {/* Warm terracotta fog so distant mesas melt into golden haze */}
      <fog attach="fog" args={['#d9826c', 32, 115]} />
    </group>
  );
}
