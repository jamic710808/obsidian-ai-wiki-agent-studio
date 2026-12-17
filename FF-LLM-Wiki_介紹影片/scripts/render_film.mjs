import { createRequire } from 'node:module';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PROJ = 'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_介紹影片';
const FRONTEND_PKG =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/frontend/package.json';
const require = createRequire(FRONTEND_PKG);
const { chromium } = require('@playwright/test');

const FPS = 60;
const WORKERS = 4;
const OUT_TAG = process.argv[2] || 'v1';
const TIMING = JSON.parse(await readFile(join(PROJ, 'assets', 'voice', 'voice_timing.json'), 'utf8'));
const TOTAL_FRAMES = Math.ceil(TIMING.totalDuration * FPS);
const RENDERS_DIR = join(PROJ, 'renders');
const CHUNKS_DIR = join(RENDERS_DIR, `_chunks_${OUT_TAG}`);

await mkdir(RENDERS_DIR, { recursive: true });
await rm(CHUNKS_DIR, { recursive: true, force: true });
await mkdir(CHUNKS_DIR, { recursive: true });

const compUrl = pathToFileURL(join(PROJ, 'src', 'composition.html')).href;
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});

const perWorker = Math.ceil(TOTAL_FRAMES / WORKERS);
const chunkFiles = [];

console.log(`Rendering ${TOTAL_FRAMES} frames (${TIMING.totalDuration}s @ ${FPS}fps) with ${WORKERS} workers...`);
const started = Date.now();

async function renderChunk(workerIdx, startFrame, endFrame) {
  const chunkPath = join(CHUNKS_DIR, `part_${workerIdx}.mp4`);
  chunkFiles[workerIdx] = chunkPath;
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(compUrl, { waitUntil: 'load' });
  await page.evaluate((tData) => {
    window.__initTiming(tData);
  }, TIMING);
  // 確保所有圖片解碼完成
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

// 另擷取 1 張高畫質海報封面圖（S01 t=0.8s）並做決定性雙次尋幀比對（Determinism check）
const pCheck = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await pCheck.goto(compUrl, { waitUntil: 'load' });
await pCheck.evaluate((tData) => window.__initTiming(tData), TIMING);
await pCheck.evaluate(() => window.__seek(0.8));
await pCheck.screenshot({ path: join(RENDERS_DIR, 'poster.png'), type: 'png' });

// 驗證 Seek 決定性：先跳到 22.5s 再跳回 12.0s vs 直接跳到 12.0s 必須位元組完全一致
await pCheck.evaluate(() => window.__seek(12.0));
const detA = await pCheck.screenshot({ type: 'png' });
await pCheck.evaluate(() => window.__seek(22.5));
await pCheck.evaluate(() => window.__seek(12.0));
const detB = await pCheck.screenshot({ type: 'png' });
const deterministic = detA.equals(detB);
console.log('DETERMINISM_CHECK:', deterministic ? 'EXACT_PIXEL_MATCH' : 'MISMATCH');
await pCheck.close();
await browser.close();

// 合併分段影片
const listFile = join(CHUNKS_DIR, 'concat.txt');
await writeFile(listFile, chunkFiles.filter(Boolean).map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');

const videoOnly = join(RENDERS_DIR, `${OUT_TAG}_video_only.mp4`);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', videoOnly]);

// 合成主成片（含旁白 + 配樂 + 音效，AAC 256k）
const masterOut = join(RENDERS_DIR, `FF-LLM-Wiki_介紹影片_${OUT_TAG}.mp4`);
execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-i', videoOnly,
  '-i', join(PROJ, 'assets', 'audio', 'master_mix.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '256k',
  '-movflags', '+faststart',
  '-shortest',
  masterOut,
]);

// 合成純配樂備援版（Music-Only Fallback）
const musicFallbackOut = join(RENDERS_DIR, `FF-LLM-Wiki_純配樂備援_${OUT_TAG}.mp4`);
execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-i', videoOnly,
  '-i', join(PROJ, 'assets', 'audio', 'music_only_master.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '256k',
  '-movflags', '+faststart',
  '-shortest',
  musicFallbackOut,
]);

await rm(CHUNKS_DIR, { recursive: true, force: true });
await rm(videoOnly, { force: true });

console.log(`RENDER_COMPLETE in ${((Date.now() - started) / 1000).toFixed(1)}s -> ${masterOut}`);
