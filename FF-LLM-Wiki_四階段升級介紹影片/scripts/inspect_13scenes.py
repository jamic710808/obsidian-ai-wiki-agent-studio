import json
import os
import re
import subprocess

PROJ = r"E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\FF-LLM-Wiki_四階段升級介紹影片"
VIDEO = os.path.join(PROJ, "renders", "FF-LLM-Wiki_完全體13鏡介紹影片_FINAL.mp4")
OUT_DIR = os.path.join(PROJ, "renders", "gauntlet")
os.makedirs(OUT_DIR, exist_ok=True)

with open(os.path.join(PROJ, "assets", "voice", "voice_timing_13scenes.json"), "r", encoding="utf-8") as f:
    timing = json.load(f)

probe = json.loads(
    subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", VIDEO],
        text=True, encoding="utf-8",
    )
)

p_freeze = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-vf", "freezedetect=n=0.002:d=0.4", "-f", "null", "-"],
    capture_output=True, text=True, encoding="utf-8", errors="replace",
)
freeze_events = re.findall(r"freeze_duration:\s*([0-9.]+)", p_freeze.stderr)
total_freeze = round(sum(float(x) for x in freeze_events), 3)

p_ebur = subprocess.run(
    ["ffmpeg", "-v", "info", "-i", VIDEO, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True, text=True, encoding="utf-8", errors="replace",
)
find_last = lambda pat, txt: float(re.findall(pat, txt)[-1]) if re.findall(pat, txt) else None
lufs = find_last(r"I:\s*(-?[0-9.]+)\s*LUFS", p_ebur.stderr)
lra = find_last(r"LRA:\s*(-?[0-9.]+)\s*LU", p_ebur.stderr)
true_peak = find_last(r"Peak:\s*(-?[0-9.]+)\s*dBFS", p_ebur.stderr)

# 接觸表涵蓋尾段（28..64s）＋ S11B 與轉場高解析關鍵幀
font_arg = "fontfile='C\\:/Windows/Fonts/arial.ttf'"
cs_tail = os.path.join(OUT_DIR, "13scenes_contact_sheet_tail.jpg")
subprocess.check_call(
    [
        "ffmpeg", "-v", "error", "-y", "-ss", "28", "-to", "64", "-i", VIDEO,
        "-vf", f"fps=2,scale=320:180,drawtext={font_arg}:text='%{{pts\\:flt}}s':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.65,tile=6x12",
        "-frames:v", "1", "-q:v", "3", cs_tail,
    ]
)

beats = {b["id"]: b for b in timing["beats"]}
frames = [
    ("13s_s11_diff", beats["S11"]["start"] + 1.5),
    ("13s_s11b_dual_models", beats["S11B"]["start"] + 1.8),
    ("13s_s11b_to_s12", beats["S12"]["start"] + 0.12),
    ("13s_s12_cta", beats["S12"]["start"] + 2.0),
]
for name, ts in frames:
    fp = os.path.join(OUT_DIR, f"{name}.jpg")
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{ts:.3f}", "-i", VIDEO, "-frames:v", "1", "-q:v", "2", fp])

print(
    json.dumps(
        {
            "durationSeconds": round(float(probe["format"]["duration"]), 3),
            "sizeMB": round(int(probe["format"]["size"]) / 1048576, 2),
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
