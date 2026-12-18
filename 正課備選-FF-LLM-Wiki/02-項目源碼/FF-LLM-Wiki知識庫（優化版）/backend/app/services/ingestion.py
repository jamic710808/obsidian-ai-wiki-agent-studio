"""零外部套件依賴之多格式文件解析（DOCX／CSV）與 SSRF 防護網頁擷取模組。"""

from __future__ import annotations

import csv
import io
import ipaddress
import json
import re
import socket
import xml.etree.ElementTree as ET
import zipfile
from datetime import UTC, datetime
from html.parser import HTMLParser
from urllib.parse import urlparse

import httpx

MAX_URL_BYTES = 5 * 1024 * 1024
_W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
_SAFE_NAME_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f]+')
_MULTI_BLANK_RE = re.compile(r"\n{3,}")


def extract_docx(data: bytes) -> str:
    """使用標準庫解析 .docx（WordprocessingML）段落、標題與表格並輸出為 Markdown。"""
    try:
        zf = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile as exc:
        raise ValueError("DOCX 檔案損壞或格式無效") from exc

    with zf:
        if "word/document.xml" not in zf.namelist():
            raise ValueError("DOCX 缺少正文結構（word/document.xml）")
        try:
            root = ET.fromstring(zf.read("word/document.xml"))
        except ET.ParseError as exc:
            raise ValueError("DOCX XML 結構無法解析") from exc

    body = root.find(f"{_W_NS}body")
    if body is None:
        raise ValueError("DOCX 中沒有可提取內容")

    blocks: list[str] = []
    for child in body:
        tag = child.tag
        if tag == f"{_W_NS}p":
            style_el = child.find(f"{_W_NS}pPr/{_W_NS}pStyle")
            style_val = style_el.attrib.get(f"{_W_NS}val", "") if style_el is not None else ""
            texts = [t.text for t in child.iter(f"{_W_NS}t") if t.text]
            line = "".join(texts).strip()
            if not line:
                continue
            heading_match = re.match(r"^(?:Heading|標題|标题)\s*([1-6])$", style_val, re.IGNORECASE)
            if heading_match:
                level = int(heading_match.group(1))
                blocks.append(f"{'#' * level} {line}")
            else:
                blocks.append(line)
        elif tag == f"{_W_NS}tbl":
            rows: list[list[str]] = []
            for tr in child.findall(f"{_W_NS}tr"):
                cells: list[str] = []
                for tc in tr.findall(f"{_W_NS}tc"):
                    cell_text = " ".join(
                        "".join(t.text or "" for t in p.iter(f"{_W_NS}t")).strip()
                        for p in tc.findall(f"{_W_NS}p")
                    ).strip()
                    cells.append(cell_text.replace("|", "｜"))
                if any(cells):
                    rows.append(cells)
            if rows:
                width = max(len(r) for r in rows)
                padded = [r + [""] * (width - len(r)) for r in rows]
                header = "| " + " | ".join(padded[0]) + " |"
                sep = "| " + " | ".join(["---"] * width) + " |"
                body_rows = ["| " + " | ".join(r) + " |" for r in padded[1:]]
                blocks.append("\n".join([header, sep, *body_rows]))

    result = "\n\n".join(blocks).strip()
    if len(result) < 20:
        raise ValueError("DOCX 中沒有足夠的可讀取文字內容")
    return result


def extract_csv(data: bytes, *, filename: str = "table.csv") -> str:
    """解析 UTF-8 CSV 檔案並轉為結構化 Markdown 表格。"""
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError("CSV 檔案必須使用 UTF-8 編碼") from exc

    rows = [row for row in csv.reader(io.StringIO(text)) if any(cell.strip() for cell in row)]
    if len(rows) < 2:
        raise ValueError("CSV 至少須包含標題列與一筆資料列")

    header = [cell.strip().replace("|", "｜") or f"欄位{i + 1}" for i, cell in enumerate(rows[0])]
    width = len(header)
    data_rows = rows[1:]
    max_rows = 400
    truncated = len(data_rows) > max_rows
    selected = data_rows[:max_rows]

    md_lines = [
        f"# 資料表：{filename}",
        "",
        f"共 {len(data_rows)} 筆資料列、{width} 個欄位（欄位：{', '.join(header)}）。",
        "",
        "| " + " | ".join(header) + " |",
        "| " + " | ".join(["---"] * width) + " |",
    ]
    for row in selected:
        normalized = [
            cell.strip().replace("\n", " ").replace("|", "｜") for cell in row[:width]
        ] + [""] * max(0, width - len(row))
        md_lines.append("| " + " | ".join(normalized) + " |")
    if truncated:
        md_lines.extend(["", f"> 註：原表共 {len(data_rows)} 列，已完整收錄前 {max_rows} 列以利知識編譯。"])

    return "\n".join(md_lines).strip()


def _is_forbidden_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_public_url(url: str) -> str:
    """驗證網址為公開 HTTP/HTTPS 目標，阻擋回環與私有內網位址（SSRF 防護）。"""
    cleaned = (url or "").strip()
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("僅支援 http:// 或 https:// 開頭的公開網址")
    hostname = (parsed.hostname or "").strip().lower()
    if not hostname:
        raise ValueError("網址缺少有效的主機名稱")
    if hostname in {"localhost", "localhost.localdomain"} or hostname.endswith(".local"):
        raise ValueError("基於安全防護，禁止擷取本機或內網網址")

    # 若直接輸入 IP，立即檢查
    try:
        ipaddress.ip_address(hostname)
        if _is_forbidden_ip(hostname):
            raise ValueError("基於安全防護，禁止擷取本機或私有內網 IP")
        return cleaned
    except ValueError as exc:
        if "安全防護" in str(exc):
            raise

    try:
        infos = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror as exc:
        raise ValueError(f"無法解析網址主機名稱：{hostname}") from exc

    resolved_ips = {info[4][0] for info in infos if info[4]}
    if not resolved_ips or any(_is_forbidden_ip(ip) for ip in resolved_ips):
        raise ValueError("目標網址解析至本機或私有內網位址，基於安全防護已阻擋")
    return cleaned


class _HtmlToMarkdownParser(HTMLParser):
    """輕量標準庫 HTML 轉 Markdown 解析器，過濾腳本／導覽並保留結構化文字。"""

    _SKIP_TAGS = {"script", "style", "noscript", "svg", "nav", "footer", "aside", "iframe"}
    _HEADING_TAGS = {"h1": "#", "h2": "##", "h3": "###", "h4": "####", "h5": "#####", "h6": "######"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._skip_depth = 0
        self._in_title = False
        self._in_pre = False
        self.title_parts: list[str] = []
        self.chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        del attrs
        t = tag.lower()
        if t in self._SKIP_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth > 0:
            return
        if t == "title":
            self._in_title = True
        elif t in self._HEADING_TAGS:
            self.chunks.append(f"\n\n{self._HEADING_TAGS[t]} ")
        elif t in {"p", "div", "section", "article"}:
            self.chunks.append("\n\n")
        elif t == "br":
            self.chunks.append("\n")
        elif t == "li":
            self.chunks.append("\n- ")
        elif t == "blockquote":
            self.chunks.append("\n\n> ")
        elif t == "pre":
            self._in_pre = True
            self.chunks.append("\n\n```\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self._SKIP_TAGS:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth > 0:
            return
        if t == "title":
            self._in_title = False
        elif t in self._HEADING_TAGS or t in {"p", "blockquote"}:
            self.chunks.append("\n\n")
        elif t == "pre" and self._in_pre:
            self._in_pre = False
            self.chunks.append("\n```\n\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0:
            return
        if self._in_title:
            self.title_parts.append(data)
            return
        if self._in_pre:
            self.chunks.append(data)
        else:
            collapsed = re.sub(r"[ \t\r\n]+", " ", data)
            if collapsed.strip():
                self.chunks.append(collapsed)

    def to_markdown(self) -> tuple[str, str]:
        title = re.sub(r"\s+", " ", "".join(self.title_parts)).strip()
        raw = "".join(self.chunks)
        lines = [line.rstrip() for line in raw.splitlines()]
        cleaned = _MULTI_BLANK_RE.sub("\n\n", "\n".join(lines)).strip()
        return title, cleaned


def html_to_markdown(html_text: str) -> tuple[str, str]:
    parser = _HtmlToMarkdownParser()
    parser.feed(html_text)
    parser.close()
    return parser.to_markdown()


async def fetch_url_as_markdown(
    url: str, *, title_override: str | None = None
) -> tuple[str, str, bytes]:
    """安全擷取公開網頁並轉為含 frontmatter 的 Markdown（回傳 filename, extracted_text, bytes）。"""
    safe_url = validate_public_url(url)
    headers = {
        "User-Agent": "FF-LLM-Wiki-Knowledge/0.2 (+local-first knowledge compiler)",
        "Accept": "text/html,text/markdown,text/plain;q=0.9,*/*;q=0.5",
    }
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=20) as client:
            response = await client.get(safe_url, headers=headers)
            response.raise_for_status()
            # 重新導向後再次檢查最終目標主機，阻擋 Redirect SSRF
            final_url = str(response.url)
            validate_public_url(final_url)
            raw_bytes = response.content
    except ValueError:
        raise
    except httpx.TimeoutException as exc:
        raise ValueError("網頁連線逾時，請確認網址可訪問後重試") from exc
    except httpx.HTTPStatusError as exc:
        raise ValueError(f"目標網頁回傳錯誤狀態碼 HTTP {exc.response.status_code}") from exc
    except httpx.HTTPError as exc:
        raise ValueError(f"無法連線至目標網址：{exc}") from exc

    if len(raw_bytes) > MAX_URL_BYTES:
        raise ValueError("目標網頁內容超過 5 MB 上限")

    content_type = (response.headers.get("content-type") or "").lower()
    text_decoded = response.text
    if "html" in content_type or "<html" in text_decoded[:500].lower():
        parsed_title, body_md = html_to_markdown(text_decoded)
    else:
        parsed_title = ""
        body_md = text_decoded.strip()

    if len(body_md) < 40:
        raise ValueError("目標網頁沒有足夠的可擷取正文（可能是純動態渲染或受存取限制）")

    parsed_url = urlparse(final_url)
    final_title = (
        (title_override or "").strip()
        or parsed_title
        or parsed_url.path.strip("/").split("/")[-1]
        or parsed_url.hostname
        or "網頁擷取資料"
    )[:180]
    safe_stem = _SAFE_NAME_RE.sub("-", final_title).strip(" .-_")[:64] or "web-article"
    filename = f"{safe_stem}.md"
    fetched_at = datetime.now(UTC).isoformat()

    markdown_full = (
        "---\n"
        f"title: {json.dumps(final_title, ensure_ascii=False)}\n"
        f"source_url: {json.dumps(final_url, ensure_ascii=False)}\n"
        f"fetched_at: {json.dumps(fetched_at, ensure_ascii=False)}\n"
        "---\n\n"
        f"# {final_title}\n\n"
        f"> 原文網址：{final_url}\n\n"
        f"{body_md}\n"
    )
    return filename, markdown_full, markdown_full.encode("utf-8")
