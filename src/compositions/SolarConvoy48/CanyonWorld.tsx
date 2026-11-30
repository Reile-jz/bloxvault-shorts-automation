import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  FINAL_DIST,
  GAP_Z_AT_ZERO,
  SPIRE_IGNITE,
  SPEED,
  createHighwayTexture,
  createOutpostWindowTexture,
  createSkyTexture,
  createSolarPanelTexture,
  storyDist,
} from './assets';

// "solar-convoy-48" world: sunset canyon stage (sky dome, terracotta floor,
// scrolling highway, stepped mesas, saguaros), the Act 1 relay outpost, the
// 45-unit Devil's Gorge chasm with broken bridge girders, and the Act 5
// Outpost Dawn settlement whose reactor spire ignites at frame 1260.
// All instanced matrices update in the render body with needsUpdate = true.

const SPAN = 200;
const ROAD_LEN = 260;
const GAP_LEN = 45;
const ABYSS_Y = -20;

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

function wrapZ(base: number, scroll: number): number {
  return ((((base + scroll) % SPAN) + SPAN) % SPAN) - SPAN / 2;
}

export function CanyonWorld({ frame }: { frame: number }) {
  // ---------- cached textures ----------
  const tex = useMemo(() => {
    return {
      sky: createSkyTexture(),
      highway: createHighwayTexture(),
      outpostDark: createOutpostWindowTexture(false),
      outpostLit: createOutpostWindowTexture(true),
      solar: createSolarPanelTexture(),
    };
  }, []);

  // ---------- geometry ----------
  const geo = useMemo(
    () => ({
      skyDome: new THREE.SphereGeometry(150, 24, 16),
      floor: new THREE.PlaneGeometry(340, 400),
      road: new THREE.PlaneGeometry(7.2, ROAD_LEN),
      post: new THREE.BoxGeometry(0.14, 0.95, 0.14),
      mesaT1: new THREE.BoxGeometry(1, 1, 1),
      mesaT2: new THREE.BoxGeometry(1, 1, 1),
      mesaT3: new THREE.BoxGeometry(1, 1, 1),
      cactusTrunk: new THREE.CylinderGeometry(0.26, 0.34, 2.4, 6),
      cactusArm: new THREE.CylinderGeometry(0.15, 0.17, 0.95, 6),
      rock: new THREE.IcosahedronGeometry(0.55, 0),
      mote: new THREE.TetrahedronGeometry(0.09),

      // Devil's Gorge
      trench: new THREE.BoxGeometry(33, 10, GAP_LEN),
      trenchWall: new THREE.BoxGeometry(1.2, 12, GAP_LEN + 10),
      abyss: new THREE.PlaneGeometry(46, GAP_LEN + 26),
      girder: new THREE.BoxGeometry(8.6, 0.4, 4.6),
      rebar: new THREE.CylinderGeometry(0.05, 0.05, 1.6, 4),

      // Relay outpost (Act 1)
      relayBase: new THREE.BoxGeometry(2.4, 0.5, 2.4),
      relayLeg: new THREE.BoxGeometry(0.16, 5.2, 0.16),
      relayBrace: new THREE.BoxGeometry(0.1, 2.6, 0.1),
      relayDish: new THREE.CylinderGeometry(1.25, 1.25, 0.12, 12),
      relayBeacon: new THREE.SphereGeometry(0.18, 8, 6),
      platform: new THREE.BoxGeometry(4.6, 0.32, 3.2),
      crate: new THREE.BoxGeometry(0.9, 0.7, 0.9),

      // Outpost Dawn (Act 5)
      building: new THREE.BoxGeometry(1, 1, 1),
      buildingRoof: new THREE.BoxGeometry(1, 1, 1),
      pad: new THREE.CylinderGeometry(3.2, 3.4, 0.18, 16),
      padRing: new THREE.TorusGeometry(2.7, 0.1, 6, 24),
      spireBase: new THREE.CylinderGeometry(2.0, 2.6, 1.0, 8),
      spireCore: new THREE.CylinderGeometry(0.85, 1.15, 12.0, 8),
      spireRing: new THREE.TorusGeometry(1.5, 0.12, 6, 16),
      spireCrown: new THREE.ConeGeometry(1.4, 2.6, 8),
      beam: new THREE.CylinderGeometry(1.5, 2.4, 70, 12, 1, true),
      beamCore: new THREE.CylinderGeometry(0.55, 0.9, 70, 8, 1, true),
      antenna: new THREE.CylinderGeometry(0.06, 0.08, 3.4, 5),
      panel: new THREE.BoxGeometry(2.4, 0.1, 1.4),
      lamp: new THREE.SphereGeometry(0.16, 6, 5),
    }),
    [],
  );

  // ---------- materials ----------
  const mats = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({ color: '#9c5a44', flatShading: true, roughness: 1, metalness: 0 }),
      road: new THREE.MeshStandardMaterial({ map: null, roughness: 0.92, metalness: 0.05 }),
      post: new THREE.MeshStandardMaterial({ color: '#e8d9c8', flatShading: true, roughness: 0.8, metalness: 0.1 }),
      mesa1: new THREE.MeshStandardMaterial({ color: '#b86b4b', flatShading: true, roughness: 0.95, metalness: 0 }),
      mesa2: new THREE.MeshStandardMaterial({ color: '#c97a57', flatShading: true, roughness: 0.95, metalness: 0 }),
      mesa3: new THREE.MeshStandardMaterial({ color: '#a35638', flatShading: true, roughness: 0.95, metalness: 0 }),
      cactus: new THREE.MeshStandardMaterial({ color: '#4d8b55', flatShading: true, roughness: 0.85, metalness: 0 }),
      rock: new THREE.MeshStandardMaterial({ color: '#7a4a38', flatShading: true, roughness: 1, metalness: 0 }),
      mote: new THREE.MeshBasicMaterial({ color: '#f5d9a8', toneMapped: false, transparent: true, opacity: 0.6 }),
      trench: new THREE.MeshStandardMaterial({ color: '#2a1713', flatShading: true, roughness: 1, metalness: 0 }),
      trenchWall: new THREE.MeshStandardMaterial({ color: '#6b3a2c', flatShading: true, roughness: 1, metalness: 0 }),
      abyss: new THREE.MeshStandardMaterial({ color: '#3a1f1a', flatShading: true, roughness: 1, metalness: 0 }),
      girder: new THREE.MeshStandardMaterial({ color: '#5e4947', flatShading: true, roughness: 0.95, metalness: 0.1 }),
      rebar: new THREE.MeshStandardMaterial({ color: '#8a7f74', flatShading: true, roughness: 0.6, metalness: 0.7 }),

      steel: new THREE.MeshStandardMaterial({ color: '#64748b', flatShading: true, roughness: 0.55, metalness: 0.6 }),
      steelDark: new THREE.MeshStandardMaterial({ color: '#334155', flatShading: true, roughness: 0.6, metalness: 0.55 }),
      beaconRed: new THREE.MeshBasicMaterial({ color: '#f87171', toneMapped: false }),
      beaconCyan: new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
      crate: new THREE.MeshStandardMaterial({ color: '#b45309', flatShading: true, roughness: 0.85, metalness: 0.05 }),

      outpost: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        map: null,
        emissive: '#ffffff',
        emissiveMap: null,
        emissiveIntensity: 0,
        roughness: 0.8,
        metalness: 0.25,
      }),
      roof: new THREE.MeshStandardMaterial({ color: '#475569', flatShading: true, roughness: 0.7, metalness: 0.35 }),
      pad: new THREE.MeshStandardMaterial({ color: '#3f4c5c', flatShading: true, roughness: 0.75, metalness: 0.4 }),
      padRing: new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
      spire: new THREE.MeshStandardMaterial({
        color: '#78350f',
        emissive: '#f59e0b',
        emissiveIntensity: 0.12,
        flatShading: true,
        roughness: 0.4,
        metalness: 0.65,
      }),
      spireGold: new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#fde047',
        emissiveIntensity: 0.2,
        flatShading: true,
        roughness: 0.3,
        metalness: 0.8,
      }),
      beam: new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        toneMapped: false,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      beamCore: new THREE.MeshBasicMaterial({
        color: '#a5f3fc',
        toneMapped: false,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      solar: new THREE.MeshStandardMaterial({
        color: '#0f3b5c',
        map: null,
        emissive: '#22d3ee',
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.6,
      }),
      lamp: new THREE.MeshBasicMaterial({ color: '#fde68a', toneMapped: false }),
    }),
    [],
  );

  useMemo(() => {
    mats.road.map = tex.highway;
    mats.road.needsUpdate = true;
    mats.outpost.map = tex.outpostDark;
    mats.outpost.emissiveMap = tex.outpostLit;
    mats.outpost.needsUpdate = true;
    mats.solar.map = tex.solar;
    mats.solar.needsUpdate = true;
  }, [mats, tex]);

  // ---------- lighting of the outpost windows (render-body mutation) ----------
  const ignite = Math.max(0, Math.min(1, (frame - SPIRE_IGNITE) / 24));
  const burn = frame >= SPIRE_IGNITE ? 1.9 : 0.02;
  mats.outpost.emissiveIntensity = 0.02 + ignite * burn;
  mats.spire.emissiveIntensity = 0.12 + ignite * 2.6;
  mats.spireGold.emissiveIntensity = 0.2 + ignite * 2.2;
  mats.beam.opacity = ignite * 0.34;
  mats.beamCore.opacity = ignite * 0.7;
  mats.padRing.color.set(ignite > 0.4 ? '#fde047' : '#22d3ee');

  // ---------- instanced scenery ----------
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
    const trunks = make(geo.cactusTrunk, mats.cactus, 34);
    const arms = make(geo.cactusArm, mats.cactus, 68);
    const rocks = make(geo.rock, mats.rock, 44);
    const posts = make(geo.post, mats.post, 30);
    const motes = make(geo.mote, mats.mote, 90);

    const mesaData: Array<{ x: number; z: number; s: number; h: number; tint: number }> = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      mesaData.push({
        // Canyon walls sit beyond |x| = 26 so every camera offset stays clear.
        x: side * (36 + hash(i * 3.7) * 40),
        z: (i / 26) * SPAN + hash(i * 9.1) * 6,
        s: 7 + hash(i * 5.3) * 9,
        h: 5 + hash(i * 7.9) * 7,
        tint: hash(i * 11.3),
      });
    }
    const c = new THREE.Color();
    for (let i = 0; i < 26; i++) {
      const t = mesaData[i].tint;
      c.setRGB(0.72 + t * 0.08, 0.42 + t * 0.06, 0.29 + t * 0.05);
      mesas1.setColorAt(i, c);
    }
    if (mesas1.instanceColor) mesas1.instanceColor.needsUpdate = true;

    const cactusData: Array<{ x: number; z: number; s: number; lean: number; a1: number; a2: number }> = [];
    for (let i = 0; i < 34; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      cactusData.push({
        x: side * (5.2 + hash(i * 4.1) * 7.5),
        z: (i / 34) * SPAN + hash(i * 8.7) * 5,
        s: 0.7 + hash(i * 6.1) * 0.9,
        lean: (hash(i * 2.3) - 0.5) * 0.16,
        a1: hash(i * 12.9),
        a2: hash(i * 14.7),
      });
    }
    const rockData: Array<{ x: number; z: number; s: number; ry: number }> = [];
    for (let i = 0; i < 44; i++) {
      const side = hash(i * 17.3) > 0.5 ? -1 : 1;
      rockData.push({
        x: side * (4.8 + hash(i * 19.1) * 9),
        z: (i / 44) * SPAN + hash(i * 21.7) * 4,
        s: 0.4 + hash(i * 23.9) * 1.2,
        ry: hash(i * 25.1) * Math.PI * 2,
      });
    }
    const moteData: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 90; i++) {
      moteData.push([
        (hash(i * 31.7) - 0.5) * 28,
        0.5 + hash(i * 33.1) * 5.5,
        (i / 90) * SPAN,
        hash(i * 37.3) * Math.PI * 2,
      ]);
    }
    return { dummy, mesas1, mesas2, mesas3, trunks, arms, rocks, posts, motes, mesaData, cactusData, rockData, moteData };
  }, [geo, mats]);

  const dummy = inst.dummy;
  const scroll = storyDist(frame);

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

  for (let i = 0; i < 34; i++) {
    const d = inst.cactusData[i];
    const z = wrapZ(d.z, scroll);
    dummy.rotation.set(0, 0, d.lean);
    dummy.position.set(d.x, 1.2 * d.s, z);
    dummy.scale.set(d.s, d.s, d.s);
    dummy.updateMatrix();
    inst.trunks.setMatrixAt(i, dummy.matrix);
    for (let a = 0; a < 2; a++) {
      const side = a === 0 ? -1 : 1;
      const h = a === 0 ? d.a1 : d.a2;
      dummy.rotation.set(0, 0, side * -1.35);
      dummy.position.set(d.x + side * 0.42 * d.s, (1.1 + h * 0.9) * d.s, z);
      dummy.scale.set(d.s * 0.9, d.s, d.s * 0.9);
      dummy.updateMatrix();
      inst.arms.setMatrixAt(i * 2 + a, dummy.matrix);
    }
  }
  inst.trunks.instanceMatrix.needsUpdate = true;
  inst.arms.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 44; i++) {
    const d = inst.rockData[i];
    const z = wrapZ(d.z, scroll);
    dummy.rotation.set(0, d.ry, 0.2 * hash(i));
    dummy.position.set(d.x, d.s * 0.3, z);
    dummy.scale.set(d.s, d.s * 0.8, d.s);
    dummy.updateMatrix();
    inst.rocks.setMatrixAt(i, dummy.matrix);
  }
  inst.rocks.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = wrapZ((i / 30) * SPAN, scroll);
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
    dummy.position.set(mx + Math.sin(frame * 0.03 + ph) * 0.8, my + Math.sin(frame * 0.045 + ph * 2) * 0.5, z);
    const s = 0.7 + 0.6 * hash(i * 3.3);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.motes.setMatrixAt(i, dummy.matrix);
  }
  inst.motes.instanceMatrix.needsUpdate = true;

  // Scrolling highway dashes.
  tex.highway.offset.y = (scroll / (ROAD_LEN / 30)) % 1;

  // Devil's Gorge position (centre crosses the car at the leap apex).
  const gapZ = scroll - GAP_Z_AT_ZERO;
  const gapVisible = gapZ > -170 && frame >= 700;

  // Outpost Dawn approaches then settles (car parked after frame 1230).
  const outpostZ = scroll - FINAL_DIST;
  const outpostVisible = frame >= 1080;

  // Relay outpost recedes once Kael launches.
  const relayZ = -11 - scroll;

  const spireTopY = 13.4;
  const beamScale = Math.max(0.001, ignite * (1 + 0.04 * Math.sin(frame * 0.5)));

  return (
    <group>
      {/* Sunset sky dome */}
      <mesh geometry={geo.skyDome} position={[0, 0, -20]}>
        <meshBasicMaterial map={tex.sky} side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>

      {/* Terracotta desert floor */}
      <mesh geometry={geo.floor} material={mats.floor} position={[0, -0.02, -40]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Desert highway */}
      <mesh geometry={geo.road} material={mats.road} position={[0, 0.04, -20]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Mesas / cacti / rocks / delineator posts / embers */}
      <primitive object={inst.mesas1} />
      <primitive object={inst.mesas2} />
      <primitive object={inst.mesas3} />
      <primitive object={inst.trunks} />
      <primitive object={inst.arms} />
      <primitive object={inst.rocks} />
      <primitive object={inst.posts} />
      <primitive object={inst.motes} />

      {/* ---------- Act 1: relay outpost ---------- */}
      <group position={[-9, 0, relayZ]} visible={relayZ > -150}>
        <mesh geometry={geo.platform} material={mats.steelDark} position={[0, 0.16, 0]} />
        <mesh geometry={geo.relayBase} material={mats.steel} position={[0, 0.5, 0]} />
        {[-1.05, 1.05].map((lx) => (
          <group key={`leg${lx}`}>
            <mesh geometry={geo.relayLeg} material={mats.steel} position={[lx, 3.1, -1.05]} rotation={[0, 0, -lx * 0.12]} />
            <mesh geometry={geo.relayLeg} material={mats.steel} position={[lx, 3.1, 1.05]} rotation={[0, 0, -lx * 0.12]} />
          </group>
        ))}
        {[1.8, 3.4, 4.8].map((y, i) => (
          <mesh key={`brace${i}`} geometry={geo.relayBrace} material={mats.steel} position={[0, y, 0]} rotation={[0, i * 0.7, Math.PI / 4]} />
        ))}
        <mesh geometry={geo.relayDish} material={mats.steel} position={[0, 5.8, 0]} rotation={[0.4, 0, 0]} />
        {[-1.3, 1.3].map((px, i) => (
          <mesh key={`beacon${i}`} geometry={geo.relayBeacon} material={i === 0 && frame % 60 < 30 ? mats.beaconRed : mats.beaconCyan} position={[px * 0.4, 6.2 + i * 0.3, 0]} />
        ))}
        {/* Roadside platform crates */}
        <mesh geometry={geo.crate} material={mats.crate} position={[-1.5, 0.65, 0.9]} rotation={[0, 0.4, 0]} />
        <mesh geometry={geo.crate} material={mats.crate} position={[-2.1, 0.55, 0.2]} rotation={[0, -0.2, 0]} scale={[0.8, 0.8, 0.8]} />
        <mesh geometry={geo.crate} material={mats.crate} position={[1.6, 0.6, 1.0]} rotation={[0, 0.9, 0]} scale={[0.9, 0.9, 0.9]} />
      </group>

      {/* ---------- Devil's Gorge ---------- */}
      <group visible={gapVisible}>
        {/* Dark chasm cut into the highway (top face sits just above the road) */}
        <mesh geometry={geo.trench} material={mats.trench} position={[0, -4.94, gapZ]} />
        <mesh geometry={geo.trenchWall} material={mats.trenchWall} position={[-16.4, -5.4, gapZ]} />
        <mesh geometry={geo.trenchWall} material={mats.trenchWall} position={[16.4, -5.4, gapZ]} />
        {/* Golden-misted abyss floor */}
        <mesh geometry={geo.abyss} material={mats.abyss} position={[0, ABYSS_Y, gapZ]} rotation={[-Math.PI / 2, 0, 0]} />
        {/* Broken concrete bridge girders jutting over the void */}
        {[-1, 1].map((side) =>
          [0, 1, 2].map((k) => (
            <group key={`girder${side}-${k}`}>
              <mesh
                geometry={geo.girder}
                material={mats.girder}
                position={[side * (4.6 + k * 0.5), 0.15 - k * 0.25, gapZ + side * (GAP_LEN / 2 - 1.2 + k * 1.1)]}
                rotation={[side * (0.35 + k * 0.12), side * 0.06 * k, side * (0.05 + k * 0.03)]}
              />
              <mesh
                geometry={geo.rebar}
                material={mats.rebar}
                position={[side * (7.9 + k * 0.4), 0.1 - k * 0.22, gapZ + side * (GAP_LEN / 2 - 2.4 + k * 1.0)]}
                rotation={[1.2, 0, side * 0.4]}
              />
            </group>
          )),
        )}
        {/* Warm haze rising from the abyss */}
        <mesh position={[0, -3.2, gapZ]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, GAP_LEN + 16]} />
          <meshBasicMaterial color="#f5a962" toneMapped={false} transparent opacity={0.14} />
        </mesh>
      </group>

      {/* ---------- Act 5: Outpost Dawn ---------- */}
      <group position={[0, 0, outpostZ]} visible={outpostVisible}>
        {/* Landing pad */}
        <mesh geometry={geo.pad} material={mats.pad} position={[0, 0.09, 1.5]} />
        <mesh geometry={geo.padRing} material={mats.padRing} position={[0, 0.2, 1.5]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geo.padRing} material={mats.padRing} position={[0, 0.2, 1.5]} rotation={[Math.PI / 2, 0, 0]} scale={[0.62, 0.62, 0.62]} />
        {/* Landing pad lamps */}
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return <mesh key={`lamp${i}`} geometry={geo.lamp} material={mats.lamp} position={[Math.cos(a) * 3.1, 0.3, 1.5 + Math.sin(a) * 3.1]} />;
        })}

        {/* 8 frontier buildings in two rows flanking the pad */}
        {[
          [-11, 0.9, -4, 5.2, 3.2, 4.2, 0.1],
          [-12.5, 1.1, 3, 4.4, 4.0, 4.6, -0.06],
          [-8.5, 0.8, 8.5, 4.4, 2.6, 3.4, 0.05],
          [-15.5, 1.3, 9.5, 5.6, 4.6, 4.8, 0.12],
          [11, 0.9, -4.5, 5.0, 3.0, 4.0, -0.08],
          [12.5, 1.2, 2.6, 4.6, 4.2, 4.4, 0.07],
          [8.8, 0.8, 8.6, 4.2, 2.8, 3.2, -0.04],
          [15.4, 1.1, 9.0, 5.4, 4.0, 4.6, -0.11],
        ].map(([bx, by, bz, w, h, d, rot], i) => (
          <group key={`bld${i}`} position={[bx, by, bz]} rotation={[0, rot, 0]}>
            <mesh geometry={geo.building} material={mats.outpost} scale={[w, h, d]} />
            <mesh geometry={geo.buildingRoof} material={mats.roof} position={[0, h / 2 + 0.12, 0]} scale={[w * 1.08, 0.24, d * 1.08]} />
            {/* Antenna + windows trim */}
            <mesh geometry={geo.antenna} material={mats.steel} position={[w * 0.3, h / 2 + 1.9, 0]} />
            {i % 2 === 0 ? (
              <mesh geometry={geo.panel} material={mats.solar} position={[0, h / 2 + 0.42, 0]} rotation={[0.28, 0, 0.08]} scale={[w / 3.2, 1, 1]} />
            ) : null}
          </group>
        ))}

        {/* Central Outpost Dawn Reactor Spire */}
        <group position={[0, 0, -7.5]}>
          <mesh geometry={geo.spireBase} material={mats.steelDark} position={[0, 0.5, 0]} />
          <mesh geometry={geo.spireCore} material={mats.spire} position={[0, 7.0, 0]} />
          <mesh geometry={geo.spireCrown} material={mats.spireGold} position={[0, spireTopY + 0.6, 0]} />
          {[2.2, 5.0, 8.2, 11.4].map((y, i) => (
            <mesh
              key={`iring${i}`}
              geometry={geo.spireRing}
              material={mats.spireGold}
              position={[0, y, 0]}
              rotation={[Math.PI / 2 + Math.sin(frame * 0.02 + i) * 0.08, 0, frame * 0.01 * (i + 1)]}
              scale={[1 - i * 0.12, 1 - i * 0.12, 1]}
            />
          ))}
          {/* Energy beam erupting at frame 1260 */}
          <group visible={ignite > 0.01}>
            <mesh geometry={geo.beam} material={mats.beam} position={[0, spireTopY + 34, 0]} scale={[1, beamScale, 1]} />
            <mesh geometry={geo.beamCore} material={mats.beamCore} position={[0, spireTopY + 34, 0]} scale={[1, beamScale, 1]} />
          </group>
        </group>
      </group>

      {/* Warm terracotta fog — distant mesas melt into golden haze */}
    </group>
  );
}
