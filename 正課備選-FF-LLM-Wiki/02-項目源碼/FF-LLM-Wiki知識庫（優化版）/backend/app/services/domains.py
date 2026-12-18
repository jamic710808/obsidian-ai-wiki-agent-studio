"""工作區領域模板註冊表與分類正規化工具。"""

from __future__ import annotations

RETAIL_DOMAINS: list[dict[str, str]] = [
    {"id": "project", "name": "項目與角色", "en": "PROJECT", "color": "#0891b2"},
    {"id": "catalog", "name": "商品與庫存", "en": "CATALOG", "color": "#d97706"},
    {"id": "order", "name": "訂單與支付", "en": "ORDER", "color": "#d946ef"},
    {"id": "fulfillment", "name": "履約與售後", "en": "FULFILLMENT", "color": "#65a30d"},
    {"id": "service", "name": "客戶服務", "en": "SERVICE", "color": "#3b82f6"},
    {"id": "knowledge", "name": "知識與模型", "en": "KNOWLEDGE", "color": "#ea580c"},
    {"id": "system", "name": "系統與介面", "en": "SYSTEM", "color": "#0d9488"},
    {"id": "quality", "name": "品質、安全與營運", "en": "QUALITY", "color": "#f43f5e"},
]

GENERAL_DOMAINS: list[dict[str, str]] = [
    {"id": "concept", "name": "核心概念", "en": "CONCEPT", "color": "#3b82f6"},
    {"id": "process", "name": "流程與 SOP", "en": "PROCESS", "color": "#0891b2"},
    {"id": "architecture", "name": "系統架構", "en": "ARCHITECTURE", "color": "#0d9488"},
    {"id": "guide", "name": "實戰指南", "en": "GUIDE", "color": "#65a30d"},
    {"id": "case", "name": "案例與復盤", "en": "CASE", "color": "#d97706"},
    {"id": "research", "name": "研究與觀點", "en": "RESEARCH", "color": "#d946ef"},
    {"id": "tooling", "name": "工具與資源", "en": "TOOLING", "color": "#ea580c"},
    {"id": "other", "name": "其他與參考", "en": "OTHER", "color": "#f43f5e"},
]

DOMAIN_TEMPLATES: dict[str, dict] = {
    "general": {
        "id": "general",
        "name": "通用知識",
        "description": "適合技術研究、標準作業流程、專案文件與個人知識庫。",
        "defaultDomain": "concept",
        "domains": GENERAL_DOMAINS,
        "aliases": {
            "核心概念": "concept",
            "概念": "concept",
            "知識": "concept",
            "知識與模型": "concept",
            "knowledge": "concept",
            "流程與 SOP": "process",
            "流程與SOP": "process",
            "流程": "process",
            "sop": "process",
            "系統架構": "architecture",
            "架構": "architecture",
            "system": "architecture",
            "實戰指南": "guide",
            "指南": "guide",
            "教學": "guide",
            "案例與復盤": "case",
            "案例": "case",
            "復盤": "case",
            "研究與觀點": "research",
            "研究": "research",
            "觀點": "research",
            "工具與資源": "tooling",
            "工具": "tooling",
            "資源": "tooling",
            "其他與參考": "other",
            "其他": "other",
            "參考": "other",
        },
    },
    "retail": {
        "id": "retail",
        "name": "零售營運",
        "description": "沿用內置連鎖零售客服、商品庫存、訂單支付與履約營運 8 大分類。",
        "defaultDomain": "knowledge",
        "domains": RETAIL_DOMAINS,
        "aliases": {
            "項目與角色": "project",
            "專案與角色": "project",
            "项目与角色": "project",
            "專案": "project",
            "項目": "project",
            "商品與庫存": "catalog",
            "商品与库存": "catalog",
            "訂單與支付": "order",
            "订单与支付": "order",
            "訂單": "order",
            "履約與售後": "fulfillment",
            "履约与售后": "fulfillment",
            "客戶服務": "service",
            "客户服务": "service",
            "客服": "service",
            "知識與模型": "knowledge",
            "知识与模型": "knowledge",
            "知識": "knowledge",
            "知识": "knowledge",
            "系統與介面": "system",
            "系统与接口": "system",
            "系統": "system",
            "品質、安全與營運": "quality",
            "质量、安全与运营": "quality",
            "品質": "quality",
            "质量": "quality",
        },
    },
}

VALID_TEMPLATE_IDS = set(DOMAIN_TEMPLATES.keys())


def resolve_template_id(template_id: str | None) -> str:
    if template_id in DOMAIN_TEMPLATES:
        return template_id
    return "retail"


def list_domain_templates() -> list[dict]:
    return [
        {
            "id": template["id"],
            "name": template["name"],
            "description": template["description"],
            "domains": [dict(item) for item in template["domains"]],
        }
        for template in DOMAIN_TEMPLATES.values()
    ]


def get_domains(template_id: str | None) -> list[dict]:
    template = DOMAIN_TEMPLATES[resolve_template_id(template_id)]
    return [{**item, "index": index} for index, item in enumerate(template["domains"])]


def get_domain_by_id(template_id: str | None) -> dict[str, dict]:
    return {item["id"]: item for item in get_domains(template_id)}


def default_domain(template_id: str | None) -> str:
    return DOMAIN_TEMPLATES[resolve_template_id(template_id)]["defaultDomain"]


def valid_domain_ids(template_id: str | None) -> set[str]:
    return {item["id"] for item in DOMAIN_TEMPLATES[resolve_template_id(template_id)]["domains"]}


def normalize_domain(value: object, template_id: str | None = "retail") -> str:
    resolved = resolve_template_id(template_id)
    template = DOMAIN_TEMPLATES[resolved]
    valid_ids = {item["id"] for item in template["domains"]}
    aliases: dict[str, str] = template["aliases"]

    raw = str(value or "").strip()
    lowered = raw.lower()
    if lowered in valid_ids:
        return lowered
    if raw in aliases:
        return aliases[raw]
    if lowered in aliases:
        return aliases[lowered]
    return template["defaultDomain"]


def domain_prompt_instruction(template_id: str | None = "retail") -> str:
    domains = get_domains(template_id)
    pairs = "、".join(f"{item['id']}（{item['name']}）" for item in domains)
    ids = ",".join(item["id"] for item in domains)
    return f"domain 只能從 {ids} 中選擇，對應含義為：{pairs}。"
