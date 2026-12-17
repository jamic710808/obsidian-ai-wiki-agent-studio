#!/usr/bin/env python3
"""編譯式 RAG 源不可變自檢（完成後必過）。

對一個 wiki 項目目錄做三項確定性校驗：
  1) 源層不可變：源目錄相對某個 git 基線零改動（編譯/查詢絕不改源）。
  2) 源層零新增：源目錄內無未跟蹤的新文件——git diff 對未跟蹤文件是盲的，
     編譯產物（含實體存根頁）誤落源層時只有這條能抓到（紅線"一件不增"）。
  3) wikilink 前綴齊全：語料裡的 [[...]] 全部帶目錄前綴，無裸 slug（裸 slug 會靜默少邊）。

用法：
    python3 verify_source_immutability.py <project-dir> [--source-dir raw] \
        [--corpus-dir .] [--baseline HEAD]
    python3 verify_source_immutability.py --selftest   # 內建紅綠自檢（臨時 git 倉庫夾具）

退出碼：0 = 全過（允許前綴 warning）；1 = 源被改動或目錄非法（硬失敗）。
不假設已安裝額外依賴，只用標準庫 + 本機 git。
"""
import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

# wikilink 語法：[[目錄/slug]]。帶 '/' 視為帶目錄前綴；裸 slug（無 '/'）在 db 抽邊模式建 0 邊。
WIKILINK_RE = re.compile(r"\[\[([^\]]+)\]\]")


def git_diff_source(project: Path, source_dir: str, baseline: str) -> tuple[str, str]:
    """對比源層與基線。

    返回 (status, detail)：
      status="clean" 零改動 / status="dirty" 有 diff / status="error" git 環境或基線不可用。
    調用方據此區分"源被改動"（dirty，紅線破壞）與"無法校驗"（error，環境問題）。
    """
    try:
        proc = subprocess.run(
            ["git", "diff", "--stat", baseline, "--", source_dir],
            cwd=str(project), capture_output=True, text=True,
        )
    except FileNotFoundError:
        return "error", "未找到 git（本校驗依賴本機 git 對比源層基線）"
    if proc.returncode != 0:
        return "error", (proc.stderr.strip() or f"git diff 失敗（基線 {baseline} 是否存在？該目錄是否已 git init 並提交基線？）")
    diff = proc.stdout.strip()
    return ("clean" if diff == "" else "dirty"), diff


def git_untracked_source(project: Path, source_dir: str) -> tuple[str, str]:
    """列出源層內未跟蹤的新文件（git diff 看不見它們）。

    返回 (status, detail)：status="clean" 零新增 / "dirty" 有新增 / "error" git 不可用。
    """
    try:
        proc = subprocess.run(
            ["git", "ls-files", "--others", "--exclude-standard", "--", source_dir],
            cwd=str(project), capture_output=True, text=True,
        )
    except FileNotFoundError:
        return "error", "未找到 git"
    if proc.returncode != 0:
        return "error", proc.stderr.strip() or "git ls-files 失敗"
    files = [f for f in proc.stdout.strip().splitlines() if not Path(f).name.startswith("._")]
    return ("clean" if not files else "dirty"), "\n".join(files)


def scan_bare_wikilinks(corpus: Path) -> list[tuple[Path, str]]:
    """掃描語料內所有 .md，收集無目錄前綴的裸 wikilink。"""
    bare: list[tuple[Path, str]] = []
    for md in sorted(corpus.rglob("*.md")):
        if md.name.startswith("._"):
            continue
        for target in WIKILINK_RE.findall(md.read_text(encoding="utf-8", errors="ignore")):
            slug = target.split("|", 1)[0].strip()  # 去掉可選的 [[slug|顯示名]] 別名
            if "/" not in slug:
                bare.append((md, slug))
    return bare


def verify_immutability(project: Path, source_dir: str, corpus_dir: str, baseline: str) -> int:
    """對一個 wiki 項目跑三項校驗，返回退出碼（0 全過 / 1 硬失敗），順帶打印結論。"""
    if not project.is_dir():
        print(f"❌ 項目目錄不存在：{project}")
        return 1

    source_path = project / source_dir
    hard_fail = False

    # 校驗一：源不可變
    if not source_path.is_dir():
        print(f"⚠ 源層目錄不存在，跳過不可變校驗：{source_dir}/（用 --source-dir 指定）")
    else:
        status, detail = git_diff_source(project, source_dir, baseline)
        if status == "clean":
            print(f"✓ 源不可變：{source_dir}/ 相對基線 {baseline} 零改動")
        elif status == "dirty":
            hard_fail = True
            print(f"❌ 源被改動：{source_dir}/ 相對基線 {baseline} 存在 diff——編譯/查詢不得改源，請回滾")
            print("  ---- git diff --stat ----")
            for line in detail.splitlines():
                print("  " + line)
        else:  # error：環境/基線不可用，無法校驗，按硬失敗攔截但不誤判為"源被改動"
            hard_fail = True
            print(f"❌ 無法校驗源不可變：{detail}")

        # 校驗二：源層零新增（git diff 抓不到未跟蹤文件，必須單獨查）
        u_status, u_detail = git_untracked_source(project, source_dir)
        if u_status == "clean":
            print(f"✓ 源層零新增：{source_dir}/ 無未跟蹤新文件")
        elif u_status == "dirty":
            hard_fail = True
            print(f"❌ 源層被塞入新文件（紅線'一件不增'）——編譯產物只許落 wiki/，請移走或刪除：")
            for line in u_detail.splitlines():
                print("    " + line)
        else:
            hard_fail = True
            print(f"❌ 無法校驗源層新增：{u_detail}")

    # 校驗三：wikilink 前綴
    corpus = (project / corpus_dir).resolve()
    bare = scan_bare_wikilinks(corpus) if corpus.is_dir() else []
    if bare:
        print(f"⚠ 發現 {len(bare)} 處裸 wikilink（無目錄前綴，db 抽邊模式會靜默少邊）：")
        for md, slug in bare:
            print(f"    {md.relative_to(project)}: [[{slug}]] → 應寫成 [[<目錄>/{slug}]]")
    else:
        print("✓ wikilink 前綴：未發現裸 slug，抽邊不會靜默少邊")

    if hard_fail:
        print("\n結論：❌ 源不可變紅線被破壞，先修復再交付")
        return 1
    print("\n結論：✅ 源不可變自檢通過" + ("（存在前綴 warning，建議補全）" if bare else ""))
    return 0


def _git(repo: Path, *args) -> subprocess.CompletedProcess:
    """在夾具倉庫裡跑 git，注入獨立身份，避免依賴機器全局 git 配置。"""
    return subprocess.run(
        ["git", "-c", "user.email=selftest@local", "-c", "user.name=selftest", *args],
        cwd=str(repo), capture_output=True, text=True,
    )


def selftest() -> int:
    """紅綠自檢：用臨時 git 倉庫夾具，驗證源不可變判定仍有效。

    夾具 = git init 後提交 raw/doc.md（源層基線）+ wiki/index.md（帶前綴 wikilink）。
    綠例 = 提交後原樣校驗，源層零改動零新增（須 exit=0）。
    紅例 = 之後改寫 raw/doc.md 內容，源相對基線出現 diff（須 exit≠0）。
    """
    if subprocess.run(["git", "--version"], capture_output=True).returncode != 0:
        print("[selftest] ❌ 本機無 git，無法跑源不可變自檢")
        return 1

    ok = True
    with tempfile.TemporaryDirectory() as d:
        repo = Path(d)
        (repo / "raw").mkdir()
        (repo / "wiki").mkdir()
        (repo / "raw" / "doc.md").write_text("原始資料，源層不可變。\n", encoding="utf-8")
        (repo / "wiki" / "index.md").write_text("編譯頁，見 [[wiki/doc]]。\n", encoding="utf-8")
        _git(repo, "init", "-q")
        _git(repo, "add", "-A")
        _git(repo, "commit", "-q", "-m", "baseline")

        print("---- 綠例（源層相對基線零改動零新增）----")
        code = verify_immutability(repo, "raw", ".", "HEAD")
        green_ok = code == 0
        print(f"[selftest] 綠例 exit={code}（期望 0）→ {'PASS' if green_ok else 'FAIL'}\n")
        ok = ok and green_ok

        # 破壞源層：改寫已提交的源文件，製造 diff
        (repo / "raw" / "doc.md").write_text("原始資料被編譯流程篡改了。\n", encoding="utf-8")
        print("---- 紅例（源文件 raw/doc.md 被改寫）----")
        code = verify_immutability(repo, "raw", ".", "HEAD")
        red_ok = code != 0
        print(f"[selftest] 紅例 exit={code}（期望非 0）→ {'PASS' if red_ok else 'FAIL'}\n")
        ok = ok and red_ok

    print("[selftest] 結論：" + ("✅ 紅綠全對，判定邏輯有效" if ok else "❌ 自檢未通過，判定邏輯已失效"))
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(description="編譯式 RAG 源不可變 + wikilink 前綴自檢")
    ap.add_argument("project", nargs="?", help="wiki 項目目錄（含源層與語料）")
    ap.add_argument("--source-dir", default="raw", help="源層子目錄（默認 raw），相對 project")
    ap.add_argument("--corpus-dir", default=".", help="掃描 wikilink 的語料子目錄（默認整個項目）")
    ap.add_argument("--baseline", default="HEAD", help="源不可變對比的 git 基線（默認 HEAD）")
    ap.add_argument("--selftest", action="store_true",
                    help="內建紅綠自檢（臨時 git 倉庫夾具，綠例零改動、紅例改源），不需要項目目錄")
    args = ap.parse_args()

    if args.selftest:
        return selftest()
    if not args.project:
        print(__doc__)
        return 1
    return verify_immutability(Path(args.project).resolve(), args.source_dir, args.corpus_dir, args.baseline)


if __name__ == "__main__":
    sys.exit(main())
