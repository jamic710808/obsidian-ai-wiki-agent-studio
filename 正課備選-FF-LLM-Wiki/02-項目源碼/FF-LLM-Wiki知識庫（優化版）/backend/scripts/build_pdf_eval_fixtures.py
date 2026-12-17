"""Create deterministic text/image PDF controls without adding dependencies."""
from __future__ import annotations

import hashlib
import json
import textwrap
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "docs/evaluation/answer-quality/pdf-fixtures"


def pdf_bytes(pages: list[str], image_only: bool = False) -> bytes:
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"", b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    page_refs = []
    for text in pages:
        page_id = len(objects) + 1
        page_refs.append(f"{page_id} 0 R")
        content_id = page_id + 1
        if image_only:
            image_id = page_id + 2
            resources = f"<< /XObject << /Image {image_id} 0 R >> >>"
            content = b"q 300 0 0 400 80 150 cm /Image Do Q"
        else:
            resources = "<< /Font << /F1 3 0 R >> >>"
            lines = textwrap.wrap(text, width=105)
            escaped = [s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)") for s in lines]
            content = ("BT /F1 8 Tf 36 756 Td " + " 0 -11 Td ".join(f"({s}) Tj" for s in escaped) + " ET").encode("ascii")
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources {resources} /Contents {content_id} 0 R >>".encode())
        objects.append(b"<< /Length " + str(len(content)).encode() + b" >>\nstream\n" + content + b"\nendstream")
        if image_only:
            raster = zlib.compress(bytes([100, 120, 150]))
            objects.append(b"<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length " + str(len(raster)).encode() + b" >>\nstream\n" + raster + b"\nendstream")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(page_refs)}] /Count {len(pages)} >>".encode()
    data = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(data))
        data.extend(f"{index} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref = len(data)
    data.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]:
        data.extend(f"{offset:010d} 00000 n \n".encode())
    data.extend(f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return bytes(data)


def main() -> None:
    import sys
    sys.path.insert(0, str(ROOT / "backend"))
    from app.db.models import SourceVersion
    from app.services.compilation import _extract_pdf, _split_evidence
    DEST.mkdir(parents=True, exist_ok=True)
    marker = "TAIL_RETENTION_DAYS_37"
    cases = [
        ("short-text.pdf", ["Orion approved policy: " + marker + ". Documents must be retained for 37 days; approval is mandatory."], False),
        ("hundred-pages-tail.pdf", [f"Section {i:03d}: Documents follow approved records management procedures and require evidence review. " + (marker if i == 100 else "") for i in range(1, 101)], False),
        ("long-paragraph-tail.pdf", ["Record control policy. " + "Documents require approved processing and source evidence. " * 65 + marker], False),
        ("image-only.pdf", [""], True),
    ]
    records = []
    for name, pages, image_only in cases:
        data = pdf_bytes(pages, image_only)
        path = DEST / name
        path.write_bytes(data)
        record = {"file": name, "sha256": hashlib.sha256(data).hexdigest(), "pages": len(pages), "bytes": len(data), "scope": "real PDF extraction and evidence splitting only; not model compilation or answering"}
        try:
            text = _extract_pdf(data)
            version = SourceVersion(source_version_id="PDF-CONTROL", extracted_text=text, original_path=str(path), source_id="PDF-CONTROL")
            evidence = _split_evidence(version, name)
            record.update(extractedChars=len(text), markerInExtractedText=marker in text, markerInEvidence=any(marker in e["quote"] for e in evidence), evidenceFragments=len(evidence), evidenceChars=sum(len(e["quote"]) for e in evidence))
        except ValueError as exc:
            record["rejected"] = str(exc)
        records.append(record)
    (DEST / "checks.json").write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(records, ensure_ascii=False))


if __name__ == "__main__":
    main()
