from __future__ import annotations

import json
import subprocess
from pathlib import Path

PROJ = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_四階段升級介紹影片")
CLEAN_DIR = PROJ / "assets" / "voice" / "clean"
PACED_DIR = PROJ / "assets" / "voice" / "paced"
AUDIO_DIR = PROJ / "assets" / "audio"
SFX_DIR = PROJ / "assets" / "sfx"
BGM_SRC = PROJ / "assets" / "bgm" / "digital_clouds_175.mp3"

PACED_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_DIR.mkdir(parents=True, exist_ok=True)


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def measure_lufs(path: Path) -> tuple[float, float]:
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    i_lufs, tp = -99.0, -99.0
    for line in res.stderr.splitlines():
        s = line.strip()
        if s.startswith("I:") and "LUFS" in s:
            i_lufs = float(s.split("I:")[1].replace("LUFS", "").strip())
        elif s.startswith("Peak:") and "dBFS" in s:
            tp = float(s.split("Peak:")[1].replace("dBFS", "").strip())
    return i_lufs, tp


# 讀取原 12 鏡（絕不修改原檔）與新增的 S11B，插入於 S11 與 S12 之間
base_meta = json.loads((PROJ / "assets" / "voice" / "voice_timing.json").read_text(encoding="utf-8"))
s11b_meta = json.loads((PROJ / "assets" / "voice" / "s11b_meta.json").read_text(encoding="utf-8"))

TEMPO = 1.12
# 對 S11B 執行相同 1.12x 調速
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y",
        "-i", str(CLEAN_DIR / "S11B.wav"),
        "-af", f"atempo={TEMPO},aresample=48000",
        "-c:a", "pcm_s16le",
        str(PACED_DIR / "S11B.wav"),
    ]
)

raw_beats = [
    *base_meta["beats"][:11],  # S01..S11
    {
        "id": "S11B",
        "text": s11b_meta["text"],
        "responseId": s11b_meta["responseId"],
        "voiceFile": "assets/voice/paced/S11B.wav",
    },
    base_meta["beats"][11],    # S12
]

cursor = 0.0
beats = []
for idx, b in enumerate(raw_beats):
    wav_path = PROJ / b["voiceFile"]
    sd = probe_duration(wav_path)
    lead = 0.08 if idx == 0 else 0.12
    pad = 0.85 if idx == len(raw_beats) - 1 else 0.20
    dur = round(max(2.4, lead + sd + pad), 3)
    start = round(cursor, 3)
    end = round(cursor + dur, 3)
    cursor = end
    beats.append(
        {
            "id": b["id"],
            "text": b["text"],
            "responseId": b["responseId"],
            "voiceFile": b["voiceFile"],
            "speechStart": round(start + lead, 3),
            "speechDuration": round(sd, 3),
            "start": start,
            "end": end,
            "duration": dur,
        }
    )

total_dur = round(cursor, 3)
out_meta = {
    "model": "gpt-realtime-2.1",
    "voice": "marin",
    "language": "zh-TW",
    "edition": "plan_b_13scenes_complete",
    "totalDuration": total_dur,
    "tempoFactor": TEMPO,
    "bgmTrack": "Mixkit - Digital Clouds (Royalty-Free, digital_clouds_175.mp3)",
    "beats": beats,
}
(PROJ / "assets" / "voice" / "voice_timing_13scenes.json").write_text(
    json.dumps(out_meta, ensure_ascii=False, indent=2), encoding="utf-8"
)
print(f"13-SCENE TOTAL_DURATION={total_dur:.3f}s")

# 1. 旁白總線
voice_inputs = []
voice_filters = []
for i, b in enumerate(beats):
    voice_inputs += ["-i", str(PROJ / b["voiceFile"])]
    delay_ms = int(round(b["speechStart"] * 1000))
    voice_filters.append(f"[{i}:a]adelay={delay_ms}|{delay_ms},aformat=channel_layouts=stereo[v{i}]")

v_mix = "".join(f"[v{i}]" for i in range(len(beats)))
voice_bus = AUDIO_DIR / "voice_bus_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", *voice_inputs,
        "-filter_complex",
        ";".join(voice_filters)
        + f";{v_mix}amix=inputs={len(beats)}:normalize=0,apad=whole_dur={total_dur},atrim=0:{total_dur},"
        + "highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=1.4,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=120,alimiter=limit=0.89[vout]",
        "-map", "[vout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(voice_bus),
    ]
)
v_lufs, _ = measure_lufs(voice_bus)
voice_norm = AUDIO_DIR / "voice_norm_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-i", str(voice_bus),
        "-af", f"volume={round(-15.5 - v_lufs, 2)}dB,alimiter=limit=0.88",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(voice_norm),
    ]
)

# 2. 配樂與純配樂備援
fade_out_st = max(0.5, round(total_dur - 2.4, 3))
music_only = AUDIO_DIR / "music_only_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-i", str(BGM_SRC), "-t", str(total_dur),
        "-af", f"aresample=48000,afade=t=in:st=0:d=0.04,afade=t=out:st={fade_out_st}:d=2.4",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(music_only),
    ]
)
m_lufs, _ = measure_lufs(music_only)
music_only_master = AUDIO_DIR / "music_only_master_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-i", str(music_only),
        "-af", f"volume={round(-19.0 - m_lufs, 2)}dB,alimiter=limit=0.89",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(music_only_master),
    ]
)
bgm_bed = AUDIO_DIR / "bgm_bed_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-i", str(music_only),
        "-af", f"volume={round(-30.5 - m_lufs, 2)}dB,equalizer=f=2400:t=q:w=1.0:g=-2.5",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(bgm_bed),
    ]
)

# 3. 13 鏡 SFX 對位
sfx_events = [
    ("whoosh-short.wav", beats[1]["start"] - 0.08, 0.13),
    ("whoosh-short.wav", beats[2]["start"] - 0.08, 0.12),
    ("pop.wav", beats[3]["start"] + 0.35, 0.14),
    ("whoosh-short.wav", beats[4]["start"] - 0.08, 0.12),
    ("click-soft.wav", beats[5]["start"] + 0.45, 0.18),
    ("whoosh-short.wav", beats[6]["start"] - 0.08, 0.14),
    ("whoosh-short.wav", beats[7]["start"] - 0.08, 0.13),
    ("pop.wav", beats[8]["start"] + 0.35, 0.14),
    ("click-soft.wav", beats[9]["start"] + 0.35, 0.16),
    ("whoosh-short.wav", beats[10]["start"] - 0.08, 0.13),
    ("whoosh-short.wav", beats[11]["start"] - 0.08, 0.13),  # S11 -> S11B 雙進程加密
    ("chime.wav", beats[12]["start"] + 0.28, 0.17),         # S12 品牌定格
]
sfx_inputs, sfx_filters = [], []
for i, (fname, t_sec, vol) in enumerate(sfx_events):
    sfx_inputs += ["-i", str(SFX_DIR / fname)]
    delay_ms = max(0, int(round(t_sec * 1000)))
    sfx_filters.append(
        f"[{i}:a]highpass=f=180,lowpass=f=9500,volume={vol},adelay={delay_ms}|{delay_ms},aformat=channel_layouts=stereo[s{i}]"
    )
s_mix = "".join(f"[s{i}]" for i in range(len(sfx_events)))
sfx_bus = AUDIO_DIR / "sfx_bus_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", *sfx_inputs,
        "-filter_complex",
        ";".join(sfx_filters) + f";{s_mix}amix=inputs={len(sfx_events)}:normalize=0,apad=whole_dur={total_dur},atrim=0:{total_dur}[sout]",
        "-map", "[sout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(sfx_bus),
    ]
)

# 4. 總線混音
master_raw = AUDIO_DIR / "master_raw_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y",
        "-i", str(voice_norm), "-i", str(bgm_bed), "-i", str(sfx_bus),
        "-filter_complex", "[0:a][1:a][2:a]amix=inputs=3:normalize=0,alimiter=limit=0.87[mout]",
        "-map", "[mout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(master_raw),
    ]
)
r_lufs, _ = measure_lufs(master_raw)
master_mix = AUDIO_DIR / "master_mix_13scenes.wav"
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-i", str(master_raw),
        "-af", f"volume={round(-15.5 - r_lufs, 2)}dB,alimiter=limit=0.86",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(master_mix),
    ]
)
print("MASTER_MIX_13SCENES:", measure_lufs(master_mix))
print("MUSIC_ONLY_13SCENES:", measure_lufs(music_only_master))
