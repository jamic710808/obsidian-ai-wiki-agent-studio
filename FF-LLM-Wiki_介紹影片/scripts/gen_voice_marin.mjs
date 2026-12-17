import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const PROJECT_DIR = process.cwd();
const RAW_DIR = join(PROJECT_DIR, 'assets', 'voice', 'raw');
const CLEAN_DIR = join(PROJECT_DIR, 'assets', 'voice', 'clean');
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
  console.error('Missing OPENAI_API_KEY');
  process.exit(1);
}

const LINES = [
  { id: 'S01', text: '文件越存越多，卻找不到出處嗎？', minDur: 2.6, padAfter: 0.45 },
  { id: 'S02', text: '上傳檔案，先鎖定不可變原件。', minDur: 2.6, padAfter: 0.45 },
  { id: 'S03', text: '系統自動切分證據，嚴格校驗結構。', minDur: 2.8, padAfter: 0.45 },
  { id: 'S04', text: '經你輕量審核，發佈新版本快照。', minDur: 2.8, padAfter: 0.45 },
  { id: 'S05', text: '每條規則獨立成頁，版本關聯清晰。', minDur: 2.8, padAfter: 0.45 },
  { id: 'S06', text: '提問時，每個結論都附上引用編號。', minDur: 2.8, padAfter: 0.40 },
  { id: 'S07', text: '點開編號，直接核對原文精確位置。', minDur: 2.8, padAfter: 0.45 },
  { id: 'S08', text: '切進三維圖譜，全局關聯一目了然。', minDur: 3.0, padAfter: 0.45 },
  { id: 'S09', text: '雙進程安全隔離，金鑰全程加密守護。', minDur: 3.0, padAfter: 0.45 },
  { id: 'S10', text: '接入十五家供應商與百萬上下文。', minDur: 2.8, padAfter: 0.45 },
  { id: 'S11', text: '雙擊腳本一鍵啟停，資料留在自己手中。', minDur: 3.0, padAfter: 0.45 },
  { id: 'S12', text: '立即開啟，讓每份資料都能說出證據。', minDur: 3.4, padAfter: 1.05 },
];

function pcmToWav(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function synthesizeOne(line) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1', {
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    const chunks = [];
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        ws.close();
        reject(new Error(`Timeout on ${line.id}`));
      }
    }, 30_000);

    ws.addEventListener('open', () => {
      ws.send(
        JSON.stringify({
          type: 'session.update',
          session: {
            type: 'realtime',
            output_modalities: ['audio'],
            audio: {
              output: {
                voice: 'marin',
                format: { type: 'audio/pcm', rate: 24000 },
              },
            },
            instructions:
              '你是專業的台灣繁體中文產品介紹配音員。請以溫和、清晰、自然、微帶自信的台灣口音，嚴格逐字朗讀使用者引號內的繁體中文句子。不要加上任何開頭問候、解釋、喘息或額外字詞，只朗讀這一句。語速適中偏俐落，像精緻科技產品發表短片。',
          },
        }),
      );
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.type === 'session.updated') {
        ws.send(
          JSON.stringify({
            type: 'conversation.item.create',
            item: {
              type: 'message',
              role: 'user',
              content: [{ type: 'input_text', text: `「${line.text}」` }],
            },
          }),
        );
        ws.send(JSON.stringify({ type: 'response.create' }));
      } else if (msg.type === 'response.output_audio.delta' || msg.type === 'response.audio.delta') {
        chunks.push(Buffer.from(msg.delta, 'base64'));
      } else if (msg.type === 'response.done') {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          ws.close();
          const pcm = Buffer.concat(chunks);
          if (pcm.length < 4800) {
            reject(new Error(`Empty audio on ${line.id}`));
            return;
          }
          resolve({ pcm, responseId: msg.response?.id || '' });
        }
      } else if (msg.type === 'error') {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          ws.close();
          reject(new Error(`API error on ${line.id}: ${JSON.stringify(msg.error)}`));
        }
      }
    });

    ws.addEventListener('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`WS error on ${line.id}: ${err.message || err}`));
      }
    });
  });
}

function probeDuration(wavPath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath],
    { encoding: 'utf8' },
  ).trim();
  return Number.parseFloat(out);
}

await mkdir(RAW_DIR, { recursive: true });
await mkdir(CLEAN_DIR, { recursive: true });

const timeline = [];
let cursor = 0.0;

for (const line of LINES) {
  let result;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      result = await synthesizeOne(line);
      break;
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  const rawPath = join(RAW_DIR, `${line.id}.wav`);
  const cleanPath = join(CLEAN_DIR, `${line.id}.wav`);
  await writeFile(rawPath, pcmToWav(result.pcm));

  // 去頭尾靜音、轉 48kHz、輕度高通防悶並正規化單句峰值
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-i', rawPath,
    '-af',
    'highpass=f=85,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-42dB:detection=peak,areverse,aresample=48000',
    '-c:a', 'pcm_s16le',
    cleanPath,
  ]);

  const speechDur = probeDuration(cleanPath);
  const leadIn = line.id === 'S01' ? 0.25 : 0.22;
  const beatDur = Number(Math.max(line.minDur, leadIn + speechDur + line.padAfter).toFixed(3));
  const start = Number(cursor.toFixed(3));
  const end = Number((cursor + beatDur).toFixed(3));
  cursor = end;

  timeline.push({
    id: line.id,
    text: line.text,
    responseId: result.responseId,
    voiceFile: `assets/voice/clean/${line.id}.wav`,
    speechStart: Number((start + leadIn).toFixed(3)),
    speechDuration: Number(speechDur.toFixed(3)),
    start,
    end,
    duration: beatDur,
  });
  console.log(`${line.id}: speech=${speechDur.toFixed(2)}s -> beat=${beatDur.toFixed(2)}s [${start.toFixed(2)}..${end.toFixed(2)}]`);
}

const meta = {
  model: 'gpt-realtime-2.1',
  voice: 'marin',
  language: 'zh-TW',
  totalDuration: Number(cursor.toFixed(3)),
  beats: timeline,
};

await writeFile(join(PROJECT_DIR, 'assets', 'voice', 'voice_timing.json'), JSON.stringify(meta, null, 2), 'utf8');
console.log(`TOTAL_DURATION=${meta.totalDuration}s`);
