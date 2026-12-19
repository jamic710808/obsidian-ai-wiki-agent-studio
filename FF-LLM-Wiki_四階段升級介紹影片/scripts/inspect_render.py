import json
import os
import re
import subprocess
import sys

PROJ = r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_四階段升級介紹影片"
TAG = sys.argv[1] if len(sys.argv) > 1 else "v1"
VIDEO = os.path.join(PROJ, "renders", f"FF-LLM-Wiki_四階段升級介紹影片_{TAG}.mp4")
OUT_DIR = os.path.join(PROJ, "renders", "gauntlet")
os.makedirs(OUT_DIR, exist_ok=True)

with open(os.path.join(PROJ, "assets", "voice", "voice_timing.json"), "r", encoding="utf-8") as f:
    timing = json.load(f)

probe_out = subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", VIDEO],
    text=True,
    encoding="utf-8",
)
probe = json.loads(probe_out)

# freezedetect (n=0.002, d=0.4s)
p_freeze = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-vf", "freezedetect=n=0.002:d=0.4", "-f", "null", "-"],
    capture_output=True,
    text=True,
    encoding="utf-8",
    errors="replace",
)
freeze_events = []
cur_start = None
for line in p_freeze.stderr.splitlines():
    m1 = re.search(r"freeze_start:\s*([0-9.]+)", line)
    m2 = re.search(r"freeze_end:\s*([0-9.]+).*freeze_duration:\s*([0-9.]+)", line)
    if m1:
        cur_start = float(m1.group(1))
    if m2:
        freeze_events.append(
            {
                "start": cur_start if cur_start is not None else round(float(m2.group(1)) - float(m2.group(2)), 3),
                "end": float(m2.group(1)),
                "duration": float(m2.group(2)),
            }
        )
        cur_start = None
total_freeze = round(sum(e["duration"] for e in freeze_events), 3)

# ebur128 loudness
p_ebur = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True,
    text=True,
    encoding="utf-8",
    errors="replace",
)


def find_last(pat, txt):
    ms = re.findall(pat, txt)
    return float(ms[-1]) if ms else None


lufs = find_last(r"I:\s*(-?[0-9.]+)\s*LUFS", p_ebur.stderr)
lra = find_last(r"LRA:\s*(-?[0-9.]+)\s*LU", p_ebur.stderr)
true_peak = find_last(r"Peak:\s*(-?[0-9.]+)\s*dBFS", p_ebur.stderr)

# Contact sheets (every 0.5s, 6x10 = 60 frames each -> covers up to 60s)
font_arg = "fontfile='C\\:/Windows/Fonts/arial.ttf'"
for idx, (ss, to) in enumerate([(0, 28), (28, 58)], start=1):
    cs_path = os.path.join(OUT_DIR, f"{TAG}_contact_sheet_{idx}.jpg")
    vf = (
        f"fps=2,scale=320:180,"
        f"drawtext={font_arg}:text='%{{pts\\:flt}}s':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.65,"
        f"tile=6x10"
    )
    subprocess.check_call(
        [
            "ffmpeg", "-v", "error", "-y",
            "-ss", str(ss), "-to", str(to),
            "-i", VIDEO,
            "-vf", vf,
            "-frames:v", "1", "-q:v", "3",
            cs_path,
        ]
    )

# Key high-res frames (all 12 scenes + 2 transitions)
beats = {b["id"]: b for b in timing["beats"]}
key_frames = [
    ("01_s01_hero", 0.6),
    ("02_s02_workspaces", beats["S02"]["start"] + 1.5),
    ("03_s03_url_ingest", beats["S03"]["start"] + 1.5),
    ("04_s04_review", beats["S04"]["start"] + 1.5),
    ("05_s05_mianstack", beats["S05"]["start"] + 1.5),
    ("06_s06_distill", beats["S06"]["start"] + 1.5),
    ("07_s07_graph_multihop", beats["S07"]["start"] + 1.6),
    ("08_s08_mcp", beats["S08"]["start"] + 1.5),
    ("09_s09_obsidian", beats["S09"]["start"] + 1.5),
    ("10_s10_lint", beats["S10"]["start"] + 1.5),
    ("11_s11_snapshot_diff", beats["S11"]["start"] + 1.5),
    ("12_s12_cta", beats["S12"]["start"] + 1.8),
]
frame_paths = []
for name, ts in key_frames:
    fp = os.path.join(OUT_DIR, f"{TAG}_frame_{name}.jpg")
    subprocess.check_call(
        [
            "ffmpeg", "-v", "error", "-y",
            "-ss", f"{ts:.3f}", "-i", VIDEO,
            "-frames:v", "1", "-q:v", "2", fp,
        ]
    )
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
with open(os.path.join(OUT_DIR, f"{TAG}_metrics.json"), "w", encoding="utf-8") as f:
    json.dump(metrics, f, ensure_ascii=False, indent=2)

print(
    json.dumps(
        {
            "durationSeconds": metrics["durationSeconds"],
            "sizeMB": round(metrics["sizeBytes"] / 1048576, 2),
            "integratedLUFS": lufs,
            "loudnessRangeLU": lra,
            "truePeakDBFS": true_peak,
            "freezeCount": len(freeze_events),
            "totalFreezeSeconds": total_freeze,
        },
        ensure_ascii=False,
        indent=2,
    )
)
