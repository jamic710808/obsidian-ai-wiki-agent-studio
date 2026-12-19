import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const PROJECT_DIR =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_四階段升級介紹影片';
const RAW_DIR = join(PROJECT_DIR, 'assets', 'voice', 'raw');
const CLEAN_DIR = join(PROJECT_DIR, 'assets', 'voice', 'clean');
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
  console.error('Missing OPENAI_API_KEY');
  process.exit(1);
}

const LINES = [
  { id: 'S01', text: '文件越存越多，知識庫也該全面進化。', minDur: 2.7, padAfter: 0.35 },
  { id: 'S02', text: '先切分多工作區，各領域隔離零干擾。', minDur: 2.8, padAfter: 0.35 },
  { id: 'S03', text: '支援文件表格與網址，安全擷取唯讀封存。', minDur: 3.0, padAfter: 0.35 },
  { id: 'S04', text: '自動切分證據校驗，輕量審核發佈快照。', minDur: 2.9, padAfter: 0.35 },
  { id: 'S05', text: '百份原件編譯成網，每頁直連原始依據。', minDur: 2.9, padAfter: 0.35 },
  { id: 'S06', text: '問答附編號核對原文，好答案一鍵沉澱寫回。', minDur: 3.1, padAfter: 0.35 },
  { id: 'S07', text: '三維圖譜多跳檢索，連帶挖出跨頁關聯。', minDur: 3.1, padAfter: 0.38 },
  { id: 'S08', text: '內建唯讀 MCP，讓外部代理直查知識庫。', minDur: 2.9, padAfter: 0.35 },
  { id: 'S09', text: '一鍵打包 Obsidian，上千雙向連結零斷鏈。', minDur: 3.0, padAfter: 0.35 },
  { id: 'S10', text: '六類規則秒級體檢，主動揪出孤島與漂移。', minDur: 3.0, padAfter: 0.35 },
  { id: 'S11', text: '版本差異一目了然，隨時無損回滾快照。', minDur: 2.9, padAfter: 0.35 },
  { id: 'S12', text: '本機一鍵啟動，打造你的長青知識大腦。', minDur: 3.5, padAfter: 0.95 },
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
    }, 35_000);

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
              '你是專業的台灣繁體中文科技產品介紹配音員。請以溫和、清晰、自然、帶點從容自信的台灣口音，嚴格逐字朗讀使用者引號內的繁體中文句子。英文專有名詞（如 MCP、Obsidian）請自然清晰唸出。不要加上任何開頭問候、解釋、笑聲、喘息或額外字詞，只朗讀引號內這一句，語速適中俐落。',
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
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  const rawPath = join(RAW_DIR, `${line.id}.wav`);
  const cleanPath = join(CLEAN_DIR, `${line.id}.wav`);
  await writeFile(rawPath, pcmToWav(result.pcm));

  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-i', rawPath,
    '-af',
    'highpass=f=85,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-42dB:detection=peak,areverse,aresample=48000',
    '-c:a', 'pcm_s16le',
    cleanPath,
  ]);

  const speechDur = probeDuration(cleanPath);
  const leadIn = line.id === 'S01' ? 0.14 : 0.14;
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
await writeFile(
  join(PROJECT_DIR, 'assets', 'voice', 'voice_timing.json'),
  JSON.stringify(meta, null, 2),
  'utf8',
);
console.log(`ALL_12_CLIPS_DONE totalDuration=${meta.totalDuration}s`);
