import * as THREE from 'three';

// Procedural <canvas> PBR texture factory for "last-train-at-3am".
// Every texture is drawn deterministically with a seeded LCG — no Math.random,
// no Date.now. Color/emissive maps are sRGB; roughness/bump maps stay linear.

type Rng = () => number;

function seededRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

// ---------- Brushed stainless steel (walls) ----------
// map + roughnessMap + bumpMap. Horizontal brush streaks, panel seams, rivets.
export function createSteelTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  return steelInner(seededRng(0x57e31));
}

function steelInner(rng: Rng) {
  const W = 512;
  const H = 512;

  // --- color map ---
  const [colorCanvas, c] = makeCanvas(W, H);
  c.fillStyle = '#8b95a1';
  c.fillRect(0, 0, W, H);
  // brushed streaks
  for (let i = 0; i < 900; i++) {
    const y = Math.floor(rng() * H);
    const len = 40 + rng() * 300;
    const x = rng() * W;
    const shade = 120 + Math.floor(rng() * 60);
    c.strokeStyle = `rgba(${shade}, ${shade + 6}, ${shade + 12}, ${0.05 + rng() * 0.08})`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y);
    c.stroke();
  }
  // panel seams + rivets
  c.strokeStyle = 'rgba(40, 48, 58, 0.55)';
  c.lineWidth = 3;
  [128, 384].forEach((y) => {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(W, y);
    c.stroke();
    for (let x = 24; x < W; x += 64) {
      c.fillStyle = 'rgba(28, 34, 44, 0.85)';
      c.beginPath();
      c.arc(x, y - 12, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(220, 228, 238, 0.35)';
      c.beginPath();
      c.arc(x - 1, y - 13, 1.6, 0, Math.PI * 2);
      c.fill();
    }
  });

  // --- roughness map (linear) ---
  const [roughCanvas, r] = makeCanvas(W, H);
  r.fillStyle = 'rgb(105, 105, 105)'; // mid roughness base
  r.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    const y = Math.floor(rng() * H);
    const len = 40 + rng() * 300;
    const x = rng() * W;
    const v = 70 + Math.floor(rng() * 90);
    r.strokeStyle = `rgb(${v}, ${v}, ${v})`;
    r.lineWidth = 1;
    r.beginPath();
    r.moveTo(x, y);
    r.lineTo(x + len, y);
    r.stroke();
  }
  [128, 384].forEach((y) => {
    r.fillStyle = 'rgb(200, 200, 200)'; // seams are rougher
    r.fillRect(0, y - 3, W, 6);
  });

  // --- bump map (linear) ---
  const [bumpCanvas, b] = makeCanvas(W, H);
  b.fillStyle = 'rgb(128, 128, 128)';
  b.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) {
    const y = Math.floor(rng() * H);
    const len = 40 + rng() * 260;
    const x = rng() * W;
    const v = 110 + Math.floor(rng() * 50);
    b.strokeStyle = `rgb(${v}, ${v}, ${v})`;
    b.lineWidth = 1;
    b.beginPath();
    b.moveTo(x, y);
    b.lineTo(x + len, y);
    b.stroke();
  }
  [128, 384].forEach((y) => {
    b.fillStyle = 'rgb(40, 40, 40)';
    b.fillRect(0, y - 3, W, 6);
    for (let x = 24; x < W; x += 64) {
      b.fillStyle = 'rgb(230, 230, 230)'; // rivets pop
      b.beginPath();
      b.arc(x, y - 12, 4, 0, Math.PI * 2);
      b.fill();
    }
  });

  return {
    map: toTexture(colorCanvas, true),
    roughnessMap: toTexture(roughCanvas, false),
    bumpMap: toTexture(bumpCanvas, false),
  };
}

// ---------- Floor tread plate ----------
export function createTreadPlateTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const rng = seededRng(0x7ea7e5);
  const W = 512;
  const H = 512;
  const step = 64;

  const [colorCanvas, c] = makeCanvas(W, H);
  c.fillStyle = '#5c6570';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) {
    c.fillStyle = `rgba(${rng() > 0.5 ? 150 : 60}, ${rng() > 0.5 ? 158 : 68}, ${
      rng() > 0.5 ? 168 : 78
    }, ${0.05 + rng() * 0.06})`;
    c.fillRect(rng() * W, rng() * H, 2 + rng() * 30, 2 + rng() * 8);
  }

  const [roughCanvas, r] = makeCanvas(W, H);
  r.fillStyle = 'rgb(150, 150, 150)';
  r.fillRect(0, 0, W, H);

  const [bumpCanvas, b] = makeCanvas(W, H);
  b.fillStyle = 'rgb(60, 60, 60)'; // base recessed
  b.fillRect(0, 0, W, H);

  // diagonal raised bars in both directions
  for (let gy = 0; gy < H; gy += step) {
    for (let gx = 0; gx < W; gx += step) {
      const up = ((gx + gy) / step) % 2 === 0;
      c.save();
      c.translate(gx + step / 2, gy + step / 2);
      c.rotate(Math.PI / 4);
      c.fillStyle = 'rgba(150, 160, 172, 0.9)';
      c.fillRect(-step * 0.38, -7, step * 0.76, 14);
      c.strokeStyle = 'rgba(220, 228, 240, 0.5)';
      c.lineWidth = 2;
      c.strokeRect(-step * 0.38, -7, step * 0.76, 14);
      c.restore();
      r.save();
      r.translate(gx + step / 2, gy + step / 2);
      r.rotate(Math.PI / 4);
      r.fillStyle = 'rgb(70, 70, 70)';
      r.fillRect(-step * 0.38, -7, step * 0.76, 14);
      r.restore();
      if (up) {
        b.save();
        b.translate(gx + step / 2, gy + step / 2);
        b.rotate(Math.PI / 4);
        b.fillStyle = 'rgb(235, 235, 235)';
        b.fillRect(-step * 0.38, -7, step * 0.76, 14);
        b.restore();
      }
    }
  }

  return {
    map: toTexture(colorCanvas, true, 3, 12),
    roughnessMap: toTexture(roughCanvas, false, 3, 12),
    bumpMap: toTexture(bumpCanvas, false, 3, 12),
  };
}

// ---------- Studded architectural trim ----------
export function createTrimTexture(): THREE.CanvasTexture {
  const rng = seededRng(0x77123);
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2b3244';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${rng() * 0.03})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  // stud row
  for (let x = 24; x < 256; x += 42) {
    const grad = ctx.createRadialGradient(x - 4, 122, 2, x, 128, 13);
    grad.addColorStop(0, '#8f9aad');
    grad.addColorStop(0.7, '#3d4658');
    grad.addColorStop(1, '#171c28');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, 128, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 214, 102, 0.12)';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillRect(0, 246, 256, 10);
  return toTexture(canvas, true);
}

// ---------- Platform tiles ----------
export function createPlatformTexture(): THREE.CanvasTexture {
  const rng = seededRng(0x9abc4);
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4a5160';
  ctx.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let gy = 0; gy < 512; gy += tile) {
    for (let gx = 0; gx < 512; gx += tile) {
      const v = 118 + Math.floor(rng() * 26);
      ctx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 14})`;
      ctx.fillRect(gx + 2, gy + 2, tile - 4, tile - 4);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = `rgba(30, 36, 48, ${0.08 + rng() * 0.1})`;
        ctx.fillRect(gx + 4 + rng() * (tile - 10), gy + 4 + rng() * (tile - 10), 2 + rng() * 4, 2 + rng() * 4);
      }
    }
  }
  return toTexture(canvas, true, 8, 4);
}

// ---------- Yellow safety edge strip ----------
export function createSafetyStripTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#18181b';
  for (let x = -64; x < 256 + 64; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 16, 64);
    ctx.closePath();
    ctx.fill();
  }
  // wear speckle
  const rng = seededRng(0x33aa1);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(0, 0, 0, ${rng() * 0.16})`;
    ctx.fillRect(rng() * 256, rng() * 64, 2, 2);
  }
  return toTexture(canvas, true, 6, 1);
}

// ---------- Character face (high-res) ----------
export function createFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  // skin base
  ctx.fillStyle = '#f0c48a';
  ctx.fillRect(0, 0, 512, 512);
  // subtle cheek shading
  const cheek = ctx.createRadialGradient(256, 300, 80, 256, 300, 240);
  cheek.addColorStop(0, 'rgba(214, 148, 92, 0)');
  cheek.addColorStop(1, 'rgba(214, 148, 92, 0.28)');
  ctx.fillStyle = cheek;
  ctx.fillRect(0, 0, 512, 512);

  const dark = '#151820';
  // worried angled brows
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(96, 176);
  ctx.lineTo(206, 200);
  ctx.lineTo(206, 220);
  ctx.lineTo(96, 196);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(416, 176);
  ctx.lineTo(306, 200);
  ctx.lineTo(306, 220);
  ctx.lineTo(416, 196);
  ctx.closePath();
  ctx.fill();

  // big expressive eyes with cyan-iris highlights
  const drawEye = (cx: number) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, 268, 56, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 10;
    ctx.stroke();
    // iris
    const iris = ctx.createRadialGradient(cx, 272, 4, cx, 272, 34);
    iris.addColorStop(0, '#67e8f9');
    iris.addColorStop(0.55, '#0e7490');
    iris.addColorStop(1, '#082f49');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(cx, 272, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(cx, 272, 15, 0, Math.PI * 2);
    ctx.fill();
    // highlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(cx - 12, 258, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 10, 284, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(158);
  drawEye(354);

  // tense gritted mouth
  ctx.strokeStyle = dark;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(196, 400);
  ctx.lineTo(316, 400);
  ctx.stroke();
  ctx.lineWidth = 6;
  for (let x = 208; x <= 304; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 394);
    ctx.lineTo(x, 406);
    ctx.stroke();
  }
  // sweat drop
  const drop = ctx.createLinearGradient(0, 120, 0, 190);
  drop.addColorStop(0, '#bae6fd');
  drop.addColorStop(1, '#38bdf8');
  ctx.fillStyle = drop;
  ctx.beginPath();
  ctx.moveTo(452, 118);
  ctx.quadraticCurveTo(474, 158, 452, 182);
  ctx.quadraticCurveTo(430, 158, 452, 118);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(446, 142, 4, 7, -0.5, 0, Math.PI * 2);
  ctx.fill();
  return toTexture(canvas, true);
}

// ---------- Hoodie jacket (fabric + zipper + pockets) ----------
export function createHoodieTexture(): THREE.CanvasTexture {
  const rng = seededRng(0x2f0dd);
  const [canvas, ctx] = makeCanvas(512, 512);
  // fabric base with weave noise
  ctx.fillStyle = '#2e3a52';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(94, 112, 146, 0.14)' : 'rgba(18, 24, 38, 0.14)';
    ctx.fillRect(x, y, 2 + rng() * 3, 1 + rng() * 2);
  }
  // zipper: teeth + tape down the center
  ctx.fillStyle = '#1f2738';
  ctx.fillRect(250, 20, 12, 380);
  for (let y = 24; y < 400; y += 10) {
    ctx.fillStyle = '#a9b4c6';
    ctx.fillRect(252, y, 8, 5);
  }
  // zipper slider
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(246, 60, 20, 30);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(252, 84, 8, 22);
  // kangaroo pocket outline + stitching
  ctx.strokeStyle = '#9fb0d0';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(120, 380);
  ctx.lineTo(140, 470);
  ctx.lineTo(372, 470);
  ctx.lineTo(392, 380);
  ctx.stroke();
  // pocket slits
  ctx.setLineDash([]);
  ctx.strokeStyle = '#141a28';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(150, 452);
  ctx.lineTo(238, 452);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(274, 452);
  ctx.lineTo(362, 452);
  ctx.stroke();
  // chest emblem
  ctx.fillStyle = '#facc15';
  ctx.font = '900 44px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BV', 256, 150);
  return toTexture(canvas, true);
}

// ---------- LED route display (two states) ----------
export function createLedTexture(shows300: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, 512, 128);
  // scanline shimmer
  const rng = seededRng(shows300 ? 0x300f : 0x2995);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = `rgba(255, 60, 80, ${0.03 + rng() * 0.05})`;
    ctx.fillRect(0, y, 512, 2);
  }
  ctx.font = '900 58px "Consolas", "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const time = shows300 ? '03:00 AM' : '02:59 AM';
  ctx.shadowColor = '#ff3b4d';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ff5d6c';
  ctx.fillText(time, 22, 64);
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 16;
  ctx.font = '700 30px "Consolas", "Courier New", monospace';
  ctx.fillStyle = '#5ed3ff';
  ctx.fillText('// END OF LINE', 330, 66);
  ctx.shadowBlur = 0;
  // bezel ticks
  ctx.strokeStyle = 'rgba(120, 140, 170, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 116);
  return toTexture(canvas, true);
}

// ---------- Station clock pylon (two states) ----------
export function createClockTexture(shows300: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#070a14';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1f2740';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.font = '900 88px "Consolas", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffc94d';
  ctx.fillText(shows300 ? '03:00' : '02:59', 128, 112);
  ctx.shadowColor = '#ff3b4d';
  ctx.font = '700 34px "Consolas", "Courier New", monospace';
  ctx.fillStyle = '#ff5d6c';
  ctx.fillText('AM', 128, 196);
  ctx.shadowBlur = 0;
  ctx.fillStyle = shows300 ? '#ff3b4d' : '#334155';
  ctx.fillRect(48, 226, 160, 8);
  return toTexture(canvas, true);
}
