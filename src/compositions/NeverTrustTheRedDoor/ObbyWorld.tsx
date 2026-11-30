import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate } from 'remotion';
import {
  CLAMP,
  FINAL_TILE,
  GAP_TILE,
  LANDING_TILE,
  PAD_TILE,
  PAD_Z,
  PORTAL_Z,
  SLAB_COUNT,
  SLAB_DROP_DEPTH,
  SLAB_FLASH_LEAD,
  TILE_COLORS,
  TILE_COUNT,
  TILE_DROPS,
  TILE_DROP_DEPTH,
  TILE_FLASH_LEAD,
  getDoorAngle,
  slabDropFrame,
  slabZ,
  tileZ,
} from './timeline';

// Roblox-style obby world: stone/neon corridor with the massive RED DOOR
// (Beat 1), floating color tiles over a plasma river that flash warning-red
// and drop right after the avatar passes them (Beats 2-3), the cyan jump pad,
// and the white/gold exit portal at the end.

interface ObbyWorldProps {
  frame: number;
}

interface WorldAssets {
  geo: {
    tile: THREE.BoxGeometry;
    tileEdge: THREE.EdgesGeometry;
    tileWarn: THREE.BoxGeometry;
    slab: THREE.BoxGeometry;
    slabEdge: THREE.EdgesGeometry;
    slabWarn: THREE.BoxGeometry;
    pillar: THREE.BoxGeometry;
    strip: THREE.BoxGeometry;
    door: THREE.BoxGeometry;
    doorEdge: THREE.EdgesGeometry;
    post: THREE.BoxGeometry;
    lintel: THREE.BoxGeometry;
    sign: THREE.BoxGeometry;
    pad: THREE.BoxGeometry;
    padEdge: THREE.EdgesGeometry;
    padRing: THREE.CylinderGeometry;
    portalPillar: THREE.BoxGeometry;
    portalTop: THREE.BoxGeometry;
    portalTopEdge: THREE.EdgesGeometry;
    portalGlow: THREE.CircleGeometry;
    lava: THREE.BoxGeometry;
  };
  mat: {
    slab: THREE.MeshStandardMaterial;
    pillar: THREE.MeshStandardMaterial;
    strip: THREE.MeshStandardMaterial;
    frame: THREE.MeshStandardMaterial;
    door: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    edge: THREE.LineBasicMaterial;
    tile: THREE.MeshStandardMaterial[];
    tileEdge: THREE.LineBasicMaterial[];
    lava: THREE.MeshStandardMaterial;
  };
}

export function ObbyWorld({ frame }: ObbyWorldProps) {
  const assets = useMemo<WorldAssets>(() => {
    const tile = new THREE.BoxGeometry(2.6, 0.35, 1.5);
    const slab = new THREE.BoxGeometry(6.4, 0.3, 1.6);
    const door = new THREE.BoxGeometry(4.2, 5.2, 0.35);
    const pad = new THREE.BoxGeometry(1.7, 0.28, 1.7);
    const portalTop = new THREE.BoxGeometry(4.5, 0.5, 0.5);
    return {
      geo: {
        tile,
        tileEdge: new THREE.EdgesGeometry(tile, 12),
        tileWarn: new THREE.BoxGeometry(2.62, 0.06, 1.52),
        slab,
        slabEdge: new THREE.EdgesGeometry(slab, 12),
        slabWarn: new THREE.BoxGeometry(6.42, 0.06, 1.62),
        pillar: new THREE.BoxGeometry(0.9, 4.6, 0.9),
        strip: new THREE.BoxGeometry(0.14, 0.14, 11),
        door,
        doorEdge: new THREE.EdgesGeometry(door, 12),
        post: new THREE.BoxGeometry(0.7, 5.6, 0.8),
        lintel: new THREE.BoxGeometry(5.5, 0.8, 0.8),
        sign: new THREE.BoxGeometry(3.2, 0.8, 0.16),
        pad,
        padEdge: new THREE.EdgesGeometry(pad, 12),
        padRing: new THREE.CylinderGeometry(1.05, 1.05, 0.06, 24),
        portalPillar: new THREE.BoxGeometry(0.5, 4.8, 0.5),
        portalTop,
        portalTopEdge: new THREE.EdgesGeometry(portalTop, 12),
        portalGlow: new THREE.CircleGeometry(1.75, 32),
        lava: new THREE.BoxGeometry(90, 1.2, 80),
      },
      mat: {
        slab: new THREE.MeshStandardMaterial({ color: '#5b6478', roughness: 0.85, metalness: 0.08 }),
        pillar: new THREE.MeshStandardMaterial({ color: '#454d63', roughness: 0.8, metalness: 0.1 }),
        strip: new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#22d3ee', emissiveIntensity: 1.6 }),
        frame: new THREE.MeshStandardMaterial({ color: '#3b4258', roughness: 0.75, metalness: 0.15 }),
        door: new THREE.MeshStandardMaterial({
          color: '#ef4444',
          roughness: 0.35,
          metalness: 0.25,
          emissive: '#7f1d1d',
          emissiveIntensity: 0.35,
        }),
        gold: new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          roughness: 0.25,
          metalness: 0.85,
          emissive: '#f59e0b',
          emissiveIntensity: 0.5,
        }),
        edge: new THREE.LineBasicMaterial({ color: '#0d0d1a' }),
        tile: TILE_COLORS.map(
          (c) =>
            new THREE.MeshStandardMaterial({
              color: c,
              roughness: 0.4,
              metalness: 0.15,
              emissive: c,
              emissiveIntensity: 0.22,
            }),
        ),
        tileEdge: TILE_COLORS.map((c) => new THREE.LineBasicMaterial({ color: c })),
        lava: new THREE.MeshStandardMaterial({
          color: '#7f1d1d',
          emissive: '#f97316',
          emissiveIntensity: 1.15,
          roughness: 1,
          metalness: 0,
        }),
      },
    };
  }, []);

  const signTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#140b2e';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 492, 108);
      ctx.font = '900 74px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#ff5252';
      ctx.fillText('EXIT?', 256, 68);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <group>
      <Corridor frame={frame} assets={assets} />
      <RedDoor frame={frame} assets={assets} signTexture={signTexture} />
      {/* Obby tiles: skip the pad slot (own component) and the gap slot */}
      {Array.from({ length: TILE_COUNT }, (_, i) =>
        i === PAD_TILE || i === GAP_TILE ? null : (
          <ObbyTile key={i} index={i} frame={frame} assets={assets} />
        ),
      )}
      <JumpPad frame={frame} assets={assets} />
      <Portal frame={frame} assets={assets} />
      <Lava frame={frame} assets={assets} />
    </group>
  );
}

// ---------- Stone corridor (collapsing from the door side) ----------

function Corridor({ frame, assets }: { frame: number; assets: WorldAssets }) {
  const { geo, mat } = assets;
  return (
    <group>
      {Array.from({ length: SLAB_COUNT }, (_, k) => {
        const dropFrame = slabDropFrame(k);
        const flash = interpolate(
          frame,
          [dropFrame - SLAB_FLASH_LEAD, dropFrame, dropFrame + 10],
          [0, 0.85, 0],
          CLAMP,
        );
        const dropP = interpolate(frame, [dropFrame, dropFrame + 42], [0, 1], {
          ...CLAMP,
          easing: Easing.in(Easing.quad),
        });
        const y = -0.15 - dropP * SLAB_DROP_DEPTH;
        return (
          <group key={k} position={[0, y, slabZ(k)]}>
            <mesh geometry={geo.slab} material={mat.slab} castShadow receiveShadow>
              <lineSegments geometry={geo.slabEdge} material={mat.edge} />
            </mesh>
            <mesh geometry={geo.slabWarn} position={[0, 0.19, 0]}>
              <meshStandardMaterial
                color="#ff1e1e"
                emissive="#ff1e1e"
                emissiveIntensity={1.8 + 0.8 * Math.sin(frame * 0.9)}
                transparent
                opacity={flash}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
      {/* Stone pillars + neon strips */}
      {Array.from({ length: SLAB_COUNT }, (_, k) => (
        <group key={k}>
          <mesh
            geometry={geo.pillar}
            material={mat.pillar}
            position={[-3.8, 2.3, slabZ(k)]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geo.pillar}
            material={mat.pillar}
            position={[3.8, 2.3, slabZ(k)]}
            castShadow
            receiveShadow
          />
        </group>
      ))}
      <mesh geometry={geo.strip} material={mat.strip} position={[-3.72, 4.35, 5.8]} />
      <mesh geometry={geo.strip} material={mat.strip} position={[3.72, 4.35, 5.8]} />
      <mesh geometry={geo.strip} material={mat.strip} position={[-3.72, 0.55, 5.8]} />
      <mesh geometry={geo.strip} material={mat.strip} position={[3.72, 0.55, 5.8]} />
    </group>
  );
}

// ---------- The RED DOOR ----------

function RedDoor({
  frame,
  assets,
  signTexture,
}: {
  frame: number;
  assets: WorldAssets;
  signTexture: THREE.CanvasTexture;
}) {
  const { geo, mat } = assets;
  const angle = getDoorAngle(frame);

  return (
    <group>
      {/* Stone posts + lintel */}
      <mesh geometry={geo.post} material={mat.frame} position={[-2.45, 2.8, 0.1]} castShadow receiveShadow />
      <mesh geometry={geo.post} material={mat.frame} position={[2.45, 2.8, 0.1]} castShadow receiveShadow />
      <mesh geometry={geo.lintel} material={mat.frame} position={[0, 5.9, 0.1]} castShadow receiveShadow />

      {/* Hinged crimson door slab: open until frame 20, slams shut at 30 */}
      <group position={[-2.1, 0, 0.1]}>
        <group rotation={[0, angle, 0]}>
          <mesh geometry={geo.door} material={mat.door} position={[2.1, 2.6, 0]} castShadow>
            <lineSegments geometry={geo.doorEdge} material={mat.edge} />
          </mesh>
          <mesh position={[3.7, 2.55, 0.26]} material={mat.gold}>
            <sphereGeometry args={[0.16, 16, 16]} />
          </mesh>
        </group>
      </group>

      {/* Glowing "EXIT?" sign */}
      <mesh geometry={geo.sign} position={[0, 6.9, 0.2]} castShadow>
        <meshStandardMaterial
          map={signTexture}
          emissive="#ffffff"
          emissiveMap={signTexture}
          emissiveIntensity={1.3 + 0.5 * Math.sin(frame * 0.12)}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

// ---------- Collapsing obby tiles ----------

function ObbyTile({
  index,
  frame,
  assets,
}: {
  index: number;
  frame: number;
  assets: WorldAssets;
}) {
  const { geo, mat } = assets;
  const colorIndex = index % TILE_COLORS.length;
  const dropFrame = TILE_DROPS[index];

  // Tiles that never drop (landing + final tiles) stay put forever.
  const flash = dropFrame
    ? interpolate(frame, [dropFrame - TILE_FLASH_LEAD, dropFrame, dropFrame + 10], [0, 0.85, 0], CLAMP)
    : 0;
  const dropP =
    dropFrame
      ? interpolate(frame, [dropFrame, dropFrame + 42], [0, 1], {
          ...CLAMP,
          easing: Easing.in(Easing.quad),
        })
      : 0;
  const y = -0.175 - dropP * TILE_DROP_DEPTH;

  return (
    <group position={[0, y, tileZ(index)]}>
      <mesh
        geometry={geo.tile}
        material={mat.tile[colorIndex]}
        castShadow
        receiveShadow
      >
        <lineSegments geometry={geo.tileEdge} material={mat.tileEdge[colorIndex]} />
      </mesh>
      {/* Warning-red flash overlay right before the drop */}
      <mesh geometry={geo.tileWarn} position={[0, 0.21, 0]}>
        <meshStandardMaterial
          color="#ff1e1e"
          emissive="#ff1e1e"
          emissiveIntensity={1.8 + 0.8 * Math.sin(frame * 0.9)}
          transparent
          opacity={flash}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

// ---------- Cyan jump pad at the gap ----------

function JumpPad({ frame, assets }: { frame: number; assets: WorldAssets }) {
  const { geo, mat } = assets;
  const pulse = 1.2 + 0.6 * Math.sin(frame * 0.3);
  const launchGlow = interpolate(frame, [380, 390, 402], [0, 1, 0], CLAMP);
  const dropP = interpolate(frame, [415, 455], [0, 1], { ...CLAMP, easing: Easing.in(Easing.quad) });
  const y = -0.14 - dropP * TILE_DROP_DEPTH;

  return (
    <group position={[0, y, PAD_Z]}>
      <mesh geometry={geo.pad} castShadow>
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={pulse + 2.5 * launchGlow}
          roughness={0.3}
          metalness={0.2}
        />
        <lineSegments geometry={geo.padEdge} material={mat.edge} />
      </mesh>
      <mesh geometry={geo.padRing} position={[0, 0.2, 0]}>
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#22d3ee"
          emissiveIntensity={1.5 + 3 * launchGlow}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}

// ---------- White/gold exit portal ----------

function Portal({ frame, assets }: { frame: number; assets: WorldAssets }) {
  const { geo, mat } = assets;
  const shimmer = 0.85 + 0.15 * Math.sin(frame * 0.13);
  const flare = interpolate(frame, [505, 512, 522], [0, 0.5, 0.15], CLAMP);
  const glowOpacity = Math.min(1, 0.75 * shimmer + flare * 0.4);

  return (
    <group position={[0, 0, PORTAL_Z]}>
      <mesh geometry={geo.portalPillar} material={mat.gold} position={[-2.0, 2.4, 0]} castShadow />
      <mesh geometry={geo.portalPillar} material={mat.gold} position={[2.0, 2.4, 0]} castShadow />
      <mesh geometry={geo.portalTop} material={mat.gold} position={[0, 5.05, 0]} castShadow />
      {/* Bright inner glow disc */}
      <mesh geometry={geo.portalGlow} position={[0, 2.3, 0]}>
        <meshBasicMaterial color="#fff7ed" transparent opacity={glowOpacity} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* Edge accents in gold */}
      <lineSegments geometry={geo.portalTopEdge} material={mat.edge} position={[0, 5.05, 0]} />
    </group>
  );
}

// ---------- Glowing lava/plasma river ----------

function Lava({ frame, assets }: { frame: number; assets: WorldAssets }) {
  const { geo, mat } = assets;
  const pulse = 1.05 + 0.35 * Math.sin(frame * 0.09) + 0.15 * Math.sin(frame * 0.23 + 1.7);

  return (
    <group>
      {/* Top surface sits at y = -8 */}
      <mesh geometry={geo.lava} position={[0, -8.6, 12]}>
        <meshStandardMaterial
          color="#7f1d1d"
          emissive="#ef4444"
          emissiveIntensity={pulse}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  );
}
