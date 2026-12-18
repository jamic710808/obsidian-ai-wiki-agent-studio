from __future__ import annotations

import io
import json
import os
import re
import subprocess
import sys
import zipfile

from fastapi.testclient import TestClient

from app.core.config import BACKEND_DIR
from app.services.seed import PROJECT_ID

_WIKILINK_RE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")


def _mcp_post(client: TestClient, payload: dict) -> dict:
    resp = client.post("/api/v1/mcp", json=payload)
    assert resp.status_code == 200
    return resp.json()


def _parse_tool_json(rpc_resp: dict) -> dict:
    assert "result" in rpc_resp
    result = rpc_resp["result"]
    assert result["isError"] is False
    return json.loads(result["content"][0]["text"])


def test_mcp_info_and_http_lifecycle_all_tools(client: TestClient) -> None:
    info_resp = client.get("/api/v1/mcp/info")
    assert info_resp.status_code == 200
    info = info_resp.json()
    assert info["serverName"] == "ff-llm-wiki"
    assert info["readOnly"] is True
    assert len(info["tools"]) == 7
    assert set(info["configs"].keys()) == {"claudeCode", "cursor", "antigravity", "streamableHttp"}

    # initialize + notification + ping + tools/list
    init_resp = _mcp_post(
        client,
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {"protocolVersion": "2025-03-26", "clientInfo": {"name": "pytest"}},
        },
    )
    assert init_resp["result"]["serverInfo"]["name"] == "ff-llm-wiki"

    notif = client.post(
        "/api/v1/mcp",
        json={"jsonrpc": "2.0", "method": "notifications/initialized"},
    )
    assert notif.status_code == 202

    ping_resp = _mcp_post(client, {"jsonrpc": "2.0", "id": 2, "method": "ping"})
    assert ping_resp["result"] == {}

    tools_resp = _mcp_post(client, {"jsonrpc": "2.0", "id": 3, "method": "tools/list"})
    tool_names = {tool["name"] for tool in tools_resp["result"]["tools"]}
    assert tool_names == {
        "list_workspaces",
        "search_knowledge",
        "get_knowledge",
        "get_evidence",
        "get_graph_neighbors",
        "list_sources",
        "read_source",
    }

    # 1. list_workspaces
    ws_data = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 4,
                "method": "tools/call",
                "params": {"name": "list_workspaces", "arguments": {}},
            },
        )
    )
    assert any(item["projectId"] == PROJECT_ID for item in ws_data["items"])

    # 2. search_knowledge
    search_data = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 5,
                "method": "tools/call",
                "params": {
                    "name": "search_knowledge",
                    "arguments": {"query": "可用庫存", "projectId": PROJECT_ID, "limit": 5},
                },
            },
        )
    )
    assert search_data["items"]
    first_kid = search_data["items"][0]["knowledgeId"]

    # 3. get_knowledge
    detail_data = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 6,
                "method": "tools/call",
                "params": {
                    "name": "get_knowledge",
                    "arguments": {"knowledgeId": first_kid, "projectId": PROJECT_ID},
                },
            },
        )
    )
    assert detail_data["markdown"]
    assert detail_data["evidence"]
    first_eid = detail_data["evidence"][0]["evidenceId"]
    first_svid = detail_data["evidence"][0]["sourceVersionId"]

    # 4. get_evidence
    ev_data = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 7,
                "method": "tools/call",
                "params": {"name": "get_evidence", "arguments": {"evidenceId": first_eid}},
            },
        )
    )
    assert ev_data["evidenceId"] == first_eid
    assert ev_data["accessible"] is True
    assert ev_data["quote"]

    # 5. get_graph_neighbors (depth=1 & depth=2)
    neighbors_data = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 8,
                "method": "tools/call",
                "params": {
                    "name": "get_graph_neighbors",
                    "arguments": {"knowledgeId": first_kid, "projectId": PROJECT_ID, "depth": 2},
                },
            },
        )
    )
    assert neighbors_data["center"]["knowledgeId"] == first_kid
    assert neighbors_data["neighbors"]
    assert neighbors_data["edges"]

    # 6. list_sources
    src_list = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 9,
                "method": "tools/call",
                "params": {
                    "name": "list_sources",
                    "arguments": {"projectId": PROJECT_ID, "limit": 10},
                },
            },
        )
    )
    assert src_list["total"] >= 66

    # 7. read_source (分段讀取驗證)
    src_chunk = _parse_tool_json(
        _mcp_post(
            client,
            {
                "jsonrpc": "2.0",
                "id": 10,
                "method": "tools/call",
                "params": {
                    "name": "read_source",
                    "arguments": {"sourceVersionId": first_svid, "offset": 0, "limit": 300},
                },
            },
        )
    )
    assert src_chunk["readOnly"] is True
    assert src_chunk["returnedChars"] <= 300
    assert src_chunk["totalChars"] >= src_chunk["returnedChars"]

    # resources/list + resources/read
    res_list = _mcp_post(client, {"jsonrpc": "2.0", "id": 11, "method": "resources/list"})
    assert any(r["uri"] == f"wiki://{PROJECT_ID}/index" for r in res_list["result"]["resources"])

    res_index = _mcp_post(
        client,
        {
            "jsonrpc": "2.0",
            "id": 12,
            "method": "resources/read",
            "params": {"uri": f"wiki://{PROJECT_ID}/index"},
        },
    )
    assert "知識目錄索引" in res_index["result"]["contents"][0]["text"]

    res_page = _mcp_post(
        client,
        {
            "jsonrpc": "2.0",
            "id": 13,
            "method": "resources/read",
            "params": {"uri": f"wiki://{PROJECT_ID}/knowledge/{first_kid}"},
        },
    )
    assert res_page["result"]["contents"][0]["text"]

    # 錯誤工具參數應以標準 isError=True 回傳而非崩潰
    err_resp = _mcp_post(
        client,
        {
            "jsonrpc": "2.0",
            "id": 14,
            "method": "tools/call",
            "params": {"name": "get_knowledge", "arguments": {"knowledgeId": "K-NOT-EXIST"}},
        },
    )
    assert err_resp["result"]["isError"] is True


def test_mcp_cross_workspace_override_preserves_active_workspace(client: TestClient) -> None:
    created = client.post(
        "/api/v1/workspaces",
        json={"name": "MCP 隔離驗證區", "domainTemplate": "general", "activate": True},
    ).json()
    ws_id = created["projectId"]
    try:
        # 目前啟用工作區為空，透過 MCP 顯式指定內置工作區仍應正常檢索且不改變目前啟用狀態
        data = _parse_tool_json(
            _mcp_post(
                client,
                {
                    "jsonrpc": "2.0",
                    "id": 20,
                    "method": "tools/call",
                    "params": {
                        "name": "search_knowledge",
                        "arguments": {"query": "工單", "projectId": PROJECT_ID, "limit": 3},
                    },
                },
            )
        )
        assert data["projectId"] == PROJECT_ID
        assert len(data["items"]) > 0

        # 驗證瀏覽器端啟用工作區未被偷換
        boot = client.get("/api/v1/bootstrap").json()
        assert boot["project"]["projectId"] == ws_id
    finally:
        client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        client.request("DELETE", f"/api/v1/workspaces/{ws_id}", json={"confirmName": "MCP 隔離驗證區"})


def test_mcp_stdio_subprocess_roundtrip(client: TestClient) -> None:
    """以真實子進程驗證 python -m app.mcp_server 的 stdout 純淨度與 JSON-RPC 往返。"""
    del client
    requests = [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-03-26"}},
        {"jsonrpc": "2.0", "method": "notifications/initialized"},
        {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
        {
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {"name": "list_workspaces", "arguments": {}},
        },
    ]
    stdin_payload = "\n".join(json.dumps(req, ensure_ascii=False) for req in requests) + "\n"
    proc = subprocess.run(
        [sys.executable, "-m", "app.mcp_server"],
        input=stdin_payload,
        text=True,
        encoding="utf-8",
        capture_output=True,
        cwd=str(BACKEND_DIR),
        env=os.environ.copy(),
        timeout=20,
        check=True,
    )
    lines = [line for line in proc.stdout.splitlines() if line.strip()]
    assert len(lines) == 3  # notification 不應產生回應
    parsed = [json.loads(line) for line in lines]
    assert parsed[0]["id"] == 1
    assert parsed[0]["result"]["serverInfo"]["name"] == "ff-llm-wiki"
    assert parsed[1]["id"] == 2
    assert len(parsed[1]["result"]["tools"]) == 7
    assert parsed[2]["id"] == 3
    ws_data = json.loads(parsed[2]["result"]["content"][0]["text"])
    assert any(item["projectId"] == PROJECT_ID for item in ws_data["items"])


def test_obsidian_vault_zip_export_and_wikilink_integrity(client: TestClient) -> None:
    # 含原件完整匯出
    resp = client.get(f"/api/v1/workspaces/{PROJECT_ID}/export/obsidian.zip?includeRaw=true")
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/zip"
    assert "attachment" in resp.headers["content-disposition"]

    with zipfile.ZipFile(io.BytesIO(resp.content), "r") as zf:
        names = set(zf.namelist())
        root_prefix = next(name.split("/")[0] for name in names)
        assert f"{root_prefix}/Agent.md" in names
        assert f"{root_prefix}/index.md" in names
        assert f"{root_prefix}/log.md" in names

        agent_text = zf.read(f"{root_prefix}/Agent.md").decode("utf-8")
        assert "raw/" in agent_text
        assert "圖譜有線" in agent_text

        wiki_files = [n for n in names if n.startswith(f"{root_prefix}/wiki/") and n.endswith(".md")]
        raw_files = [n for n in names if n.startswith(f"{root_prefix}/raw/") and n.endswith(".md")]
        assert len(wiki_files) >= 150
        assert len(raw_files) >= 66

        # 檢查 index.md 與抽樣知識頁內的所有 [[雙向連結]] 目標都 100% 存在於 ZIP 內
        relative_paths = {n[len(root_prefix) + 1 :] for n in names}
        index_text = zf.read(f"{root_prefix}/index.md").decode("utf-8")
        index_links = _WIKILINK_RE.findall(index_text)
        assert len(index_links) >= 150
        for target in index_links:
            assert f"{target}.md" in relative_paths, f"斷鏈目標：{target}"

        for sample_wiki in sorted(wiki_files)[:25]:
            page_text = zf.read(sample_wiki).decode("utf-8")
            assert page_text.startswith("---\n")
            for target in _WIKILINK_RE.findall(page_text):
                assert f"{target}.md" in relative_paths, f"知識頁斷鏈：{sample_wiki} -> {target}"

    # 不含原件（僅 Wiki）匯出
    resp_no_raw = client.get(f"/api/v1/workspaces/{PROJECT_ID}/export/obsidian.zip?includeRaw=false")
    assert resp_no_raw.status_code == 200
    with zipfile.ZipFile(io.BytesIO(resp_no_raw.content), "r") as zf:
        raw_only = [n for n in zf.namelist() if "/raw/" in n]
        assert raw_only == []

    # 空工作區匯出應回報友善錯誤
    empty_ws = client.post(
        "/api/v1/workspaces",
        json={"name": "空白匯出測試區", "domainTemplate": "general", "activate": False},
    ).json()
    try:
        empty_resp = client.get(f"/api/v1/workspaces/{empty_ws['projectId']}/export/obsidian.zip")
        assert empty_resp.status_code == 400
        assert "尚未發佈" in empty_resp.json()["error"]["message"]
    finally:
        client.request(
            "DELETE",
            f"/api/v1/workspaces/{empty_ws['projectId']}",
            json={"confirmName": "空白匯出測試區"},
        )
