from __future__ import annotations

import json
import subprocess
from pathlib import Path

PROJ = Path(r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_四階段升級介紹影片")
CLEAN_DIR = PROJ / "assets" / "voice" / "clean"
PACED_DIR = PROJ / "assets" / "voice" / "paced"
AUDIO_DIR = PROJ / "assets" / "audio"
SFX_DIR = PROJ / "assets" / "sfx"
# 採用我們常用的免費無版權 Mixkit 清爽科技感配樂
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
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(path),
            "-af",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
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

TEMPO = 1.12
cursor = 0.0
beats = []
for idx, b in enumerate(meta["beats"]):
    src = CLEAN_DIR / f"{b['id']}.wav"
    dst = PACED_DIR / f"{b['id']}.wav"
    # 溫和偏俐落商業節奏 1.12x（完整保留 marin 溫潤清晰聲線）
    subprocess.check_call(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(src),
            "-af",
            f"atempo={TEMPO},aresample=48000",
            "-c:a",
            "pcm_s16le",
            str(dst),
        ]
    )
    sd = probe_duration(dst)
    lead = 0.08 if idx == 0 else 0.12
    pad = 0.85 if idx == len(meta["beats"]) - 1 else 0.20
    dur = round(max(2.4, lead + sd + pad), 3)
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
meta["tempoFactor"] = TEMPO
meta["bgmTrack"] = "Mixkit - Digital Clouds (Royalty-Free, digital_clouds_175.mp3)"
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
        + "highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=1.4,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=120,alimiter=limit=0.89[vout]",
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
v_lufs, _ = measure_lufs(voice_track)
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

# 2. 建立純配樂備援軌（music_only_master.wav，-19 LUFS）與低墊底配樂軌（bgm_bed.wav，-30.5 LUFS）
fade_out_st = max(0.5, round(total_dur - 2.4, 3))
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
        f"aresample=48000,afade=t=in:st=0:d=0.04,afade=t=out:st={fade_out_st}:d=2.4",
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

# 3. 精選低底噪溫和 SFX 放在真實轉場與動作點
sfx_events = [
    ("whoosh-short.wav", beats[1]["start"] - 0.08, 0.13),  # S01 -> S02 多工作區
    ("whoosh-short.wav", beats[2]["start"] - 0.08, 0.12),  # S02 -> S03 URL/多格式攝入
    ("pop.wav", beats[3]["start"] + 0.35, 0.14),           # S04 輕量審核計數落地
    ("whoosh-short.wav", beats[4]["start"] - 0.08, 0.12),  # S04 -> S05 面棧知識頁
    ("click-soft.wav", beats[5]["start"] + 0.45, 0.18),    # S06 點擊原文編號與沉澱閉環
    ("whoosh-short.wav", beats[6]["start"] - 0.08, 0.14),  # S06 -> S07 進入 3D 多跳星圖
    ("whoosh-short.wav", beats[7]["start"] - 0.08, 0.13),  # S07 -> S08 MCP 唯讀直連
    ("pop.wav", beats[8]["start"] + 0.35, 0.14),           # S09 Obsidian 227 檔結構展開
    ("click-soft.wav", beats[9]["start"] + 0.35, 0.16),    # S10 100/100 健康體檢落地
    ("whoosh-short.wav", beats[10]["start"] - 0.08, 0.13), # S10 -> S11 快照 Diff 回滾
    ("chime.wav", beats[11]["start"] + 0.28, 0.17),        # S12 品牌定格收尾
]

sfx_inputs = []
sfx_filters = []
for i, (fname, t_sec, vol) in enumerate(sfx_events):
    sfx_inputs += ["-i", str(SFX_DIR / fname)]
    delay_ms = max(0, int(round(t_sec * 1000)))
    sfx_filters.append(
        f"[{i}:a]highpass=f=180,lowpass=f=9500,volume={vol},adelay={delay_ms}|{delay_ms},aformat=channel_layouts=stereo[s{i}]"
    )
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
        ";".join(sfx_filters)
        + f";{s_mix}amix=inputs={len(sfx_events)}:normalize=0,apad=whole_dur={total_dur},atrim=0:{total_dur}[sout]",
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

# 4. 總線混音並精準正規化至 -15.5 LUFS、真峰值 <= -1.2 dBFS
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
        "[0:a][1:a][2:a]amix=inputs=3:normalize=0,alimiter=limit=0.87[mout]",
        "-map",
        "[mout]",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(master_raw),
    ]
)
r_lufs, r_tp = measure_lufs(master_raw)
m_gain = round(-15.5 - r_lufs, 2)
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
        f"volume={m_gain}dB,alimiter=limit=0.86",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:a",
        "pcm_s16le",
        str(master_mix),
    ]
)
print("MASTER_MIX:", measure_lufs(master_mix))
