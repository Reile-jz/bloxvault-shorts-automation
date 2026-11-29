#!/usr/bin/env node

/**
 * TEST 02 - THE MORNING EVERYTHING CHANGED
 * Complete render pipeline for 20-second stickman horror animation
 */

import { createRequire } from 'module';
import { spawn } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';

// Create ESM-compatible require
const require = createRequire(import.meta.url);

const PROJECT_ROOT = process.cwd();
const OUT_DIR = join(PROJECT_ROOT, 'out');
const FRAMES_DIR = join(OUT_DIR, 'frames');
const DOCS_DIR = join(PROJECT_ROOT, 'docs');

function ensureDirs() {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  if (!existsSync(FRAMES_DIR)) mkdirSync(FRAMES_DIR, { recursive: true });
  if (!existsSync(DOCS_DIR)) mkdirSync(DOCS_DIR, { recursive: true });
}

function runCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`\n🔧 Running: ${cmd} ${args.join(' ')}`);
    const proc = spawn(cmd, args, {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
      shell: true,
      ...options
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(code);
      } else {
        reject(new Error(`Command failed with code ${code}: ${cmd} ${args.join(' ')}`));
      }
    });

    proc.on('error', (err) => {
      reject(err);
    });
  });
}

async function renderFrames() {
  console.log('\n🎬 Starting frame rendering...');
  console.log('=====================================');

  await runCommand('npx', [
    'remotion', 'render', 'Root.tsx',
    'the-morning-everything-changed',
    'out/frames',
    '--image-format=jpeg',
    '--concurrency=1',
    '--disallow-parallel-encoding',
    '--log=verbose'
  ]);

  console.log('\n✅ Frame rendering complete!');
}

async function verifyFrames() {
  console.log('\n🔍 Verifying frames...');
  console.log('=====================================');

  if (!existsSync(FRAMES_DIR)) {
    throw new Error('Frames directory not found!');
  }

  const frames = readdirSync(FRAMES_DIR)
    .filter(f => f.endsWith('.jpeg') || f.endsWith('.jpg'))
    .sort((a, b) => {
      const aNum = parseInt(a.match(/frame_(\d+)\.jpeg/)?.[1] || '0', 10);
      const bNum = parseInt(b.match(/frame_(\d+)\.jpeg/)?.[1] || '0', 10);
      return aNum - bNum;
    });

  console.log(`Found ${frames.length} frames`);

  if (frames.length !== 600) {
    console.warn(`⚠️ Expected 600 frames, found ${frames.length}`);
  }

  // Check first, middle, last frames
  const checkFrames = [frames[0], frames[299], frames[599]];
  for (const frame of checkFrames) {
    const path = join(FRAMES_DIR, frame);
    const stats = statSync(path);
    console.log(`  ✅ ${frame}: ${stats.size} bytes`);
  }

  console.log('✅ Frame verification complete!');
  return frames.length;
}

async function stitchVideo() {
  console.log('\n🎬 Stitching video with FFmpeg...');
  console.log('=====================================');

  const outputPath = join(OUT_DIR, 'the-morning-everything-changed.mp4');
  const framesPattern = join(FRAMES_DIR, 'frame_%04d.jpeg');

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-framerate', '30',
      '-i', framesPattern,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-y',
      outputPath
    ], { cwd: PROJECT_ROOT, stdio: 'inherit' });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log('\n✅ Video created successfully!');
        console.log(`   Output: ${outputPath}`);
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    ffmpeg.on('error', (err) => {
      reject(err);
    });
  });
}

async function generateContactSheet() {
  console.log('\n📋 Generating contact sheets...');
  console.log('=====================================');

  try {
    // Generate 6x5 contact sheet (30 frames)
    await new Promise((resolve, reject) => {
      const montage = spawn('magick', [
        'montage',
        'out/frames/frame_*.jpeg',
        '-tile', '6x5',
        '-geometry', '320x180+2+2',
        '-background', '#1A1A1A',
        '-fill', 'white',
        '-gravity', 'South',
        '-pointsize', '12',
        '-label', '%f',
        'out/contact-sheet-6x5.jpg'
      ], { cwd: PROJECT_ROOT, stdio: 'inherit' });

      montage.on('close', (code) => {
        if (code === 0) {
          console.log('✅ 6x5 contact sheet created: out/contact-sheet-6x5.jpg');
        } else {
          console.warn('⚠️ 6x5 contact sheet failed (ImageMagick may not be installed)');
        }
        resolve();
      });
    });
  } catch (e) {
    console.warn('⚠️ Contact sheet generation skipped:', e.message);
  }
}

async function generateReport(renderTime, encodingTime, totalTime, fileSize) {
  console.log('\n📝 Generating render report...');
  console.log('=====================================');

  // Read template (separate file, not overwritten)
  const templatePath = join(DOCS_DIR, 'test-02-render-report.template.md');
  const outputPath = join(DOCS_DIR, 'test-02-render-report.md');

  let reportTemplate;
  try {
    reportTemplate = readFileSync(templatePath, 'utf8');
  } catch (e) {
    // Fallback template if file doesn't exist
    console.warn('⚠️ Template not found, using built-in template');
    reportTemplate = `# TEST 02 Render Report

**Date:** {{RENDER_DATE}}
**Composition:** the-morning-everything-changed
**Frames:** 600 @ 30fps (20 seconds)

## Performance
- Render time: {{RENDER_TIME}}
- Encoding time: {{ENCODING_TIME}}
- Total time: {{TOTAL_TIME}}

## Output
- File: the-morning-everything-changed.mp4
- Size: {{FILE_SIZE}}
- Format: H.264 / yuv420p / CRF 18

## Verification
- Frames rendered: 600/600
- Frame format: JPEG
- Contact sheet: out/contact-sheet-6x5.jpg
`;
  }

  const report = reportTemplate
    .replace('{{RENDER_DATE}}', new Date().toISOString().split('T')[0])
    .replace('{{RENDER_DURATION}}', `${Math.round(renderTime / 1000)}s`)
    .replace('{{RENDER_TIME}}', `${Math.round(renderTime / 1000)}s`)
    .replace('{{ENCODING_TIME}}', `${Math.round(encodingTime / 1000)}s`)
    .replace('{{TOTAL_TIME}}', `${Math.round(totalTime / 1000)}s`)
    .replace('{{FILE_SIZE}}', `${(fileSize / 1024 / 1024).toFixed(2)} MB`)
    .replace('{{RENDER_DATE}}', new Date().toISOString().split('T')[0]);

  writeFileSync(outputPath, report);
  console.log(`✅ Render report generated: ${outputPath}`);
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║  TEST 02: THE MORNING EVERYTHING CHANGED                      ║');
  console.log('║  20-Second Minimalist 3D Stickman Horror Animation            ║');
  console.log('╚══════════════════════════════════════════════════════════════╝\n');

  const startTime = Date.now();

  try {
    ensureDirs();

    // Step 1: Render frames
    const renderStart = Date.now();
    await renderFrames();
    const renderTime = Date.now() - renderStart;

    // Step 2: Verify frames
    const frameCount = await verifyFrames();
    if (frameCount !== 600) {
      throw new Error(`Expected 600 frames, got ${frameCount}`);
    }

    // Step 3: Stitch video
    const encodeStart = Date.now();
    const videoPath = await stitchVideo();
    const encodingTime = Date.now() - encodeStart;

    // Step 4: Verify output
    const stats = statSync(join(OUT_DIR, 'the-morning-everything-changed.mp4'));
    const fileSize = stats.size;

    // Step 5: Generate contact sheet
    await generateContactSheet();

    // Step 6: Generate report
    const totalTime = Date.now() - startTime;
    await generateReport(
      renderTime,
      encodingTime,
      totalTime,
      fileSize
    );

    const totalMinutes = Math.round(totalTime / 1000 / 60 * 10) / 10;
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║  ✅ TEST 02 COMPLETE                                          ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log(`\n📊 Summary:`);
    console.log(`   Frames rendered: 600/600`);
    console.log(`   Render time: ${Math.round(renderTime / 1000)}s`);
    console.log(`   Encoding time: ${Math.round(encodingTime / 1000)}s`);
    console.log(`   Total time: ${totalMinutes}min`);
    console.log(`   Output: out/the-morning-everything-changed.mp4`);
    console.log(`   Size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`\n📁 Deliverables:`);
    console.log(`   • out/the-morning-everything-changed.mp4`);
    console.log(`   • out/frames/frame_0000.jpeg ... frame_0599.jpeg`);
    console.log(`   • out/contact-sheet-6x5.jpg`);
    console.log(`   • docs/test-02-render-report.md`);

  } catch (error) {
    console.error('\n❌ TEST 02 FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();