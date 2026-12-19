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

const LINE = {
  id: 'S11B',
  text: '雙進程加密守護金鑰，支援十五家模型供應商。',
};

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
              '你是專業的台灣繁體中文科技產品介紹配音員。請以溫和、清晰、自然、帶點從容自信的台灣口音，嚴格逐字朗讀使用者引號內的繁體中文句子。不要加上任何開頭問候、解釋、笑聲、喘息或額外字詞，只朗讀引號內這一句，語速適中俐落。',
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

await mkdir(RAW_DIR, { recursive: true });
await mkdir(CLEAN_DIR, { recursive: true });

const result = await synthesizeOne(LINE);
const rawPath = join(RAW_DIR, 'S11B.wav');
const cleanPath = join(CLEAN_DIR, 'S11B.wav');
await writeFile(rawPath, pcmToWav(result.pcm));

execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-i', rawPath,
  '-af',
  'highpass=f=85,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-42dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-42dB:detection=peak,areverse,aresample=48000',
  '-c:a', 'pcm_s16le',
  cleanPath,
]);

await writeFile(
  join(PROJECT_DIR, 'assets', 'voice', 's11b_meta.json'),
  JSON.stringify({ id: LINE.id, text: LINE.text, responseId: result.responseId }, null, 2),
  'utf8',
);
console.log(`S11B synthesized: responseId=${result.responseId}`);
