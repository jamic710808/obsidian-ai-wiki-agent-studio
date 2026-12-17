import json
import os
import re
import subprocess
import sys

PROJ = r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_介紹影片"
TAG = sys.argv[1] if len(sys.argv) > 1 else "v2"
VIDEO = os.path.join(PROJ, "renders", f"FF-LLM-Wiki_介紹影片_{TAG}.mp4")
OUT_DIR = os.path.join(PROJ, "renders", "gauntlet")
os.makedirs(OUT_DIR, exist_ok=True)

with open(os.path.join(PROJ, "assets", "voice", "voice_timing.json"), "r", encoding="utf-8") as f:
    timing = json.load(f)

# 1. ffprobe 基本資訊
probe_out = subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", VIDEO],
    text=True, encoding="utf-8"
)
probe = json.loads(probe_out)

# 2. freezedetect (n=0.002, d=0.4s)
p_freeze = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-vf", "freezedetect=n=0.002:d=0.4", "-f", "null", "-"],
    capture_output=True, text=True, encoding="utf-8", errors="replace"
)
freeze_events = []
cur_start = None
for line in p_freeze.stderr.splitlines():
    m1 = re.search(r"freeze_start:\s*([0-9.]+)", line)
    m2 = re.search(r"freeze_end:\s*([0-9.]+).*freeze_duration:\s*([0-9.]+)", line)
    if m1:
        cur_start = float(m1.group(1))
    if m2:
        freeze_events.append({
            "start": cur_start if cur_start is not None else round(float(m2.group(1)) - float(m2.group(2)), 3),
            "end": float(m2.group(1)),
            "duration": float(m2.group(2)),
        })
        cur_start = None
total_freeze = round(sum(e["duration"] for e in freeze_events), 3)

# 3. ebur128 響度與真峰值
p_ebur = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True, text=True, encoding="utf-8", errors="replace"
)
def find_last(pat, txt):
    ms = re.findall(pat, txt)
    return float(ms[-1]) if ms else None

lufs = find_last(r"I:\s*(-?[0-9.]+)\s*LUFS", p_ebur.stderr)
lra = find_last(r"LRA:\s*(-?[0-9.]+)\s*LU", p_ebur.stderr)
true_peak = find_last(r"Peak:\s*(-?[0-9.]+)\s*dBFS", p_ebur.stderr)

# 4. 每 0.5 秒兩張 Contact Sheets (6x8 = 48格 -> 0..24s 與 24..44s)
font_arg = "fontfile='C\\:/Windows/Fonts/arial.ttf'"
for idx, (ss, to) in enumerate([(0, 24), (24, 48)], start=1):
    cs_path = os.path.join(OUT_DIR, f"{TAG}_contact_sheet_{idx}.jpg")
    vf = (
        f"fps=2,scale=320:180,"
        f"drawtext={font_arg}:text='%{{pts\\:flt}}s':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.65,"
        f"tile=6x8"
    )
    subprocess.check_call([
        "ffmpeg", "-v", "error", "-y",
        "-ss", str(ss), "-to", str(to),
        "-i", VIDEO,
        "-vf", vf,
        "-frames:v", "1", "-q:v", "3",
        cs_path,
    ])

# 5. 擷取 12 張高解析原尺寸檢驗幀（涵蓋每個關鍵畫面＋轉場瞬間）
beats = {b["id"]: b for b in timing["beats"]}
key_frames = [
    ("01_s01_hero", 0.9),
    ("02_s02_sources", beats["S02"]["start"] + 1.4),
    ("03_s03_compile", beats["S03"]["start"] + 1.8),
    ("04_s04_review", beats["S04"]["start"] + 1.6),
    ("05_s05_wiki", beats["S05"]["start"] + 1.6),
    ("06_s06_chat", beats["S06"]["start"] + 1.6),
    ("07_s06_to_s07_wipe", beats["S07"]["start"] + 0.11),
    ("08_s07_evidence", beats["S07"]["start"] + 1.8),
    ("09_s07_to_s08_wipe", beats["S08"]["start"] + 0.11),
    ("10_s08_graph", beats["S08"]["start"] + 1.8),
    ("11_s09_arch", beats["S09"]["start"] + 1.9),
    ("12_s10_settings", beats["S10"]["start"] + 1.6),
    ("13_s11_bat", beats["S11"]["start"] + 2.2),
    ("14_s12_cta", beats["S12"]["start"] + 2.2),
]
frame_paths = []
for name, ts in key_frames:
    fp = os.path.join(OUT_DIR, f"{TAG}_frame_{name}.jpg")
    subprocess.check_call([
        "ffmpeg", "-v", "error", "-y",
        "-ss", f"{ts:.3f}", "-i", VIDEO,
        "-frames:v", "1", "-q:v", "2", fp,
    ])
    frame_paths.append({"name": name, "t": round(ts, 3), "path": fp})

metrics = {
    "tag": TAG,
    "videoPath": VIDEO,
    "durationSeconds": round(float(probe["format"]["duration"]), 3),
    "sizeBytes": int(probe["format"]["size"]),
    "integratedLUFS": lufs,
    "loudnessRangeLU": lra,
    "truePeakDBFS": true_peak,
    "freezeCount": len(freeze_events),
    "totalFreezeSeconds": total_freeze,
    "freezeEvents": freeze_events,
    "contactSheets": [
        os.path.join(OUT_DIR, f"{TAG}_contact_sheet_1.jpg"),
        os.path.join(OUT_DIR, f"{TAG}_contact_sheet_2.jpg"),
    ],
    "keyFrames": frame_paths,
}
metrics_path = os.path.join(OUT_DIR, f"{TAG}_metrics.json")
with open(metrics_path, "w", encoding="utf-8") as f:
    json.dump(metrics, f, ensure_ascii=False, indent=2)

print(json.dumps({
    "durationSeconds": metrics["durationSeconds"],
    "sizeMB": round(metrics["sizeBytes"] / 1048576, 2),
    "integratedLUFS": lufs,
    "loudnessRangeLU": lra,
    "truePeakDBFS": true_peak,
    "freezeCount": len(freeze_events),
    "totalFreezeSeconds": total_freeze,
    "freezeEvents": freeze_events,
}, ensure_ascii=False, indent=2))
