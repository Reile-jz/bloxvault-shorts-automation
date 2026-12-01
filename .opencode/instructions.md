# OpenCode Project Instructions - shorts-automation

## ⚠️ Critical: Never Run Local Renders
- **Never run `npx remotion render` locally** on this machine (GT 650M 1GB VRAM - will crash or produce low-quality output)
- **Always trigger renders via GitHub Actions**: `gh workflow run render.yml -f composition=<composition-id>`
- **Download rendered output**: `gh run download -n rendered-video -D ./out`

## ✅ Canonical Production Workflow
- Full verified procedure: `knowledge/obsidian/03 - YouTube Automation/Production Systems/Video Production Workflow.md`
- Follow it by default. Do not re-derive steps or re-test components it marks VERIFIED.
- Required checks before "done": `npx tsc --noEmit`, the EDL audit, and ffprobe/audio QC on the downloaded MP4.

## ⚠️ Never Use `useFrame()` or `Math.random()` in Remotion Compositions
- All animation must be deterministic and frame-driven via Remotion's `useCurrentFrame()`, `useVideoConfig()`, and `interpolate()`
- No `useFrame()` hooks from `@react-three/fiber` - they cause non-deterministic renders and differ between local/cloud
- No `Math.random()` calls - use `random('seed-name-' + index)` from Remotion for seeded randomness, or deterministic interpolation

## ✅ Render Pipeline (GitHub Actions)
1. Trigger: `gh workflow run render.yml -f composition=<composition-id>`
   - Default composition: `the-morning-everything-changed`
2. Job runs on `ubuntu-latest` with Node 22
3. Installs dependencies, caches `~/.cache/remotion`
4. Runs: `npx remotion render "<composition>" out/final.mp4 --gl=swangle --crf=18 --jpeg-quality=95`
5. Artifact `rendered-video` uploaded with 1-day retention
6. Download: `gh run download -n rendered-video -D ./out`

## ✅ Deterministic Animation Pattern
- Use `useCurrentFrame()` from 'remotion' to get the current frame number
- Use `useVideoConfig()` from 'remotion' to get `fps` and `durationInFrames`
- Compute all animated values with `interpolate(frame, [inputRange], [outputRange], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })`
- Use `spring()` from 'remotion' for spring-based animations
- Replace `Math.random()` with `random('seed-name-' + index)` from remotion for deterministic per-instance randomness

## ✅ Quality Configuration (remotion.config.ts)
- `Config.setVideoImageFormat('jpeg')`
- `Config.setJpegQuality(95)`
- `Config.setCrf(18)`
- `Config.setColorSpace('bt709')`
- `Config.setOverwriteOutput(true)`
- `Config.setChromiumOpenGlRenderer('swangle')`
- `Config.setEntryPoint('Root.tsx')`
- `Config.setLogLevel('verbose')`

## ✅ Safe-Zone Requirements (1080x1920 vertical / 9:16)
- Safe area: top 15% (288px), bottom 20% (384px), right 15% (162px)
- Safe center rectangle: x in [162, 918], y in [288, 1536]
- All vital character posing and story captions must stay inside this safe rectangle
- Caption overlays and title text must be verified within this region per-frame

## ✅ Subagent Workflow
When working on this project:
1. **Read** `knowledge/obsidian/03 - YouTube Automation/` for domain context
2. **Query** `graphify query "..." --graph knowledge/graphify/youtube-automation/graphify-out/graph.json` for code relationships
3. **Never** suggest or run `npx remotion render` locally
4. **Always** use `gh workflow run render.yml` for renders
5. **Verify** TypeScript: `npx tsc --noEmit` passes with 0 errors
6. **Update** Obsidian memory after changes via the `obsidian` MCP

## Memory Classification (for Obsidian MCP)
- **Category B**: Technical discovery (deterministic animation, cloud render pipeline)
- **Status**: VERIFIED after `npx tsc --noEmit` passes
- **Modified Files**: List any `.tsx`, `.ts`, `.yml`, `.md` files changed