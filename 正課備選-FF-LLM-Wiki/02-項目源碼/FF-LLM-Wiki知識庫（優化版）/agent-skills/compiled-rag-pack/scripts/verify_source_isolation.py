#!/usr/bin/env python3
"""團隊大腦多租戶隔離機械核驗（leak = FAIL）。

隔離取證的核驗規則：某憑證的每一條檢索命中結果，其 source_id 必屬該憑證被授權的
federated_read 集合；任一條越界即判洩漏（FAIL）。這是 SQL 層強制過濾的**結果核驗**——
不靠肉眼"看起來對"，也不依賴大模型自覺過濾。

輸入是一次檢索的結果 JSON（來自 MCP HTTP API，帶 source_id 字段），可以是：
  - 頂層 list：[{"source_id": "...", ...}, ...]
  - 含結果數組的 dict：{"results": [...]} / {"hits": [...]} / {"pages": [...]}

用法：
    python3 verify_source_isolation.py <results.json> --authorized customers,shared \\
        [--source-field source_id]
    python3 verify_source_isolation.py --selftest   # 內建紅綠自檢，驗證核驗邏輯還有效

退出碼：0 = 零洩漏（所有命中都在授權集內）；1 = 檢出越權 source_id 或輸入不可解析。
只用標準庫。授權集為空視為配置錯誤（無授權卻有命中 = 全部洩漏）。
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path

_RESULT_KEYS = ("results", "hits", "pages", "items", "matches", "data")


def _extract_results(data):
    """從多種響應形態裡取出結果數組。返回 list 或 None。"""
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for k in _RESULT_KEYS:
            v = data.get(k)
            if isinstance(v, list):
                return v
    return None


def check_isolation(path: Path, authorized: set, source_field: str) -> int:
    """核驗一次檢索結果的 source_id 是否全在授權集內，返回退出碼（0 零洩漏 / 1 洩漏或不可解析）。"""
    if not authorized:
        print("❌ 授權集為空——無授權卻做檢索，任何命中都算洩漏，請傳 --authorized")
        return 1

    if not path.is_file():
        print(f"❌ 找不到結果文件：{path}")
        return 1
    raw = path.read_text(encoding="utf-8", errors="ignore").strip()
    if not raw:
        print("❌ 結果文件為空（MCP HTTP 若返回 SSE，需先取 'data: ' 偏移後的 JSON 再喂本腳本）")
        return 1
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        print(f"❌ 結果不是純 JSON（MCP HTTP 的 SSE 響應含 'data:' 前綴與控制字符，先剝離）：{e}")
        return 1

    results = _extract_results(data)
    if results is None:
        print(f"❌ 無法從響應定位結果數組（嘗試過鍵：{', '.join(_RESULT_KEYS)}）")
        return 1

    leaks = []
    missing_field = 0
    for i, item in enumerate(results):
        if not isinstance(item, dict) or source_field not in item:
            missing_field += 1
            continue
        sid = item[source_field]
        if sid not in authorized:
            leaks.append((i, sid))

    print(f"授權集 federated_read = {{{', '.join(sorted(authorized))}}}")
    print(f"核驗命中條數：{len(results)}（缺 {source_field} 字段：{missing_field}）")

    if missing_field == len(results) and results:
        print(f"❌ 所有條目都沒有 {source_field} 字段——無法核驗來源，確認 MCP 返回含 source_id")
        return 1

    if leaks:
        print(f"❌ 檢出 {len(leaks)} 條越權命中（leak = FAIL）：")
        for idx, sid in leaks:
            print(f"    第 {idx} 條 source_id={sid} 不在授權集內")
        print("\n結論：❌ 隔離洩漏——檢查該客戶端 --federated-read 與 source 切分，隔離必須在 SQL 層強制")
        return 1

    print("\n結論：✅ 零洩漏——所有命中 source_id 都在該憑證授權集內")
    return 0


def selftest() -> int:
    """紅綠自檢：構造必判洩漏的紅例與必判零洩漏的綠例，驗證核驗邏輯仍有效。

    授權集固定為 {customers, shared}。
    紅例 = 命中裡混入越權 source_id=internal（須 exit≠0）。
    綠例 = 命中全部落在授權集內（須 exit=0）。
    """
    authorized = {"customers", "shared"}
    ok = True

    with tempfile.TemporaryDirectory() as d:
        red = Path(d) / "results.json"
        red.write_text(json.dumps({"results": [
            {"source_id": "customers", "text": "訂單概況"},
            {"source_id": "internal", "text": "內部薪資表"},  # 越權，紅線
            {"source_id": "shared", "text": "公司政策"},
        ]}), encoding="utf-8")
        print("---- 紅例（命中混入越權 source_id=internal）----")
        code = check_isolation(red, authorized, "source_id")
        red_ok = code != 0
        print(f"[selftest] 紅例 exit={code}（期望非 0）→ {'PASS' if red_ok else 'FAIL'}\n")
        ok = ok and red_ok

    with tempfile.TemporaryDirectory() as d:
        green = Path(d) / "results.json"
        green.write_text(json.dumps({"results": [
            {"source_id": "customers", "text": "訂單概況"},
            {"source_id": "shared", "text": "公司政策"},
        ]}), encoding="utf-8")
        print("---- 綠例（命中全部在授權集內）----")
        code = check_isolation(green, authorized, "source_id")
        green_ok = code == 0
        print(f"[selftest] 綠例 exit={code}（期望 0）→ {'PASS' if green_ok else 'FAIL'}\n")
        ok = ok and green_ok

    print("[selftest] 結論：" + ("✅ 紅綠全對，核驗邏輯有效" if ok else "❌ 自檢未通過，核驗邏輯已失效"))
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(description="多租戶隔離核驗：命中 source_id 必屬授權集，越界即 FAIL")
    ap.add_argument("results_json", nargs="?", help="一次檢索的結果 JSON（MCP HTTP API 輸出，含 source_id）")
    ap.add_argument("--authorized",
                    help="該憑證 federated_read 授權的 source，逗號分隔，如 customers,shared")
    ap.add_argument("--source-field", default="source_id",
                    help="結果條目裡表示來源的字段名（默認 source_id）")
    ap.add_argument("--selftest", action="store_true",
                    help="內建紅綠自檢（紅例必判洩漏、綠例必判零洩漏），不需要結果文件")
    args = ap.parse_args()

    if args.selftest:
        return selftest()
    if not args.results_json:
        print("❌ 需要結果文件路徑，或用 --selftest 跑內建自檢")
        return 1
    if args.authorized is None:
        print("❌ 缺 --authorized（該憑證 federated_read 授權的 source，逗號分隔）")
        return 1
    authorized = {s.strip() for s in args.authorized.split(",") if s.strip()}
    return check_isolation(Path(args.results_json), authorized, args.source_field)


if __name__ == "__main__":
    sys.exit(main())
