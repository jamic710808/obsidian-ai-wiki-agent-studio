#!/usr/bin/env python3
"""增量管線健康判讀（區分"優化空間"與"真故障"）。

編譯式 RAG 自動化管線的核心判讀規則：低 health_score 不一定是損壞，
**只看 embeddings 是否 100% 覆蓋 + 0 stale**——100% 即檢索功能正常，低分多來自
opt-in 未啟用 / schema coverage 不滿 / PGLite 跳過 Supabase 專屬檢查項（都是正常扣分）。
真正要警惕的是 embeddings coverage 跌破閾值（schema drift 信號）。

本腳本解析 `gbrain doctor --json` 的輸出，做確定性斷言，供 cron 巡檢與部署後自測調用。

用法：
    gbrain doctor --json 2>/dev/null > doctor.json
    python3 check_pipeline_health.py doctor.json [--min-coverage 100] [--max-stale 0]
    python3 check_pipeline_health.py --selftest   # 內建紅綠自檢，驗證判讀邏輯還有效

退出碼：0 = 檢索健康（覆蓋率達標且 stale 未超限）；1 = 覆蓋率跌破閾值或輸入不可解析（需介入）。
只用標準庫；對缺字段、非 JSON、空文件都給出可讀結論而非 traceback。
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path

# doctor JSON 裡 embedding 覆蓋率可能出現在不同 schema 版本的這些鍵位下，逐一探測。
_COVERAGE_KEYS = ("embeddings", "embed", "embedding_coverage", "coverage")
_STALE_KEYS = ("stale", "stale_chunks", "chunks_stale")


def _dig(obj, keys):
    """在嵌套 dict 裡按候選鍵找第一個命中的值（淺層廣度優先）。"""
    if not isinstance(obj, dict):
        return None
    for k in keys:
        if k in obj:
            return obj[k]
    for v in obj.values():
        found = _dig(v, keys)
        if found is not None:
            return found
    return None


def _as_percent(value):
    """把覆蓋率字段歸一成 0-100 的百分數。

    支持三種常見形態：0.0-1.0 的比率、0-100 的百分數、{'done':N,'total':M} 計數對。
    無法解析返回 None（交由調用方判為不可校驗）。
    """
    if isinstance(value, (int, float)):
        pct = float(value)
        return pct * 100.0 if pct <= 1.0 else pct
    if isinstance(value, dict):
        done = value.get("done", value.get("embedded", value.get("covered")))
        total = value.get("total", value.get("pages", value.get("chunks")))
        if isinstance(done, (int, float)) and isinstance(total, (int, float)) and total > 0:
            return 100.0 * float(done) / float(total)
    return None


def check_health(path: Path, min_coverage: float, max_stale: int) -> int:
    """判讀一個 doctor.json，返回退出碼（0 健康 / 1 覆蓋率跌破閾值或不可解析），順帶打印結論。"""
    if not path.is_file():
        print(f"❌ 找不到 doctor 輸出文件：{path}")
        return 1
    raw = path.read_text(encoding="utf-8", errors="ignore").strip()
    if not raw:
        print("❌ doctor 輸出為空（確認用了 gbrain doctor --json 且 2>/dev/null 導走 phase 日誌）")
        return 1
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        print(f"❌ doctor 輸出不是純 JSON（stderr 的 phase 日誌會汙染 jq/json 解析）：{e}")
        return 1

    coverage = _as_percent(_dig(data, _COVERAGE_KEYS))
    stale = _dig(data, _STALE_KEYS)
    health = _dig(data, ("health_score", "overall_health", "health"))

    if coverage is None:
        print("❌ 無法從 doctor 輸出定位 embeddings 覆蓋率字段——請核對 gbrain 版本的 --json schema")
        return 1

    print(f"embeddings 覆蓋率：{coverage:.1f}%（閾值 {min_coverage:.0f}%）")
    if isinstance(stale, (int, float)):
        print(f"stale chunk：{int(stale)}（上限 {max_stale}）")
    if health is not None:
        print(f"health_score：{health}（低分不等於損壞——只要覆蓋率達標即檢索正常）")

    ok = coverage + 1e-9 >= min_coverage
    if isinstance(stale, (int, float)) and int(stale) > max_stale:
        ok = False
        print(f"⚠ stale chunk 超限：{int(stale)} > {max_stale}——鏈一次 gbrain embed --stale 補回填")

    if ok:
        print("\n結論：✅ 檢索健康——覆蓋率達標，低 health_score（若有）只是優化空間")
        return 0
    print("\n結論：❌ embeddings 覆蓋率跌破閾值（schema drift 信號）——先跑 gbrain embed --stale 再排查連接器 frontmatter")
    return 1


def selftest() -> int:
    """紅綠自檢：構造必被判故障的紅例與必判健康的綠例，驗證判讀邏輯仍有效。

    紅例 = embeddings 覆蓋率 92% 且有 3 條 stale 的 doctor.json（須 exit≠0）。
    綠例 = embeddings 100% + 0 stale（health_score 故意壓低）的 doctor.json（須 exit=0）。
    """
    ok = True

    with tempfile.TemporaryDirectory() as d:
        red = Path(d) / "doctor.json"
        red.write_text(json.dumps({
            "health_score": 88,
            "embeddings": {"done": 92, "total": 100},
            "stale": 3,
        }), encoding="utf-8")
        print("---- 紅例（覆蓋率 92% + 3 stale）----")
        code = check_health(red, 100.0, 0)
        red_ok = code != 0
        print(f"[selftest] 紅例 exit={code}（期望非 0）→ {'PASS' if red_ok else 'FAIL'}\n")
        ok = ok and red_ok

    with tempfile.TemporaryDirectory() as d:
        green = Path(d) / "doctor.json"
        green.write_text(json.dumps({
            "health_score": 71,
            "embeddings": {"done": 100, "total": 100},
            "stale": 0,
        }), encoding="utf-8")
        print("---- 綠例（覆蓋率 100% + 0 stale，health_score 僅 71）----")
        code = check_health(green, 100.0, 0)
        green_ok = code == 0
        print(f"[selftest] 綠例 exit={code}（期望 0）→ {'PASS' if green_ok else 'FAIL'}\n")
        ok = ok and green_ok

    print("[selftest] 結論：" + ("✅ 紅綠全對，判讀邏輯有效" if ok else "❌ 自檢未通過，判讀邏輯已失效"))
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(description="增量管線健康判讀：只認 embeddings 覆蓋率")
    ap.add_argument("doctor_json", nargs="?", help="gbrain doctor --json 的輸出文件（用 2>/dev/null 保證純 JSON）")
    ap.add_argument("--min-coverage", type=float, default=100.0,
                    help="embeddings 覆蓋率下限百分數（默認 100，檢索正常的核心指標）")
    ap.add_argument("--max-stale", type=int, default=0,
                    help="允許的 stale chunk 上限（默認 0）")
    ap.add_argument("--selftest", action="store_true",
                    help="內建紅綠自檢（紅例必判故障、綠例必判健康），不需要 doctor 文件")
    args = ap.parse_args()

    if args.selftest:
        return selftest()
    if not args.doctor_json:
        print(__doc__)
        return 1
    return check_health(Path(args.doctor_json), args.min_coverage, args.max_stale)


if __name__ == "__main__":
    sys.exit(main())
