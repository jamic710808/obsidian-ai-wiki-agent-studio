"""標準 MCP（Model Context Protocol）JSON-RPC 2.0 唯讀查詢分發器。"""

from __future__ import annotations

import json
import sys
from typing import Any
from urllib.parse import urlparse

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR
from app.db.models import KnowledgeItem, Relation
from app.services import knowledge, workspaces
from app.services.domains import get_domain_by_id

MCP_SERVER_NAME = "ff-llm-wiki"
MCP_SERVER_VERSION = "0.2.0"
DEFAULT_PROTOCOL_VERSION = "2025-03-26"
SUPPORTED_PROTOCOL_VERSIONS = {"2025-03-26", "2024-11-05"}

MCP_TOOLS: list[dict[str, Any]] = [
    {
        "name": "list_workspaces",
        "description": "列出本機 FF - LLM Wiki知識庫中所有獨立工作區、領域模板與知識／原件統計。",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "additionalProperties": False,
        },
    },
    {
        "name": "search_knowledge",
        "description": "在指定（或目前啟用）工作區執行 SQLite FTS5 全文檢索，回傳最相關的已確認知識摘要與識別碼。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "檢索關鍵詞或自然語言查詢。"},
                "projectId": {
                    "type": "string",
                    "description": "選填，指定工作區 projectId；省略時使用目前啟用工作區。",
                },
                "domain": {"type": "string", "description": "選填，依領域代碼篩選結果。"},
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 20,
                    "default": 8,
                    "description": "最多回傳筆數（預設 8，上限 20）。",
                },
                "graphExpand": {
                    "type": "boolean",
                    "default": True,
                    "description": "是否啟用 1～2 跳知識圖譜橋接擴展檢索（預設 true）。",
                },
            },
            "required": ["query"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_knowledge",
        "description": "依 knowledgeId 讀取完整知識頁 Markdown 正文、來源依據清單與一跳關聯知識。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "knowledgeId": {"type": "string", "description": "知識節點唯一識別碼。"},
                "projectId": {
                    "type": "string",
                    "description": "選填，指定工作區 projectId；省略時使用目前啟用工作區。",
                },
            },
            "required": ["knowledgeId"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_evidence",
        "description": "依 evidenceId 取得可字元級回溯的原文證據片段與前後文（含 charStart / charEnd 與原件標題）。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "evidenceId": {"type": "string", "description": "證據片段識別碼（例如 E-...）。"},
            },
            "required": ["evidenceId"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_graph_neighbors",
        "description": "沿知識圖譜關聯邊查詢指定知識節點的 1～2 跳鄰居節點與關係語意。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "knowledgeId": {"type": "string", "description": "中心知識節點識別碼。"},
                "projectId": {
                    "type": "string",
                    "description": "選填，指定工作區 projectId；省略時使用目前啟用工作區。",
                },
                "depth": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 2,
                    "default": 1,
                    "description": "圖譜展開深度（1 或 2 跳，預設 1）。",
                },
            },
            "required": ["knowledgeId"],
            "additionalProperties": False,
        },
    },
    {
        "name": "list_sources",
        "description": "列出指定（或目前啟用）工作區內的不可變原始資料檔案與版本統計。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "projectId": {
                    "type": "string",
                    "description": "選填，指定工作區 projectId；省略時使用目前啟用工作區。",
                },
                "query": {"type": "string", "description": "選填，依標題或檔名篩選。"},
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 100,
                    "default": 30,
                    "description": "最多回傳筆數（預設 30，上限 100）。",
                },
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "read_source",
        "description": "唯讀分段讀取指定原件版本的原始文字內容，避免超長檔案一次撐爆上下文。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "sourceVersionId": {"type": "string", "description": "原件版本識別碼（SV-...）。"},
                "offset": {
                    "type": "integer",
                    "minimum": 0,
                    "default": 0,
                    "description": "起始字元偏移量（預設 0）。",
                },
                "limit": {
                    "type": "integer",
                    "minimum": 200,
                    "maximum": 32000,
                    "default": 8000,
                    "description": "單次最多讀取字元數（預設 8000，上限 32000）。",
                },
            },
            "required": ["sourceVersionId"],
            "additionalProperties": False,
        },
    },
]


def _jsonrpc_ok(req_id: Any, result: dict[str, Any]) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": req_id, "result": result}


def _jsonrpc_error(req_id: Any, code: int, message: str) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": message}}


def _tool_result(data: Any, *, is_error: bool = False) -> dict[str, Any]:
    text = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False, indent=2)
    return {
        "content": [{"type": "text", "text": text}],
        "isError": is_error,
    }


def _run_search_knowledge(session: Session, args: dict[str, Any]) -> dict[str, Any]:
    query = str(args.get("query") or "").strip()
    if not query:
        raise ValueError("query 不能為空")
    project_id = args.get("projectId") or None
    domain = args.get("domain") or None
    limit = max(1, min(20, int(args.get("limit") or 8)))
    graph_expand = True if args.get("graphExpand") is None else bool(args.get("graphExpand"))

    project = knowledge.current_project(session, project_id=project_id)
    snapshot = knowledge.current_snapshot_optional(session, project_id=project.project_id)
    if not snapshot:
        return {
            "projectId": project.project_id,
            "workspaceName": project.name,
            "snapshotId": None,
            "graphExpandedCount": 0,
            "items": [],
            "message": "此工作區尚未發佈知識版本。",
        }

    matched, graph_meta = knowledge.search_knowledge_with_graph(
        session,
        snapshot.snapshot_id,
        query,
        limit=limit * 2 if domain else limit,
        max_hops=2 if graph_expand else 0,
        expand_slots=2 if graph_expand else 0,
    )
    if domain:
        matched = [item for item in matched if item.domain == domain]
    matched = matched[:limit]
    hop_map: dict[str, int] = graph_meta.get("hopByKnowledgeId", {})
    domain_map = get_domain_by_id(project.domain_template)

    def _matched_by(kid: str) -> str:
        hop = hop_map.get(kid, 0)
        return "fts" if hop == 0 else f"graph_{hop}hop"

    return {
        "projectId": project.project_id,
        "workspaceName": project.name,
        "snapshotId": snapshot.snapshot_id,
        "query": query,
        "graphExpandedCount": sum(1 for item in matched if hop_map.get(item.knowledge_id, 0) > 0),
        "items": [
            {
                **knowledge.knowledge_summary(item),
                "domainName": domain_map.get(item.domain, {}).get("name", item.domain),
                "evidenceCount": len(item.evidence_ids or []),
                "matchedBy": _matched_by(item.knowledge_id),
            }
            for item in matched
        ],
    }


def _run_get_graph_neighbors(session: Session, args: dict[str, Any]) -> dict[str, Any]:
    knowledge_id = str(args.get("knowledgeId") or "").strip()
    if not knowledge_id:
        raise ValueError("knowledgeId 不能為空")
    project_id = args.get("projectId") or None
    depth = max(1, min(2, int(args.get("depth") or 1)))

    project = knowledge.current_project(session, project_id=project_id)
    snapshot = knowledge.current_snapshot(session, project_id=project.project_id)
    center = session.scalar(
        select(KnowledgeItem).where(
            KnowledgeItem.snapshot_id == snapshot.snapshot_id,
            KnowledgeItem.knowledge_id == knowledge_id,
        )
    )
    if not center:
        raise LookupError("知識內容不存在")

    visited_hops: dict[str, int] = {knowledge_id: 0}
    frontier: set[str] = {knowledge_id}
    collected_edges: dict[str, Relation] = {}

    for hop in range(1, depth + 1):
        if not frontier:
            break
        edges = session.scalars(
            select(Relation).where(
                Relation.snapshot_id == snapshot.snapshot_id,
                or_(
                    Relation.source_knowledge_id.in_(frontier),
                    Relation.target_knowledge_id.in_(frontier),
                ),
            )
        ).all()
        next_frontier: set[str] = set()
        for edge in edges:
            collected_edges[edge.relation_id] = edge
            for endpoint in (edge.source_knowledge_id, edge.target_knowledge_id):
                if endpoint not in visited_hops:
                    visited_hops[endpoint] = hop
                    next_frontier.add(endpoint)
        frontier = next_frontier

    neighbor_ids = [kid for kid in visited_hops if kid != knowledge_id]
    neighbors = (
        session.scalars(
            select(KnowledgeItem).where(
                KnowledgeItem.snapshot_id == snapshot.snapshot_id,
                KnowledgeItem.knowledge_id.in_(neighbor_ids),
            )
        ).all()
        if neighbor_ids
        else []
    )
    return {
        "projectId": project.project_id,
        "snapshotId": snapshot.snapshot_id,
        "depth": depth,
        "center": knowledge.knowledge_summary(center),
        "neighbors": [
            {**knowledge.knowledge_summary(item), "hop": visited_hops[item.knowledge_id]}
            for item in neighbors
        ],
        "edges": [
            {
                "relationId": rel.relation_id,
                "sourceKnowledgeId": rel.source_knowledge_id,
                "targetKnowledgeId": rel.target_knowledge_id,
                "type": rel.type,
                "directed": rel.directed,
                "weight": rel.weight,
                "evidenceIds": rel.evidence_ids,
            }
            for rel in collected_edges.values()
        ],
    }


def _run_read_source(session: Session, args: dict[str, Any]) -> dict[str, Any]:
    version_id = str(args.get("sourceVersionId") or "").strip()
    if not version_id:
        raise ValueError("sourceVersionId 不能為空")
    offset = max(0, int(args.get("offset") or 0))
    limit = max(200, min(32000, int(args.get("limit") or 8000)))
    detail = knowledge.source_version_content(session, version_id)
    full_content = str(detail.get("content") or "")
    sliced = full_content[offset : offset + limit]
    return {
        "sourceVersionId": detail["sourceVersionId"],
        "sourceId": detail["sourceId"],
        "title": detail.get("title"),
        "filename": detail["filename"],
        "version": detail["version"],
        "readOnly": True,
        "offset": offset,
        "returnedChars": len(sliced),
        "totalChars": len(full_content),
        "hasMore": offset + len(sliced) < len(full_content),
        "content": sliced,
    }


def _dispatch_tool(session: Session, name: str, args: dict[str, Any]) -> dict[str, Any]:
    if name == "list_workspaces":
        return workspaces.list_workspaces_payload(session)
    if name == "search_knowledge":
        return _run_search_knowledge(session, args)
    if name == "get_knowledge":
        kid = str(args.get("knowledgeId") or "").strip()
        if not kid:
            raise ValueError("knowledgeId 不能為空")
        return knowledge.knowledge_detail(session, kid, project_id=args.get("projectId") or None)
    if name == "get_evidence":
        eid = str(args.get("evidenceId") or "").strip()
        if not eid:
            raise ValueError("evidenceId 不能為空")
        return knowledge.evidence_detail(session, eid)
    if name == "get_graph_neighbors":
        return _run_get_graph_neighbors(session, args)
    if name == "list_sources":
        limit = max(1, min(100, int(args.get("limit") or 30)))
        return knowledge.list_sources(
            session,
            query=args.get("query") or None,
            page=1,
            page_size=limit,
            project_id=args.get("projectId") or None,
        )
    if name == "read_source":
        return _run_read_source(session, args)
    raise LookupError(f"未知的 MCP 工具：{name}")


def _list_resources(session: Session) -> list[dict[str, Any]]:
    ws_list = workspaces.list_workspaces(session)
    return [
        {
            "uri": f"wiki://{ws['projectId']}/index",
            "name": f"{ws['name']}｜知識目錄索引",
            "description": (
                f"{ws['knowledgeCount']} 條知識 · {ws['relationCount']} 條關係 · "
                f"{ws['sourceCount']} 份不可變原件"
            ),
            "mimeType": "text/markdown",
        }
        for ws in ws_list
    ]


def _read_resource(session: Session, uri: str) -> dict[str, Any]:
    parsed = urlparse(uri)
    if parsed.scheme != "wiki" or not parsed.netloc:
        raise ValueError("不支援的資源 URI，格式應為 wiki://<projectId>/index 或 wiki://<projectId>/knowledge/<id>")
    project_id = parsed.netloc
    path_parts = [part for part in parsed.path.split("/") if part]

    if path_parts == ["index"]:
        project = knowledge.current_project(session, project_id=project_id)
        listing = knowledge.list_knowledge(session, page=1, page_size=200, project_id=project_id)
        domain_map = get_domain_by_id(project.domain_template)
        lines = [
            f"# {project.name}｜知識目錄索引",
            "",
            f"- 工作區識別碼：`{project.project_id}`",
            f"- 現行快照：`{listing['snapshotId'] or '尚未發佈'}`",
            f"- 知識總數：{listing['total']}",
            "",
        ]
        for item in listing["items"]:
            dname = domain_map.get(item["domain"], {}).get("name", item["domain"])
            lines.append(f"- `{item['knowledgeId']}` **[{dname}] {item['title']}**：{item['summary']}")
        return {
            "contents": [
                {"uri": uri, "mimeType": "text/markdown", "text": "\n".join(lines).strip() + "\n"}
            ]
        }

    if len(path_parts) == 2 and path_parts[0] == "knowledge":
        detail = knowledge.knowledge_detail(session, path_parts[1], project_id=project_id)
        return {
            "contents": [
                {"uri": uri, "mimeType": "text/markdown", "text": detail["markdown"]}
            ]
        }

    raise LookupError(f"找不到指定知識資源：{uri}")


def handle_jsonrpc(session: Session, message: dict[str, Any]) -> dict[str, Any] | None:
    """處理單筆標準 MCP JSON-RPC 2.0 訊息；Notification 類型回傳 None。"""
    if not isinstance(message, dict) or message.get("jsonrpc") != "2.0":
        return _jsonrpc_error(None, -32600, "無效的 JSON-RPC 2.0 請求格式")

    method = message.get("method")
    req_id = message.get("id")
    is_notification = "id" not in message

    if not isinstance(method, str):
        return None if is_notification else _jsonrpc_error(req_id, -32600, "缺少 method 欄位")

    if method in {"notifications/initialized", "notifications/cancelled"} or is_notification:
        return None

    params = message.get("params") or {}
    if not isinstance(params, dict):
        return _jsonrpc_error(req_id, -32602, "params 必須為物件")

    if method == "initialize":
        requested_ver = str(params.get("protocolVersion") or DEFAULT_PROTOCOL_VERSION)
        negotiated = (
            requested_ver if requested_ver in SUPPORTED_PROTOCOL_VERSIONS else DEFAULT_PROTOCOL_VERSION
        )
        return _jsonrpc_ok(
            req_id,
            {
                "protocolVersion": negotiated,
                "capabilities": {
                    "tools": {"listChanged": False},
                    "resources": {"subscribe": False, "listChanged": False},
                },
                "serverInfo": {
                    "name": MCP_SERVER_NAME,
                    "version": MCP_SERVER_VERSION,
                },
                "instructions": (
                    "這是本機 FF - LLM Wiki知識庫唯讀 MCP 服務。"
                    "請優先使用 list_workspaces 確認目標工作區，再以 search_knowledge 檢索知識、"
                    "get_knowledge 閱讀正文、get_evidence 核對字元級原文依據。"
                ),
            },
        )

    if method == "ping":
        return _jsonrpc_ok(req_id, {})

    if method == "tools/list":
        return _jsonrpc_ok(req_id, {"tools": MCP_TOOLS})

    if method == "tools/call":
        tool_name = str(params.get("name") or "")
        tool_args = params.get("arguments") or {}
        if not isinstance(tool_args, dict):
            return _jsonrpc_error(req_id, -32602, "arguments 必須為物件")
        try:
            data = _dispatch_tool(session, tool_name, tool_args)
            return _jsonrpc_ok(req_id, _tool_result(data, is_error=False))
        except (LookupError, ValueError) as exc:
            return _jsonrpc_ok(req_id, _tool_result({"error": str(exc)}, is_error=True))
        except Exception as exc:
            return _jsonrpc_ok(
                req_id,
                _tool_result({"error": f"工具執行失敗：{exc}"}, is_error=True),
            )

    if method == "resources/list":
        return _jsonrpc_ok(req_id, {"resources": _list_resources(session)})

    if method == "resources/read":
        uri = str(params.get("uri") or "")
        try:
            return _jsonrpc_ok(req_id, _read_resource(session, uri))
        except (LookupError, ValueError) as exc:
            return _jsonrpc_error(req_id, -32602, str(exc))

    return _jsonrpc_error(req_id, -32601, f"不支援的 MCP 方法：{method}")


def mcp_info_payload(
    session: Session,
    *,
    base_url: str = "http://127.0.0.1:8765",
) -> dict[str, Any]:
    """回傳供前端設定頁顯示與一鍵複製的本機 MCP 接取設定。"""
    python_exe = str(sys.executable)
    backend_cwd = str(BACKEND_DIR.resolve())
    http_url = f"{base_url.rstrip('/')}/api/v1/mcp"

    stdio_entry = {
        "command": python_exe,
        "args": ["-m", "app.mcp_server"],
        "cwd": backend_cwd,
    }
    http_entry = {
        "type": "http",
        "url": http_url,
    }
    ws_list = workspaces.list_workspaces(session)

    return {
        "serverName": MCP_SERVER_NAME,
        "serverVersion": MCP_SERVER_VERSION,
        "protocolVersion": DEFAULT_PROTOCOL_VERSION,
        "readOnly": True,
        "httpUrl": http_url,
        "stdio": stdio_entry,
        "workspaceCount": len(ws_list),
        "tools": [
            {"name": tool["name"], "description": tool["description"]} for tool in MCP_TOOLS
        ],
        "configs": {
            "claudeCode": json.dumps(
                {"mcpServers": {MCP_SERVER_NAME: stdio_entry}},
                ensure_ascii=False,
                indent=2,
            ),
            "cursor": json.dumps(
                {"mcpServers": {MCP_SERVER_NAME: stdio_entry}},
                ensure_ascii=False,
                indent=2,
            ),
            "antigravity": json.dumps(
                {"mcpServers": {MCP_SERVER_NAME: stdio_entry}},
                ensure_ascii=False,
                indent=2,
            ),
            "streamableHttp": json.dumps(
                {"mcpServers": {MCP_SERVER_NAME: http_entry}},
                ensure_ascii=False,
                indent=2,
            ),
        },
    }
