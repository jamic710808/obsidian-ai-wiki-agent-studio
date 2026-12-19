import { createRequire } from 'node:module';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PROJ = 'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_四階段升級介紹影片';
const FRONTEND_PKG =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/frontend/package.json';
const require = createRequire(FRONTEND_PKG);
const { chromium } = require('@playwright/test');

const FPS = 60;
const WORKERS = 4;
const TIMING = JSON.parse(await readFile(join(PROJ, 'assets', 'voice', 'voice_timing_13scenes.json'), 'utf8'));
const TOTAL_FRAMES = Math.ceil(TIMING.totalDuration * FPS);
const RENDERS_DIR = join(PROJ, 'renders');
const CHUNKS_DIR = join(RENDERS_DIR, '_chunks_13scenes');

await mkdir(RENDERS_DIR, { recursive: true });
await rm(CHUNKS_DIR, { recursive: true, force: true });
await mkdir(CHUNKS_DIR, { recursive: true });

const compUrl = pathToFileURL(join(PROJ, 'src', 'composition_13scenes.html')).href;
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});

const perWorker = Math.ceil(TOTAL_FRAMES / WORKERS);
const chunkFiles = [];

console.log(`Rendering 13-scene complete cut: ${TOTAL_FRAMES} frames (${TIMING.totalDuration}s @ ${FPS}fps)...`);
const started = Date.now();

async function renderChunk(workerIdx, startFrame, endFrame) {
  const chunkPath = join(CHUNKS_DIR, `part_${workerIdx}.mp4`);
  chunkFiles[workerIdx] = chunkPath;
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(compUrl, { waitUntil: 'load' });
  await page.evaluate((tData) => window.__initTiming(tData), TIMING);
  await page.evaluate(async () => {
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? img.decode?.().catch(() => {}) : new Promise((r) => { img.onload = r; img.onerror = r; }),
      ),
    );
  });

  const ff = spawn(
    'ffmpeg',
    [
      '-v', 'error', '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(FPS),
      '-i', '-',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '17',
      '-pix_fmt', 'yuv420p',
      chunkPath,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );

  const ffDone = new Promise((resolve, reject) => {
    ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg chunk ${workerIdx} exited ${code}`))));
    ff.on('error', reject);
  });

  for (let f = startFrame; f < endFrame; f++) {
    const t = f / FPS;
    await page.evaluate((sec) => window.__seek(sec), t);
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(jpeg)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }
  ff.stdin.end();
  await ffDone;
  await page.close();
  console.log(`Worker ${workerIdx} done: frames ${startFrame}..${endFrame - 1}`);
}

const jobs = [];
for (let w = 0; w < WORKERS; w++) {
  const s = w * perWorker;
  const e = Math.min(TOTAL_FRAMES, s + perWorker);
  if (s < e) jobs.push(renderChunk(w, s, e));
}
await Promise.all(jobs);

// 驗證 Seek 決定性（含 S11B 時間點）
const pCheck = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await pCheck.goto(compUrl, { waitUntil: 'load' });
await pCheck.evaluate((tData) => window.__initTiming(tData), TIMING);
const s11b = TIMING.beats.find((b) => b.id === 'S11B');
const checkT = s11b ? s11b.start + 1.5 : 51.0;
await pCheck.evaluate((sec) => window.__seek(sec), checkT);
const detA = await pCheck.screenshot({ type: 'png' });
await pCheck.evaluate(() => window.__seek(10.0));
await pCheck.evaluate((sec) => window.__seek(sec), checkT);
const detB = await pCheck.screenshot({ type: 'png' });
console.log('DETERMINISM_CHECK:', detA.equals(detB) ? 'EXACT_PIXEL_MATCH' : 'MISMATCH');
await pCheck.close();
await browser.close();

// 合併分段影片
const listFile = join(CHUNKS_DIR, 'concat.txt');
await writeFile(listFile, chunkFiles.filter(Boolean).map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');

const videoOnly = join(RENDERS_DIR, '_13scenes_video_only.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', videoOnly]);

const masterOut = join(RENDERS_DIR, 'FF-LLM-Wiki_完全體13鏡介紹影片_FINAL.mp4');
execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-i', videoOnly,
  '-i', join(PROJ, 'assets', 'audio', 'master_mix_13scenes.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '256k',
  '-movflags', '+faststart',
  '-shortest',
  masterOut,
]);

const musicFallbackOut = join(RENDERS_DIR, 'FF-LLM-Wiki_完全體13鏡純配樂備援_FINAL.mp4');
execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-i', videoOnly,
  '-i', join(PROJ, 'assets', 'audio', 'music_only_master_13scenes.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '256k',
  '-movflags', '+faststart',
  '-shortest',
  musicFallbackOut,
]);

await rm(CHUNKS_DIR, { recursive: true, force: true });
await rm(videoOnly, { force: true });

console.log(`RENDER_13SCENES_COMPLETE in ${((Date.now() - started) / 1000).toFixed(1)}s -> ${masterOut}`);
