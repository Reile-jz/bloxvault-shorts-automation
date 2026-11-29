# FFmpeg Pipe Issue on Windows - Remotion Workaround

**Project:** shorts-automation (YouTube Automation)  
**Last Updated:** 2026-11-12  
**Applies to:** Remotion 4.0 on Windows (Node.js), FFmpeg

## Symptoms
On Windows, piping frames directly from Remotion's renderer to FFmpeg (the default `remotion render` path that writes to an `.mp4`) can fail or be unreliable. Observed behaviors in this project:
- Direct pipe rendering may not complete cleanly or may fail to produce a playable MP4
- Process/pipe errors (broken pipe/EPIPE) or incomplete encodes
- Inconsistent behavior with parallel encoding/concurrency

## Root Causes (Likely)
- **Windows pipe/stdio limitations**: Named pipes/stdin piping between Node child processes and FFmpeg behaves differently on Windows vs Unix; large frame streams can hit buffering/broken pipe issues.
- **Process spawning/shell differences**: How Node spawns FFmpeg and handles stdio can be problematic on Windows shells.
- **Concurrency/parallel encoding**: Remotion's parallel rendering can interact badly with a live pipe to FFmpeg.
- **Temp file handling**: Remotion may stage frames in temp dirs (`%LOCALAPPDATA%\Temp\react-motion-render*`) before piping; on Windows cleanup/timing can cause issues.
- **Image format/throughput**: High-throughput frame streams over stdin are more prone to backpressure issues on Windows.

## Implemented Workarounds

### 1) Canonical pipeline (per `youtube-automation/AGENTS.md`)
1. **Frame render**: `npx remotion render --image-format=jpeg --concurrency=1 --disallow-parallel-encoding`
2. **Monitor**: `%LOCALAPPDATA%\Temp\react-motion-render*` for frames
3. **Copy frames** to `youtube-automation/renders/frames/`
4. **FFmpeg stitch**: `ffmpeg -framerate 30 -i frames/frame_%04d.jpeg -c:v libx264 -pix_fmt yuv420p -crf 18 output.mp4`

### 2) `scripts/render-frames.mjs` (hybrid/defensive approach)
- Bundles with `@remotion/bundler`, selects composition `the-morning-everything-changed`
- Spawns:  
  `npx remotion render Root.tsx the-morning-everything-changed out/the-morning-everything-changed.mp4 --disallow-parallel-encoding --concurrency=1 --image-format=jpeg --log=verbose`  
  (attempts direct render to MP4 while also monitoring)
- Monitors `%LOCALAPPDATA%\Temp/react-motion-render*` every second, copies `element-*.jpeg` as `frame_%04d.jpeg` to `out/frames/` (increments frame numbers as seen)
- On render process close: if frames copied, calls `stitchFrames()` with FFmpeg reading from `out/frames/frame_%04d.jpeg`; otherwise rejects
- Also attempts contact sheet generation

**Rationale:** Defensive - tries to capture frames from temp dirs even if the piped encode fails, then does manual stitch.

### 3) `scripts/render-test02.mjs` (clean two-step, recommended)
- Step 1: Render frames to directory  
  `npx remotion render Root.tsx the-morning-everything-changed out/frames --image-format=jpeg --concurrency=1 --disallow-parallel-encoding --log=verbose`
- Step 2: Verify frame count (expects 600 for this composition)
- Step 3: Stitch with FFmpeg  
  `ffmpeg -framerate 30 -i out/frames/frame_%04d.jpeg -c:v libx264 -pix_fmt yuv420p -crf 18 -y out/the-morning-everything-changed.mp4`
- Generates contact sheet (ImageMagick) and render report

**Rationale:** Avoids stdin pipe entirely by writing frames to disk first. This is the most reliable pattern on Windows.

## Key Flags & Rationale
| Flag | Purpose |
|------|---------|
| `--image-format=jpeg` | Smaller files, faster I/O than PNG; good for frame sequences |
| `--concurrency=1` | Single-threaded rendering to avoid memory pressure on constrained hardware (GT 650M/8GB) and reduce race conditions that can affect piping |
| `--disallow-parallel-encoding` | Prevents Remotion from parallelizing encoding which is problematic with piped FFmpeg on Windows |
| `-framerate 30` (FFmpeg) | Matches composition framerate |
| `-c:v libx264 -pix_fmt yuv420p -crf 18` | Standard web-compatible H.264 encode |

## Tradeoffs & Limitations
- **Disk I/O**: Writing all frames to disk uses more space and is slower than piping, but much more reliable on Windows
- **Manual step required**: Two-step process vs single-command render
- **Temp monitoring fragility**: `render-frames.mjs` relies on temp dir naming (`react-motion-render*`) and file patterns (`element-*.jpeg`) - can break if Remotion changes internals
- **Hardware constraints**: Concurrency limited to 1 due to i7-3615QM/8GB/GT 650M

## Recommendations
1. **Use the two-step approach** (`render-test02.mjs` pattern) as the default on Windows
2. **Render frames to a dedicated directory** (e.g., `out/frames/`) and stitch with FFmpeg reading files
3. **Keep safe flags**: `--concurrency=1 --disallow-parallel-encoding --image-format=jpeg`
4. **Verify frame count** before stitching
5. **Avoid stdin piping** (`-i -`) on Windows for large sequences; use image sequence input instead
6. **Monitor disk space** - JPEG sequences for long videos can be large

## References
- `youtube-automation/AGENTS.md` (Rendering Pipeline - Windows-Safe)
- `youtube-automation/projects/shorts-automation/scripts/render-frames.mjs`
- `youtube-automation/projects/shorts-automation/scripts/render-test02.mjs`
- `knowledge/legacy-vault/shorts_automation.md` (legacy notes)
