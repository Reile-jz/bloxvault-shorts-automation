import { renderMedia, selectComposition } from '@remotion/renderer';
import { bundle } from '@remotion/bundler';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

async function renderFrames() {
  const framesDir = path.join(__dirname, '..', 'out', 'frames');
  if (!fs.existsSync(framesDir)) {
    fs.mkdirSync(framesDir, { recursive: true });
  }

  console.log('Bundling...');
  const bundleResult = await bundle({
    entryPoint: path.join(__dirname, '..', 'Root.tsx'),
    webpackOverride: (config) => config,
  });

  console.log('Selecting composition...');
  const composition = await selectComposition({
    serveUrl: bundleResult.serveUrl,
    id: 'the-morning-everything-changed',
    inputProps: {},
  });

  console.log(`Rendering ${composition.durationInFrames} frames to ${framesDir}...`);

  await new Promise<void>((resolve, reject) => {
    let copiedFrames = 0;
    let lastFrame = -1;

    // Monitor temp directory for frames
    const tempBaseDir = path.join(process.env.LOCALAPPDATA || '', 'Temp');
    
    function copyNewFrames() {
      try {
        const entries = fs.readdirSync(tempBaseDir);
        const tempDirs = entries
          .filter(e => e.startsWith('react-motion-render'))
          .map(e => path.join(tempBaseDir, e))
          .filter(d => fs.statSync(d).isDirectory());

        for (const tempDir of tempDirs) {
          try {
            const files = fs.readdirSync(tempDir);
            const jpegFiles = files.filter(f => f.endsWith('.jpeg') || f.endsWith('.jpg'));
            
            for (const file of jpegFiles) {
              const match = file.match(/element-(\d+)\.jpeg/);
              if (match) {
                const frameNum = parseInt(match[1], 10);
                if (frameNum > lastFrame) {
                  const src = path.join(tempDir, file);
                  const dst = path.join(framesDir, `frame_${String(frameNum).padStart(4, '0')}.jpeg`);
                  fs.copyFileSync(src, dst);
                  copiedFrames++;
                  lastFrame = frameNum;
                  console.log(`Copied frame ${frameNum} (total: ${copiedFrames})`);
                }
              }
            }
          } catch (e) {
            // Ignore errors for individual temp dirs
          }
        }
      } catch (e) {
        // Ignore errors reading temp base dir
      }
    }

    // Start the render process
    console.log('Starting render...');
    const renderProc = spawn('npx', [
      'remotion', 'render', 'Root.tsx', 'the-morning-everything-changed',
      'out/the-morning-everything-changed.mp4',
      '--disallow-parallel-encoding',
      '--concurrency=1',
      '--image-format=jpeg',
      '--log=verbose'
    ], {
      cwd: path.join(__dirname, '..'),
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let renderOutput = '';
    renderProc.stdout.on('data', (data) => {
      const output = data.toString().trim();
      console.log(output);
      renderOutput += output;
    });

    renderProc.stderr.on('data', (data) => {
      console.error(data.toString().trim());
    });

    // Monitor temp directory for frames
    const monitorInterval = setInterval(copyNewFrames, 1000);

    renderProc.on('close', async (code) => {
      clearInterval(monitorInterval);
      console.log(`Render process exited with code ${code}`);
      console.log(`Total frames copied: ${copiedFrames}`);
      
      if (copiedFrames > 0) {
        console.log('Stitching frames with FFmpeg...');
        await stitchFrames();
      } else {
        console.error('No frames were copied!');
        reject(new Error('No frames rendered'));
      }
    });

    async function stitchFrames() {
      const outputPath = path.join(__dirname, '..', 'out', 'the-morning-everything-changed.mp4');
      
      // Ensure output directory exists
      const outputDir = path.dirname(outputPath);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      const ffmpeg = spawn('ffmpeg', [
        '-framerate', '30',
        '-i', path.join(framesDir, 'frame_%04d.jpeg'),
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-crf', '18',
        '-y',
        outputPath
      ]);

      ffmpeg.stdout.on('data', (data) => console.log(data.toString().trim()));
      ffmpeg.stderr.on('data', (data) => console.error(data.toString().trim()));

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          console.log('SUCCESS: Video created at', outputPath);
          
          // Generate contact sheet
          generateContactSheet();
          
          resolve();
        } else {
          console.error('FFmpeg failed with code', code);
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });
    }

    function generateContactSheet() {
      console.log('Generating contact sheet...');
      // Use ImageMagick or sharp to create contact sheet
      // For now, we'll just note the frames exist
      console.log('Contact sheet generation would go here');
      console.log(`Frames available in: ${framesDir}`);
    }
  });
}

renderFrames().catch(console.error);