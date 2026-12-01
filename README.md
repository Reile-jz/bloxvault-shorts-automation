# BLOXVAULT Shorts Automation

Deterministic Remotion + Three.js 1080p vertical short-form video pipeline.

---

## Project Overview

This project automates the generation of vertical shorts (9:16, 1080×1920) using **Remotion** for composition timing and **Three.js** for 3D rendering. All animation is **fully deterministic** — no `useFrame()` hooks, no `Math.random()` calls — enabling reliable cloud rendering via GitHub Actions on machines with limited VRAM (e.g., GT 650M 1GB).

> **Canonical end-to-end workflow:** `knowledge/obsidian/03 - YouTube Automation/Production Systems/Video Production Workflow.md` (in the workspace knowledge vault). That note covers the full production sequence — asset inventory, transcript/EDL, caption generation, audio mix, typecheck/audit, cloud render, and QC thresholds. This README covers the repo itself.

**Composition**: `the-morning-everything-changed`
- Resolution: 1080 × 1920 (vertical / 9:16)
- FPS: 30
- Duration: 600 frames (20 seconds)
- Shot breakdown: 5 narrative shots over 20 seconds

## Repo Structure

```
.
├── Root.tsx                  — Entry point; registers the main composition
├── remotion.config.ts        — Render config (JPEG, CRF 18, bt709, swangle)
├── package.json / package-lock.json  — Dependencies (Remotion 4.0, Three.js r160, R3F 8.15, @drei 9.100)
├── .github/
│   └── workflows/
│       └── render.yml        — GitHub Actions workflow for cloud renders
├── .gitignore                — Ignores node_modules/, out/, .env/, .DS_Store/
├── .opencode/
│   └── instructions.md       — Rules for future agents (no local renders, no useFrame/Math.random)
├── docs/
│   └── ...                   — Documentation and workflow templates
├── scripts/
│   └── ...                   — Render-frame scripts
└── src/
    ├── compositions/
    │   └── TheMorningEverythingChanged.tsx  — Main composition (1080×1920, 30fps, 600 frames)
    ├── scenes/
    │   ├── Scene.tsx               — Composes Lighting + Bedroom + Street + Protagonist + Zombie
    │   └── Lighting.tsx            — Atmospheric lighting with fog (re-enabled for cloud render)
    ├── components/
    │   ├── cameras/
    │   │   └── CameraRig.tsx       — Deterministic camera rig (no useFrame())
    │   ├── characters/
    │   │   ├── Protagonist.tsx     — Deterministic animation (useCurrentFrame + interpolate)
    │   │   └── Zombie.tsx          — Deterministic walk + behavior (useCurrentFrame + interpolate)
    │   ├── environments/
    │   │   ├── Street.tsx          — Debris with seeded random(random('street-debris-rotation-*'))
    │   │   └── Bedroom.tsx         — Indoor environment
    │   ├── props/
    │   │   ├── OverturnedCar.tsx
    │   │   ├── Curtain.tsx
    │   │   ├── DigitalClock.tsx
    │   │   └── index.ts
    │   └── index.ts                — Barrel exports
    ├── three/
    │   ├── scenes/
    │   │   └── Scene.tsx           — Three.js scene composition (has unused useFrame import — see notes)
    │   ├── characters/
    │   │   ├── Protagonist.tsx     — Already refactored (deterministic)
    │   │   ├── Zombie.tsx          — Already refactored (deterministic)
    │   │   ├── Robot.tsx           — For the-last-flower composition (uses useFrame — intentional)
    │   │   └── Flower.tsx          — For the-last-flower composition (uses useFrame + Math.sin — intentional)
    │   ├── scenes/
    │   │   ├── Lighting.tsx        — Three.js lighting (different from src/scenes/Lighting.tsx)
    │   │   ├── Environment.tsx
    │   │   └── CameraRig.tsx
    │   └── characters/
    │       ├── Robot.tsx
    │       └── Flower.tsx
    ├── hooks/
    │   └── useAnimation.ts         — useAnimationFrame / useInterpolate / useSpring utilities
    ├── compositions/
    │   └── index.ts                — Barrel export (makeLastFlowerComposition)
    ├── utils/
    │   └── math.ts                 — Math utility functions (includes Math.random() in randomRange/randomInt)
    └── remotion/
        └── compositions/
            └── TheLastFlower.tsx   — Secondary composition (1920×1080, 30fps, 360 frames)
```

## Cloud Rendering Workflow

All renders are triggered via **GitHub Actions** — never run `npx remotion render` locally (the target machine has 1GB VRAM and will crash or produce low-quality output).

### Trigger a Render

```bash
# From the repo root (or via GitHub web UI)
gh workflow run render.yml -f composition=the-morning-everything-changed
```

### Monitor the Run

```bash
gh run watch          # watch the live run output
# or
gh run view           # view the run on GitHub
```

### Download the Artifact

```bash
gh run download -n rendered-video -D ./out
```

The workflow:
1. Runs on `ubuntu-latest` with Node 22
2. Caches `~/.cache/remotion`
3. Executes: `npx remotion render "$composition" out/final.mp4 --gl=swangle --crf=18 --jpeg-quality=95`
4. Uploads artifact `rendered-video` with 1-day retention

### Re-run a Previous Run

```bash
gh run re-run <run-id>
```

## Authoring Rules for Future Compositions

If you add new compositions, follow these rules to keep the pipeline deterministic and cloud-compatible:

1. **No `useFrame()` from `@react-three/fiber`**
   - All animation must be driven by `useCurrentFrame()` from Remotion + `interpolate()` / `spring()`
   - Never mutate refs inside a `useFrame()` callback — use `useEffect(() => { ... }, [currentFrame])` instead

2. **No `Math.random()` in render paths**
   - Use `random('seed-name-' + index)` from Remotion for deterministic per-instance randomness
   - Avoid `Math.random()`, `Date.now()`, or other non-deterministic functions in component bodies that run per frame

3. **Always use `--gl=swangle` in renders**
   - The `swangle` software OpenGL renderer is compatible with machines with limited VRAM
   - Never remove the `--gl=swangle` flag from the render command

4. **Keep `package-lock.json` in sync**
   - The workflow currently runs `npm install` (verified in `.github/workflows/render.yml`); it does **not** use `npm ci`
   - Do not modify `package-lock.json` manually — let npm manage it
   - Switching to `npm ci` for stricter lockfile installs is a deliberate workflow change, not an incidental edit

5. **Safe-zone guidelines (1080×1920 / 9:16)**
   - Vital character posing and story captions must stay inside the safe rectangle:
     - Clear of top 15% (288px from top)
     - Clear of bottom 20% (384px from bottom)
     - Clear of right 15% (162px from right)
   - Safe center rectangle: x in [162, 918], y in [288, 1536]
   - Add a comment block in `TheMorningEverythingChanged.tsx` documenting the safe-zone boundaries

6. **Composition registration**
   - Register compositions via `registerRoot(make<Name>Composition)` in `Root.tsx`
   - Composition IDs must match the `id` field in the `Composition()` call
   - The `fps` and `durationInFrames` must be consistent between the composition and its shot timing logic

7. **Render config (`remotion.config.ts`)**
   - Keep these settings:
     - `Config.setVideoImageFormat('jpeg')`
     - `Config.setJpegQuality(95)`
     - `Config.setCrf(18)`
     - `Config.setColorSpace('bt709')`
     - `Config.setOverwriteOutput(true)`
     - `Config.setChromiumOpenGlRenderer('swangle')`
     - `Config.setEntryPoint('Root.tsx')`
     - `Config.setLogLevel('verbose')`

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Open Remotion Studio (local dev preview) |
| `npm run build` | Run `remotion bundle` |
| `npm run render` | Run `remotion render` (locally — not recommended on this machine) |
| `gh workflow run render.yml -f composition=<id>` | Trigger cloud render via GitHub Actions |
| `gh run download -n rendered-video -D ./out` | Download the rendered MP4 artifact |
| `npx tsc --noEmit` | Type-check `src/` and `scripts/` (passes with 0 errors). Note: `Root.tsx` is not in `tsconfig.include` — check it explicitly after editing |

## Notes

- The `src/three/scenes/Scene.tsx` has an unused `useFrame` import from `@react-three/fiber` — this is a lint warning only, not a runtime error, but should be cleaned up in a future pass.
- The `src/utils/math.ts` utility functions `randomRange` and `randomInt` use `Math.random()` — these are **not** called in the main render path (used only by legacy code), but should be replaced with deterministic alternatives if added to the render pipeline.
- The `src/three/characters/Robot.tsx` and `src/three/characters/Flower.tsx` contain `useFrame()` calls — these are for the `the-last-flower` composition and are intentional; they would need similar deterministic refactoring if integrated into the main `the-morning-everything-changed` pipeline.