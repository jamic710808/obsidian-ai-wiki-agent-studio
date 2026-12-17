import json
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\Obsidian_AI知識庫與Agent_動畫工坊")
BGM_SRC = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_介紹影片\assets\bgm\serene_view_443.mp3")
AUDIO = ROOT / "audio"
AUDIO.mkdir(exist_ok=True)

tl = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
film = json.loads((ROOT / "film.json").read_text(encoding="utf-8"))
total_dur = tl["durationSeconds"]
bgm_len = round(total_dur - 0.12, 3)

# 1. 本地化無版權配樂（Mixkit Serene View — 免費無版權可商用）
local_bgm_mp3 = AUDIO / "mixkit-serene-view-443.mp3"
shutil.copy2(BGM_SRC, local_bgm_mp3)

# 先組一條純旁白對齊參考軌，供配樂做溫柔側鏈閃避（Sidechain Ducking）
voice_ref = AUDIO / "_voice_ref.wav"
args = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={total_dur:.3f}"]
filters = []
labels = ["[0:a]"]
for idx, sc in enumerate(tl["scenes"], start=1):
    args += ["-i", str(ROOT / sc["voice"])]
    delay_ms = round((sc["voiceStartFrame"] / tl["fps"]) * 1000)
    filters.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={delay_ms}|{delay_ms}[v{idx}]")
    labels.append(f"[v{idx}]")
filters.append("".join(labels) + f"amix=inputs={len(labels)}:duration=first:normalize=0,atrim=duration={total_dur:.3f}[vout]")
subprocess.run(args + ["-filter_complex", ";".join(filters), "-map", "[vout]", str(voice_ref)], check=True)

# 生成無縫循環、柔化且隨人聲自動閃避的暖調配樂母軌 audio/bgm-warm.wav
bgm_wav = AUDIO / "bgm-warm.wav"
fade_out_st = max(0.5, bgm_len - 2.8)
fc = (
    f"[0:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=65,lowpass=f=11000,"
    f"atrim=duration={bgm_len:.3f},afade=t=in:st=0:d=1.2,afade=t=out:st={fade_out_st:.3f}:d=2.8,volume=0.85[bgm];"
    f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=duration={bgm_len:.3f}[key];"
    f"[bgm][key]sidechaincompress=threshold=0.02:ratio=4.2:attack=55:release=320:makeup=1[ducked]"
)
subprocess.run([
    "ffmpeg", "-y", "-v", "error",
    "-stream_loop", "-1", "-i", str(local_bgm_mp3),
    "-i", str(voice_ref),
    "-filter_complex", fc,
    "-map", "[ducked]",
    "-t", f"{bgm_len:.3f}",
    "-c:a", "pcm_s16le",
    str(bgm_wav),
], check=True)
voice_ref.unlink(missing_ok=True)

# 2. 合成四個溫暖細緻的手繪動作音效（純標準庫生成，溫潤不刺耳）
SR = 48000
def write_wav(path, samples):
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        data = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples)
        wf.writeframes(data)

# (a) 金魚泡泡「啵」
pop_n = int(SR * 0.16)
write_wav(AUDIO / "sfx-pop.wav", [
    math.sin(2 * math.pi * (280 + 520 * (i / pop_n)) * (i / SR)) * math.exp(-i / (SR * 0.045)) * 0.55
    for i in range(pop_n)
])

# (b) 銅鎖「咔嗒」
lock_n = int(SR * 0.18)
write_wav(AUDIO / "sfx-lock.wav", [
    (math.sin(2 * math.pi * 1350 * (i / SR)) * math.exp(-i / (SR * 0.015))
     + (0.7 * math.sin(2 * math.pi * 920 * ((i - int(SR * 0.055)) / SR)) * math.exp(-(i - int(SR * 0.055)) / (SR * 0.022)) if i > int(SR * 0.055) else 0.0)) * 0.5
    for i in range(lock_n)
])

# (c) 木頭印章「咚」
stamp_n = int(SR * 0.22)
write_wav(AUDIO / "sfx-stamp.wav", [
    math.sin(2 * math.pi * (160 - 70 * (i / stamp_n)) * (i / SR)) * math.exp(-i / (SR * 0.055)) * 0.65
    for i in range(stamp_n)
])

# (d) 溫潤和弦提示「叮咚」（入庫與擊掌）
chime_n = int(SR * 0.55)
write_wav(AUDIO / "sfx-chime.wav", [
    (math.sin(2 * math.pi * 587.33 * (i / SR)) * math.exp(-i / (SR * 0.18)) * 0.35
     + (math.sin(2 * math.pi * 880.0 * ((i - int(SR * 0.12)) / SR)) * math.exp(-(i - int(SR * 0.12)) / (SR * 0.22)) * 0.35 if i > int(SR * 0.12) else 0.0))
    for i in range(chime_n)
])

# 3. 依鎖定場景起點掛載 audioTracks 至 film.json
scenes_by_id = {s["id"]: s for s in tl["scenes"]}
fps = tl["fps"]
def at(sid, frac):
    sc = scenes_by_id[sid]
    return round((sc["startFrame"] + sc["durationFrames"] * frac) / fps, 3)

film["audioTracks"] = [
    {"file": "audio/bgm-warm.wav", "startSeconds": 0.0, "gain": 0.18},
    {"file": "audio/sfx-pop.wav", "startSeconds": at("opening-amnesia", 0.22), "gain": 0.28},
    {"file": "audio/sfx-lock.wav", "startSeconds": at("immutable-raw", 0.26), "gain": 0.28},
    {"file": "audio/sfx-stamp.wav", "startSeconds": at("compile-wiki", 0.52), "gain": 0.30},
    {"file": "audio/sfx-chime.wav", "startSeconds": at("curated-deposit", 0.66), "gain": 0.26},
    {"file": "audio/sfx-chime.wav", "startSeconds": at("monday-magic", 0.56), "gain": 0.30},
]
(ROOT / "film.json").write_text(json.dumps(film, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"AUDIO_TRACKS_READY: bgm={bgm_len}s, total_tracks={len(film['audioTracks'])}")
