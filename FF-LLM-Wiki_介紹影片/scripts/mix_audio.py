from __future__ import annotations

import json
import subprocess
from pathlib import Path

PROJ = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_介紹影片")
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
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def measure_lufs(path: Path) -> tuple[float, float]:
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    i_lufs = -99.0
    tp = -99.0
    for line in res.stderr.splitlines():
        s = line.strip()
        if s.startswith("I:") and "LUFS" in s:
            i_lufs = float(s.split("I:")[1].replace("LUFS", "").strip())
        elif s.startswith("Peak:") and "dBFS" in s:
            tp = float(s.split("Peak:")[1].replace("dBFS", "").strip())
    return i_lufs, tp


meta = json.loads((PROJ / "assets" / "voice" / "voice_timing.json").read_text(encoding="utf-8"))

cursor = 0.0
beats = []
for idx, b in enumerate(meta["beats"]):
    src = CLEAN_DIR / f"{b['id']}.wav"
    dst = PACED_DIR / f"{b['id']}.wav"
    # 俐落商業節奏 1.15x（保留 marin 溫和清晰音色），將全片收斂於 36–44 秒規格內
    subprocess.check_call(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(src),
            "-af",
            "atempo=1.15,aresample=48000",
            "-c:a",
            "pcm_s16le",
            str(dst),
        ]
    )
    sd = probe_duration(dst)
    lead = 0.08 if idx == 0 else 0.10
    pad = 0.65 if idx == len(meta["beats"]) - 1 else 0.14
    dur = round(max(2.1, lead + sd + pad), 3)
    start = round(cursor, 3)
    end = round(cursor + dur, 3)
    cursor = end
    beats.append(
        {
            **b,
            "voiceFile": f"assets/voice/paced/{b['id']}.wav",
            "speechStart": round(start + lead, 3),
            "speechDuration": round(sd, 3),
            "start": start,
            "end": end,
            "duration": dur,
        }
    )

total_dur = round(cursor, 3)
meta["totalDuration"] = total_dur
meta["tempoFactor"] = 1.08
meta["bgmTrack"] = "Mixkit - Digital Clouds (https://assets.mixkit.co/music/175/175.mp3)"
meta["beats"] = beats
(PROJ / "assets" / "voice" / "voice_timing.json").write_text(
    json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8"
)
print(f"PACED TOTAL_DURATION={total_dur:.3f}s")

# 1. 合成完整旁白軌（精準延遲對位）
voice_inputs = []
voice_filters = []
for i, b in enumerate(beats):
    voice_inputs += ["-i", str(PROJ / b["voiceFile"])]
    delay_ms = int(round(b["speechStart"] * 1000))
    voice_filters.append(f"[{i}:a]adelay={delay_ms}|{delay_ms},aformat=channel_layouts=stereo[v{i}]")

v_mix = "".join(f"[v{i}]" for i in range(len(beats)))
voice_track = AUDIO_DIR / "voice_bus.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        *voice_inputs,
        "-filter_complex",
        ";".join(voice_filters)
        + f";{v_mix}amix=inputs={len(beats)}:normalize=0,apad=whole_dur={total_dur},atrim=0:{total_dur},"
        + "highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=120,alimiter=limit=0.89[vout]",
        "-map",
        "[vout]",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(voice_track),
    ]
)
v_lufs, v_tp = measure_lufs(voice_track)
# 正規化旁白軌到 -15.5 LUFS
v_gain = round(-15.5 - v_lufs, 2)
voice_norm = AUDIO_DIR / "voice_norm.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(voice_track),
        "-af",
        f"volume={v_gain}dB,alimiter=limit=0.88",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(voice_norm),
    ]
)
print("VOICE_NORM:", measure_lufs(voice_norm))

# 2. 建立純配樂備援軌（music_only.wav，-19 LUFS）與低墊底配樂軌（bgm_bed.wav，-31 LUFS 於旁白下方）
fade_out_st = max(0.5, round(total_dur - 2.2, 3))
music_only = AUDIO_DIR / "music_only.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(BGM_SRC),
        "-t",
        str(total_dur),
        "-af",
        f"aresample=48000,afade=t=in:st=0:d=0.04,afade=t=out:st={fade_out_st}:d=2.2",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(music_only),
    ]
)
m_lufs, _ = measure_lufs(music_only)
m_only_gain = round(-19.0 - m_lufs, 2)
music_only_master = AUDIO_DIR / "music_only_master.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(music_only),
        "-af",
        f"volume={m_only_gain}dB,alimiter=limit=0.89",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(music_only_master),
    ]
)
print("MUSIC_ONLY_MASTER:", measure_lufs(music_only_master))

# 旁白下的配樂墊底：壓低至約 -31 LUFS，並在 1k-4k 輕微挖空 -2.5dB 讓人聲更清透
bgm_bed = AUDIO_DIR / "bgm_bed.wav"
bed_gain = round(-30.5 - m_lufs, 2)
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(music_only),
        "-af",
        f"volume={bed_gain}dB,equalizer=f=2400:t=q:w=1.0:g=-2.5",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(bgm_bed),
    ]
)

# 3. 精選溫和 SFX 放在真實轉場與動作點（低音量，不搶口白）
sfx_events = [
    ("whoosh-short.wav", beats[1]["start"] - 0.08, 0.14),  # S01 -> S02 穿鏡
    ("pop.wav", beats[3]["start"] + 0.35, 0.15),           # S04 審核數據落地
    ("whoosh-short.wav", beats[4]["start"] - 0.08, 0.13),  # S04 -> S05 知識頁
    ("click-soft.wav", beats[5]["start"] + 0.55, 0.20),    # S06 點擊 [1] 引用
    ("whoosh-short.wav", beats[6]["start"] - 0.06, 0.13),  # S06 -> S07 展開原文抽屜
    ("whoosh-short.wav", beats[7]["start"] - 0.08, 0.14),  # S07 -> S08 進入 3D 圖譜
    ("whoosh-short.wav", beats[8]["start"] - 0.08, 0.13),  # S08 -> S09 雙進程架構
    ("pop.wav", beats[9]["start"] + 0.40, 0.14),           # S10 供應商膠囊彈出
    ("click-soft.wav", beats[10]["start"] + 0.45, 0.18),   # S11 雙擊啟動腳本
    ("chime.wav", beats[11]["start"] + 0.25, 0.18),        # S12 品牌定格
]

sfx_inputs = []
sfx_filters = []
for i, (fname, t_sec, vol) in enumerate(sfx_events):
    sfx_inputs += ["-i", str(SFX_DIR / fname)]
    dms = max(0, int(round(t_sec * 1000)))
    sfx_filters.append(f"[{i}:a]volume={vol},adelay={dms}|{dms},aformat=channel_layouts=stereo[s{i}]")

s_mix = "".join(f"[s{i}]" for i in range(len(sfx_events)))
sfx_bus = AUDIO_DIR / "sfx_bus.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        *sfx_inputs,
        "-filter_complex",
        ";".join(sfx_filters) + f";{s_mix}amix=inputs={len(sfx_events)}:normalize=0,apad=whole_dur={total_dur},atrim=0:{total_dur}[sout]",
        "-map",
        "[sout]",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(sfx_bus),
    ]
)

# 4. 總線混音：Voice + BGM Bed + SFX -> 目標約 -15 LUFS, True Peak <= -1.0 dBFS
master_raw = AUDIO_DIR / "master_raw.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(voice_norm),
        "-i",
        str(bgm_bed),
        "-i",
        str(sfx_bus),
        "-filter_complex",
        "[0:a][1:a][2:a]amix=inputs=3:normalize=0,alimiter=limit=0.89[m]",
        "-map",
        "[m]",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(master_raw),
    ]
)
raw_lufs, raw_tp = measure_lufs(master_raw)
final_gain = round(-15.5 - raw_lufs, 2)
master_mix = AUDIO_DIR / "master_mix.wav"
subprocess.check_call(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(master_raw),
        "-af",
        f"volume={final_gain}dB,alimiter=limit=0.84:level=disabled",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(master_mix),
    ]
)
print("MASTER_MIX_FINAL:", measure_lufs(master_mix))
