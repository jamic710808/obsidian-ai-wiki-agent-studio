import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const PROJECT_DIR =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_四階段升級_動畫工坊';
const AUDIO_DIR = join(PROJECT_DIR, 'audio');
const RAW_DIR = join(AUDIO_DIR, 'raw');
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
  console.error('Missing OPENAI_API_KEY in environment');
  process.exit(1);
}

const film = JSON.parse(await readFile(join(PROJECT_DIR, 'film.json'), 'utf8'));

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

function synthesizeOne(scene) {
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
        reject(new Error(`Timeout on ${scene.id}`));
      }
    }, 60_000);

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
              '你是專業的台灣繁體中文動畫說書人。請用溫和、清晰、微帶生活幽默感、像跟朋友聊續集故事一樣的自然台灣口音，嚴格逐字朗讀使用者引號內的繁體中文旁白。不要加任何開頭問候、解釋、笑聲或額外字詞，只自然清晰地念出引號裡的句子。英文專有名詞（如 AI、Markdown、PDF、Word、CSV、SSRF、MCP、Obsidian、Vault、Token）請自然清晰唸出。',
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
              content: [{ type: 'input_text', text: `「${scene.narration}」` }],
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
            reject(new Error(`Empty audio on ${scene.id}`));
            return;
          }
          resolve({ pcm, responseId: msg.response?.id || '' });
        }
      } else if (msg.type === 'error') {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          ws.close();
          reject(new Error(`API error on ${scene.id}: ${JSON.stringify(msg.error)}`));
        }
      }
    });

    ws.addEventListener('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`WS error on ${scene.id}: ${err.message || err}`));
      }
    });
  });
}

function probeDuration(wavPath) {
  return Number.parseFloat(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath],
      { encoding: 'utf8' },
    ).trim(),
  );
}

await mkdir(RAW_DIR, { recursive: true });

const manifest = [];
for (const scene of film.scenes) {
  let result;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      result = await synthesizeOne(scene);
      break;
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  const rawPath = join(RAW_DIR, `${scene.id}.wav`);
  const outPath = join(AUDIO_DIR, `${scene.id}.wav`);
  await writeFile(rawPath, pcmToWav(result.pcm));

  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-i', rawPath,
    '-af',
    'highpass=f=80,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB:detection=peak,areverse,loudnorm=I=-16:TP=-2.0:LRA=8,aresample=48000',
    '-ac', '1',
    '-c:a', 'pcm_s16le',
    outPath,
  ]);

  const bytes = await readFile(outPath);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const dur = probeDuration(outPath);

  await writeFile(
    `${outPath}.json`,
    JSON.stringify(
      {
        engine: 'openai-gpt-realtime-2.1',
        voice: 'marin',
        language: 'zh-TW',
        text: scene.narration.trim(),
        responseId: result.responseId,
        durationSeconds: Number(dur.toFixed(3)),
        audioSha256: sha,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  // 更新 film.json 綁定該音檔
  scene.voice = `audio/${scene.id}.wav`;
  scene.externalVoiceVerified = true;

  manifest.push({
    id: scene.id,
    responseId: result.responseId,
    durationSeconds: Number(dur.toFixed(3)),
    file: `audio/${scene.id}.wav`,
    audioSha256: sha,
  });
  console.log(`${scene.id}: ${dur.toFixed(2)}s (${result.responseId})`);
}

await writeFile(join(PROJECT_DIR, 'film.json'), JSON.stringify(film, null, 2) + '\n', 'utf8');
await writeFile(
  join(AUDIO_DIR, 'voice-manifest.json'),
  JSON.stringify({ model: 'gpt-realtime-2.1', voice: 'marin', language: 'zh-TW', clips: manifest }, null, 2) + '\n',
  'utf8',
);
console.log(`ALL_VOICE_DONE: ${manifest.length} clips`);
