import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { baseSources, domains, updateSources } from "../blueprints/catalog.mjs";
import { baseNodes, updateNodes } from "../blueprints/nodes.mjs";
import { goldenQuestions } from "../blueprints/questions.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const FORCE = process.argv.includes("--force");
const GENERATED_AT = "2026-08-04T12:00:00+08:00";
const LAYOUT_SEED = 20260804;
const generatedFiles = [];

function stableId(prefix, value) {
  return `${prefix}-${value.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function knowledgeId(node) {
  return stableId("K", `${node.domain}-${node.slug}`);
}

function sourceVersionId(source) {
  return `SV-${source.id}-${source.version.split(".")[0]}`;
}

function sha256(content) {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function writeGenerated(relativePath, content) {
  const target = path.join(ROOT, relativePath);
  if (existsSync(target) && !FORCE) {
    throw new Error(`拒絕覆蓋已存在文件：${relativePath}。確認整套重建時使用 --force。`);
  }
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content, "utf8");
  generatedFiles.push(relativePath);
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function frontmatterValue(value) {
  return JSON.stringify(String(value));
}

const domainById = Object.fromEntries(domains.map((domain, index) => [domain.id, { ...domain, index }]));
const allNodes = [...baseNodes, ...updateNodes].map((node, index) => ({
  ...node,
  knowledgeId: knowledgeId(node),
  globalIndex: index,
}));
const nodeBySlug = Object.fromEntries(allNodes.map(node => [node.slug, node]));

for (const domain of domains) {
  const count = baseNodes.filter(node => node.domain === domain.id).length;
  if (count !== 18) throw new Error(`${domain.id} 基礎知識項應為 18，實際 ${count}`);
}
if (baseSources.length !== 60 || updateSources.length !== 12 || baseNodes.length !== 144 || updateNodes.length !== 6) {
  throw new Error("藍圖規模不符合 60/12 來源與 144/6 知識項目標");
}

const relationLabels = {
  part_of: "屬於",
  supports: "協同支持",
  depends_on: "依賴",
  implemented_by: "由其實現",
  produces: "產生",
  triggers: "觸發",
  governed_by: "受其約束",
  measured_by: "由其衡量",
  supersedes: "替代",
  conflicts_with: "與其衝突",
};

const relationWeights = {
  part_of: 1.4,
  supports: 1.3,
  depends_on: 1.7,
  implemented_by: 2.0,
  produces: 1.8,
  triggers: 1.9,
  governed_by: 1.6,
  measured_by: 1.5,
  supersedes: 2.2,
  conflicts_with: 2.0,
};

const baseRelations = [];
const pairKeys = new Set();

function pairKey(sourceSlug, targetSlug) {
  return [sourceSlug, targetSlug].sort().join("|");
}

function addBaseRelation(sourceSlug, targetSlug, type, evidenceSourceId) {
  if (!nodeBySlug[sourceSlug] || !nodeBySlug[targetSlug]) {
    throw new Error(`關係端點不存在：${sourceSlug} -> ${targetSlug}`);
  }
  if (sourceSlug === targetSlug) throw new Error(`不允許自環：${sourceSlug}`);
  const key = pairKey(sourceSlug, targetSlug);
  if (pairKeys.has(key)) throw new Error(`基礎圖譜出現重複節點對：${key}`);
  pairKeys.add(key);
  baseRelations.push({
    sourceSlug,
    targetSlug,
    type,
    evidenceSourceId,
    directed: type !== "conflicts_with",
  });
}

for (const domain of domains) {
  const nodes = baseNodes.filter(node => node.domain === domain.id);
  const root = nodes[0];
  for (const node of nodes.slice(1)) {
    addBaseRelation(node.slug, root.slug, "part_of", node.primarySource);
  }
  for (let index = 2; index < nodes.length; index += 1) {
    const node = nodes[index];
    const previous = nodes[index - 1];
    addBaseRelation(node.slug, previous.slug, "supports", node.primarySource);
  }
}

for (const [domainIndex, domain] of domains.entries()) {
  const nodes = baseNodes.filter(node => node.domain === domain.id);
  const extraCount = domainIndex < 3 ? 9 : 8;
  for (let offset = 0; offset < extraCount; offset += 1) {
    const nodeIndex = 3 + offset;
    const node = nodes[nodeIndex];
    const target = nodes[nodeIndex - 2];
    addBaseRelation(node.slug, target.slug, "supports", node.primarySource);
  }
}

const systemTargets = {
  project: [
    "customer-service-ui", "qa-service", "knowledge-service", "customer-service-ui", "ticket-service", "knowledge-service",
    "knowledge-service", "source-service", "customer-service-ui", "ticket-service", "qa-service", "customer-service-ui",
    "knowledge-service", "ticket-service", "compile-service", "source-service", "knowledge-service", "qa-service",
  ],
  catalog: [
    "inventory-service", "inventory-service", "inventory-service", "search-index", "inventory-service", "order-service",
    "inventory-service", "inventory-service", "inventory-service", "inventory-service", "inventory-service", "inventory-service",
    "event-bus", "inventory-service", "knowledge-service", "order-service", "order-service", "inventory-service",
  ],
  order: [
    "order-service", "order-service", "order-service", "order-service", "order-service", "order-service",
    "order-service", "order-service", "payment-service", "payment-service", "payment-service", "payment-service",
    "payment-service", "payment-service", "payment-service", "order-service", "order-service", "ticket-service",
  ],
  fulfillment: [
    "fulfillment-service", "fulfillment-service", "fulfillment-service", "fulfillment-service", "fulfillment-service", "fulfillment-service",
    "fulfillment-service", "fulfillment-service", "fulfillment-service", "event-bus", "fulfillment-service", "ticket-service",
    "ticket-service", "fulfillment-service", "fulfillment-service", "fulfillment-service", "inventory-service", "ticket-service",
  ],
  service: [
    "ticket-service", "ticket-service", "ticket-service", "qa-service", "ticket-service", "ticket-service",
    "ticket-service", "ticket-service", "ticket-service", "customer-service-ui", "ticket-service", "ticket-service",
    "qa-service", "qa-service", "knowledge-service", "customer-service-ui", "ticket-service", "ticket-service",
  ],
  knowledge: [
    "knowledge-service", "source-service", "source-service", "source-service", "knowledge-service", "compile-service",
    "knowledge-service", "knowledge-service", "knowledge-service", "compile-service", "compile-service", "knowledge-service",
    "search-index", "qa-service", "qa-service", "qa-service", "qa-service", "knowledge-service",
  ],
};

for (const domain of domains.slice(0, 6)) {
  const nodes = baseNodes.filter(node => node.domain === domain.id);
  const targets = systemTargets[domain.id];
  if (targets.length !== nodes.length) throw new Error(`${domain.id} 系統映射長度錯誤`);
  nodes.forEach((node, index) => {
    if (index % 2 === 0) addBaseRelation(node.slug, targets[index], "implemented_by", node.primarySource);
  });
}

const qualityTargets = [
  "answer-groundedness", "citation-accuracy", "relation-coverage", "graph-consistency", "compile-success-rate",
  "retrieval-latency", "model-availability", "source-integrity", "data-classification", "masking-policy",
  "document-sanitization", "audit-log", "monitoring-alert", "recovery-runbook", "change-record",
];

for (const [domainIndex, domain] of domains.slice(0, 7).entries()) {
  const nodes = baseNodes.filter(node => node.domain === domain.id);
  [0, 4, 8, 12, 16].forEach((nodeIndex, localIndex) => {
    const node = nodes[nodeIndex];
    const targetSlug = qualityTargets[(domainIndex * 6 + localIndex) % qualityTargets.length];
    const target = nodeBySlug[targetSlug];
    const type = target.type === "metric" ? "measured_by" : "governed_by";
    addBaseRelation(node.slug, targetSlug, type, node.primarySource);
  });
}

const systemNodes = baseNodes.filter(node => node.domain === "system").slice(0, 12);
systemNodes.forEach((node, index) => {
  let offset = (index + 7) % qualityTargets.length;
  while (pairKeys.has(pairKey(node.slug, qualityTargets[offset]))) {
    offset = (offset + 1) % qualityTargets.length;
  }
  const targetSlug = qualityTargets[offset];
  const target = nodeBySlug[targetSlug];
  const type = target.type === "metric" ? "measured_by" : "governed_by";
  addBaseRelation(node.slug, targetSlug, type, node.primarySource);
});

if (baseRelations.length !== 432) {
  throw new Error(`基礎關係應為 432，實際 ${baseRelations.length}`);
}

const updateRelationSpecs = [
  ["instant-delivery", "fulfillment-aftersales-management", "part_of"],
  ["instant-delivery", "fulfillment-service", "implemented_by"],
  ["instant-delivery", "delivery-area", "depends_on"],
  ["store-order-transfer", "catalog-inventory-management", "part_of"],
  ["store-order-transfer", "inventory-service", "implemented_by"],
  ["store-order-transfer", "stockout", "depends_on"],
  ["payment-callback-backlog", "quality-security-operations", "part_of"],
  ["payment-callback-backlog", "monitoring-alert", "triggers"],
  ["payment-callback-backlog", "event-bus", "depends_on"],
  ["citation-offset-incident", "quality-security-operations", "part_of"],
  ["citation-offset-incident", "citation-accuracy", "measured_by"],
  ["citation-offset-incident", "source-version", "depends_on"],
  ["member-sensitive-data", "quality-security-operations", "part_of"],
  ["member-sensitive-data", "masking-policy", "governed_by"],
  ["member-sensitive-data", "personal-information", "part_of"],
  ["release-1-1", "customer-service-knowledge-project", "part_of"],
  ["release-1-1", "change-record", "depends_on"],
  ["release-1-1", "snapshot-release", "supports"],
];

const updateRelations = updateRelationSpecs.map(([sourceSlug, targetSlug, type]) => {
  const key = pairKey(sourceSlug, targetSlug);
  if (pairKeys.has(key)) throw new Error(`更新關係重複：${key}`);
  pairKeys.add(key);
  return {
    sourceSlug,
    targetSlug,
    type,
    evidenceSourceId: nodeBySlug[sourceSlug].primarySource,
    directed: true,
  };
});

const allRelations = [...baseRelations, ...updateRelations].map((relation, index) => ({
  ...relation,
  relationId: `REL-${String(index + 1).padStart(4, "0")}`,
  sourceKnowledgeId: knowledgeId(nodeBySlug[relation.sourceSlug]),
  targetKnowledgeId: knowledgeId(nodeBySlug[relation.targetSlug]),
  weight: relationWeights[relation.type],
}));

if (allRelations.length !== 450) throw new Error(`更新後關係應為 450，實際 ${allRelations.length}`);

function relationFact(relation) {
  const source = nodeBySlug[relation.sourceSlug];
  const target = nodeBySlug[relation.targetSlug];
  const label = relationLabels[relation.type];
  if (relation.type === "supports") {
    const domainName = domainById[source.domain]?.name || "當前業務領域";
    return `${source.name}與${target.name}共同支撐${domainName}中的處理與判斷。兩者在同一知識鏈路中保留明確交接和來源證據。`;
  }
  const suffix = {
    part_of: "該歸屬用於目錄、篩選和上下文恢復。",
    depends_on: "目標不可用或條件不滿足時，來源流程不能按正常路徑完成。",
    implemented_by: "業務規則通過該正式組件讀取或執行，前端只呈現服務返回的真實狀態。",
    produces: "產出必須保留業務身份和處理記錄。",
    triggers: "觸發過程必須具備冪等和可恢復狀態。",
    governed_by: "違反該約束時不得靜默進入成功狀態。",
    measured_by: "指標值必須從真實對象和處理記錄計算。",
    supersedes: "舊事實繼續保留為歷史版本。",
    conflicts_with: "衝突在審核完成前不得作為確定知識發佈。",
  }[relation.type];
  return `${source.name}${label}${target.name}。${suffix}`;
}

function relationCheck(relation) {
  const source = nodeBySlug[relation.sourceSlug];
  const target = nodeBySlug[relation.targetSlug];
  return `核驗 ${relation.relationId} 時，應能從${source.name}定位到${target.name}，並在同一知識版本中打開本條來源證據。`;
}

const baseSourceById = Object.fromEntries(baseSources.map(source => [source.id, source]));
const updateSourceByVersion = Object.fromEntries(updateSources.map(source => [sourceVersionId(source), source]));
const allSourceDefinitions = [...baseSources, ...updateSources];

const domainGuidance = {
  project: "涉及跨角色交接時，交接方必須記錄當前狀態、已確認事實、未解決問題和下一責任人；驗收只認可可觀察結果，不以口頭說明替代運行證據。",
  catalog: "庫存和商品判斷必須讀取當前業務狀態，不能用界面緩存推斷最終可售結果；發生差異時保留事件版本、門店和 SKU 維度的核對記錄。",
  order: "訂單與資金狀態分別記錄並通過事件關聯。任何取消、退款或補償動作都必須冪等，重複請求不能重複改變金額或庫存。",
  fulfillment: "履約和售後處理以訂單項為最小影響範圍。狀態異常時先保留客戶可見說明，再核對門店、承運方和逆向物流證據。",
  service: "服務人員先確認客戶目標和必要身份，再使用知識或工單能力。證據不足、資金風險或跨團隊問題必須進入人工升級。",
  knowledge: "編譯結果按知識單元跨來源重組，不與文件一一對應。關係、回答和推薦問題只能使用當前已接受知識版本。",
  system: "接口契約包含請求身份、冪等、狀態和錯誤恢復。前端只能展示真實服務狀態，不能以定時器或固定返回值生成業務成功狀態。",
  quality: "安全和質量檢查必須在數據進入模型與界面前生效。告警、恢復和變更均保留不含明文憑據的操作記錄。",
};

function sourcePath(source, layer) {
  if (layer === "base") return `raw/base/${source.domain}/${source.id}.md`;
  const suffix = source.supersedes ? `-v${source.version.split(".")[0]}` : "";
  return `raw/update-01/${source.domain}/${source.id}${suffix}.md`;
}

function nodeDescription(node, snapshotVersion) {
  return snapshotVersion === "1.1" && node.updatedDescription ? node.updatedDescription : node.description;
}

function relevantBaseNodes(source) {
  return baseNodes.filter(node => node.primarySource === source.id);
}

function relevantUpdateNodes(source) {
  const introduced = updateNodes.filter(node => node.primarySource === source.id);
  const changed = baseNodes.filter(node => node.primarySource === source.id && node.updatedDescription);
  return [...changed, ...introduced];
}

function relevantBaseRelations(source) {
  return allRelations.slice(0, 432).filter(relation => relation.evidenceSourceId === source.id);
}

function relevantUpdateRelations(source) {
  const affected = new Set(relevantUpdateNodes(source).map(node => node.slug));
  return allRelations.filter(relation =>
    relation.evidenceSourceId === source.id && relation.relationId > "REL-0432" ||
    source.supersedes && (affected.has(relation.sourceSlug) || affected.has(relation.targetSlug))
  );
}

function yamlFrontmatter(source) {
  const fields = [
    ["source_id", source.id],
    ["source_version_id", sourceVersionId(source)],
    ["title", source.title],
    ["document_type", source.documentType],
    ["version", source.version],
    ["effective_date", source.effectiveDate],
    ["owner", source.owner],
    ["status", source.status],
  ];
  if (source.supersedes) fields.push(["supersedes", source.supersedes]);
  return `---\n${fields.map(([key, value]) => `${key}: ${frontmatterValue(value)}`).join("\n")}\n---`;
}

function renderSource(source, layer) {
  const snapshotVersion = layer === "base" ? "1.0" : "1.1";
  const nodes = layer === "base" ? relevantBaseNodes(source) : relevantUpdateNodes(source);
  const relations = layer === "base" ? relevantBaseRelations(source) : relevantUpdateRelations(source);
  if (nodes.length === 0) throw new Error(`${sourceVersionId(source)} 沒有關聯知識項`);

  const evidenceSpecs = [];
  const nodeLines = nodes.map(node => {
    const evidenceId = stableId("E", `${sourceVersionId(source)}-${node.slug}-definition`);
    const quote = `${node.name}：${nodeDescription(node, snapshotVersion)}`;
    evidenceSpecs.push({ evidenceId, kind: "knowledge", knowledgeId: knowledgeId(node), quote });
    return `- **${evidenceId}** ${quote}`;
  });

  const relationLines = [];
  for (const relation of relations) {
    const factId = stableId("E", `${sourceVersionId(source)}-${relation.relationId}-fact`);
    const checkId = stableId("E", `${sourceVersionId(source)}-${relation.relationId}-check`);
    const fact = relationFact(relation);
    const check = relationCheck(relation);
    evidenceSpecs.push({ evidenceId: factId, kind: "relation", relationId: relation.relationId, quote: fact });
    evidenceSpecs.push({ evidenceId: checkId, kind: "relation", relationId: relation.relationId, quote: check });
    relationLines.push(`- **${factId}** ${fact}`);
    relationLines.push(`- **${checkId}** ${check}`);
  }

  const relatedSourceIds = new Set();
  for (const relation of relations) {
    const targetNode = nodeBySlug[relation.targetSlug];
    const sourceNode = nodeBySlug[relation.sourceSlug];
    if (targetNode.primarySource !== source.id) relatedSourceIds.add(targetNode.primarySource);
    if (sourceNode.primarySource !== source.id) relatedSourceIds.add(sourceNode.primarySource);
  }
  const related = [...relatedSourceIds].slice(0, 10);
  if (related.length === 0) {
    const peers = baseSources.filter(item => item.domain === source.domain && item.id !== source.id).slice(0, 3);
    peers.forEach(item => related.push(item.id));
  }

  const purpose = source.changeSummary || source.summary;
  const changeSection = source.changeSummary
    ? `\n## 變更說明\n\n${source.changeSummary}\n\n本文件形成新的資料版本，舊版本繼續保留，用於解釋歷史知識和歷史回答。新規則只在版本 1.1 知識快照發布後成為當前規則。\n`
    : "";

  let content = `${yamlFrontmatter(source)}\n\n# ${source.title}\n\n> 本資料屬於連鎖零售企業客戶服務與知識運營項目，內容不包含客戶個人信息、真實訂單、聯繫方式或訪問憑據。\n\n## 文檔目的\n\n${purpose}\n\n本文件用於統一相關角色對業務對象、處理順序、異常邊界和驗收證據的理解。執行人員應以已生效版本為準，不得根據口頭約定覆蓋本文記錄。${changeSection}\n\n## 適用範圍\n\n適用於${domainById[source.domain].name}相關的產品設計、客戶服務、系統處理、知識編譯和質量核驗。跨領域動作必須同時遵守被引用資料的狀態、權限和恢復要求。\n\n## 核心定義\n\n${nodeLines.join("\n")}\n\n## 處理規則與依賴\n\n${relationLines.join("\n")}\n\n## 異常與恢復\n\n${domainGuidance[source.domain]}\n\n遇到信息不完整、狀態衝突或下游不可用時，不得把處理中顯示為成功。操作人應記錄當前對象、失敗階段、已完成動作和可重試條件；恢復後重新核對相關業務狀態與來源證據。\n\n## 驗收與記錄\n\n驗收至少檢查正常路徑、重複請求、邊界狀態和失敗恢復。涉及客戶可見結論時，必須能夠定位支撐結論的資料版本；涉及系統狀態時，必須能夠通過對象身份或事件編號核對，不能以截圖或口頭說明替代數據記錄。\n\n## 相關資料\n\n${related.map(id => `- ${id}`).join("\n")}\n`;

  if (content.length < 900) {
    content += `\n## 執行補充\n\n本文件中的規則需要與當前已接受知識版本一起使用。來源發生變化時先形成新的資料版本，再執行編譯和審核；發佈前繼續使用上一個可用版本，並明確提示待更新狀態。任何自動生成的摘要都不能替代本文件中的正式規則和可定位證據。\n`;
  }
  if (content.length < 800) throw new Error(`${sourceVersionId(source)} 正文過短：${content.length}`);
  return { content, evidenceSpecs };
}

const renderedSources = [];

for (const source of baseSources) {
  const rendered = renderSource(source, "base");
  const relativePath = sourcePath(source, "base");
  writeGenerated(relativePath, rendered.content);
  renderedSources.push({ source, layer: "base", relativePath, ...rendered });
}

for (const source of updateSources) {
  const rendered = renderSource(source, "update");
  const relativePath = sourcePath(source, "update");
  writeGenerated(relativePath, rendered.content);
  renderedSources.push({ source, layer: "update", relativePath, ...rendered });
}

const evidenceFragments = [];
const evidenceIdsByRelation = new Map();
const evidenceIdsByKnowledge = new Map();

for (const rendered of renderedSources) {
  for (const spec of rendered.evidenceSpecs) {
    const start = rendered.content.indexOf(spec.quote);
    if (start < 0) throw new Error(`證據文本未寫入來源：${spec.evidenceId}`);
    const fragment = {
      evidenceId: spec.evidenceId,
      kind: spec.kind,
      sourceId: rendered.source.id,
      sourceVersionId: sourceVersionId(rendered.source),
      path: rendered.relativePath,
      charStart: start,
      charEnd: start + spec.quote.length,
      quote: spec.quote,
    };
    evidenceFragments.push(fragment);
    if (spec.relationId) {
      if (!evidenceIdsByRelation.has(spec.relationId)) evidenceIdsByRelation.set(spec.relationId, []);
      evidenceIdsByRelation.get(spec.relationId).push(spec.evidenceId);
    }
    if (spec.knowledgeId) {
      if (!evidenceIdsByKnowledge.has(spec.knowledgeId)) evidenceIdsByKnowledge.set(spec.knowledgeId, []);
      evidenceIdsByKnowledge.get(spec.knowledgeId).push(spec.evidenceId);
    }
  }
}

function currentSourceVersions(snapshotVersion) {
  if (snapshotVersion === "1.0") {
    return baseSources.map(source => ({
      sourceId: source.id,
      sourceVersionId: sourceVersionId(source),
      version: source.version,
      path: sourcePath(source, "base"),
      contentSha256: sha256(renderedSources.find(item => item.relativePath === sourcePath(source, "base")).content),
    }));
  }
  return renderedSources.map(item => ({
    sourceId: item.source.id,
    sourceVersionId: sourceVersionId(item.source),
    version: item.source.version,
    path: item.relativePath,
    supersedes: item.source.supersedes || null,
    contentSha256: sha256(item.content),
  }));
}

function relationSourcesForNode(node, relations) {
  const ids = new Set([node.primarySource]);
  for (const relation of relations) {
    if (relation.sourceSlug !== node.slug && relation.targetSlug !== node.slug) continue;
    ids.add(relation.evidenceSourceId);
    const otherSlug = relation.sourceSlug === node.slug ? relation.targetSlug : relation.sourceSlug;
    ids.add(nodeBySlug[otherSlug].primarySource);
    if (ids.size >= 4) break;
  }
  return [...ids].slice(0, 4);
}

function buildKnowledgeItems(snapshotVersion, nodes, relations) {
  const sourceVersions = currentSourceVersions(snapshotVersion);
  const allowedPaths = new Set(sourceVersions.map(version => version.path));
  const latestVersionBySource = new Map();
  for (const version of sourceVersions) latestVersionBySource.set(version.sourceId, version.sourceVersionId);

  return nodes.map(node => {
    const sourceIds = relationSourcesForNode(node, relations);
    return {
      knowledgeId: knowledgeId(node),
      slug: node.slug,
      title: node.name,
      type: node.type,
      domain: node.domain,
      summary: nodeDescription(node, snapshotVersion),
      reviewStatus: "accepted",
      sourceIds,
      sourceVersionIds: sourceIds.map(id => latestVersionBySource.get(id)).filter(Boolean),
      evidenceIds: (evidenceIdsByKnowledge.get(knowledgeId(node)) || []).filter(evidenceId => {
        const fragment = evidenceFragments.find(item => item.evidenceId === evidenceId);
        return fragment && allowedPaths.has(fragment.path);
      }),
      markdownPath: `reference/wiki/${node.domain}/${node.slug}.md`,
      introducedIn: node.introducedIn || "1.0",
      updatedAt: snapshotVersion === "1.0" ? "2026-06-01" : "2026-08-03",
    };
  });
}

function buildRelations(snapshotVersion, relations) {
  const allowedPrefix = snapshotVersion === "1.0" ? "SV-" : null;
  return relations.map(relation => {
    let evidenceIds = evidenceIdsByRelation.get(relation.relationId) || [];
    if (snapshotVersion === "1.0") {
      evidenceIds = evidenceIds.filter(id => {
        const fragment = evidenceFragments.find(item => item.evidenceId === id);
        return fragment && fragment.path.startsWith("raw/base/");
      });
    }
    if (evidenceIds.length === 0) throw new Error(`${snapshotVersion} 的 ${relation.relationId} 缺少證據`);
    return {
      relationId: relation.relationId,
      sourceKnowledgeId: relation.sourceKnowledgeId,
      targetKnowledgeId: relation.targetKnowledgeId,
      type: relation.type,
      directed: relation.directed,
      weight: relation.weight,
      evidenceIds,
      reviewStatus: "accepted",
    };
  });
}

function buildGraphProjection(snapshotId, knowledgeItems, relations) {
  const degree = Object.fromEntries(knowledgeItems.map(item => [item.knowledgeId, 0]));
  for (const relation of relations) {
    degree[relation.sourceKnowledgeId] += 1;
    degree[relation.targetKnowledgeId] += 1;
  }
  const graphNodes = knowledgeItems.map((item, index) => ({
    id: item.knowledgeId,
    knowledgeId: item.knowledgeId,
    name: item.title,
    type: item.type,
    domain: domainById[item.domain].index,
    domainId: item.domain,
    hub: item.type === "domain" || degree[item.knowledgeId] >= 12,
    degree: degree[item.knowledgeId],
    sourceCount: item.sourceIds.length,
    reviewStatus: item.reviewStatus,
    index,
  }));
  const byId = Object.fromEntries(graphNodes.map(node => [node.id, node]));
  const graphEdges = relations.map(relation => ({
    relationId: relation.relationId,
    source: relation.sourceKnowledgeId,
    target: relation.targetKnowledgeId,
    type: relation.type,
    directed: relation.directed,
    weight: relation.weight,
    evidenceCount: relation.evidenceIds.length,
    reviewStatus: relation.reviewStatus,
  }));
  return {
    schemaVersion: "1.0.0",
    snapshotId,
    layoutSeed: LAYOUT_SEED,
    domains: domains.map((domain, index) => ({ ...domain, index })),
    nodes: graphNodes,
    edges: graphEdges,
    byId,
    hierarchy: {
      name: "企業客戶服務知識",
      children: domains.map((domain, index) => ({
        id: domain.id,
        name: domain.name,
        domain: index,
        children: graphNodes
          .filter(node => node.domainId === domain.id && node.type !== "domain")
          .map(node => ({ id: node.id, name: node.name, domain: index })),
      })),
    },
    counts: { nodes: graphNodes.length, edges: graphEdges.length },
  };
}

function buildSnapshot(snapshotVersion) {
  const isBase = snapshotVersion === "1.0";
  const nodes = isBase ? baseNodes : allNodes;
  const relations = isBase ? allRelations.slice(0, 432) : allRelations;
  const snapshotId = isBase ? "KS-RETAIL-SERVICE-1.0" : "KS-RETAIL-SERVICE-1.1";
  const knowledgeItems = buildKnowledgeItems(snapshotVersion, nodes, relations);
  const compiledRelations = buildRelations(snapshotVersion, relations);
  const allowedPaths = new Set(currentSourceVersions(snapshotVersion).map(version => version.path));
  const fragments = evidenceFragments.filter(fragment => allowedPaths.has(fragment.path));
  const graphProjection = buildGraphProjection(snapshotId, knowledgeItems, compiledRelations);
  return {
    snapshot: {
      schemaVersion: "1.0.0",
      projectId: "PROJECT-RETAIL-SERVICE-KNOWLEDGE",
      projectName: "連鎖零售企業客戶服務知識庫",
      snapshotId,
      version: snapshotVersion,
      status: "accepted",
      acceptedAt: isBase ? "2026-06-30T18:00:00+08:00" : "2026-08-03T18:00:00+08:00",
      compiledBy: {
        agent: "Codex",
        method: "repository_markdown_precompile",
        note: "由倉庫內不可變 Markdown 來源生成；與運行時模型編譯共用正式對象契約。",
      },
      sourceVersions: currentSourceVersions(snapshotVersion),
      knowledgeItems,
      relations: compiledRelations,
      evidenceFragments: fragments,
      suggestedQuestions: goldenQuestions.slice(0, 8).map(question => ({
        questionId: `SQ-${question.id.slice(2)}`,
        snapshotId,
        text: question.question,
        relatedKnowledgeIds: question.knowledgeSlugs.map(slug => knowledgeId(nodeBySlug[slug])).filter(Boolean),
      })),
      counts: {
        sourceVersions: currentSourceVersions(snapshotVersion).length,
        knowledgeItems: knowledgeItems.length,
        relations: compiledRelations.length,
        evidenceFragments: fragments.length,
      },
    },
    graphProjection,
  };
}

const baseBuild = buildSnapshot("1.0");
const updateBuild = buildSnapshot("1.1");

writeGenerated("preset/knowledge-snapshot-v1.0.json", json(baseBuild.snapshot));
writeGenerated("preset/knowledge-snapshot-v1.1.json", json(updateBuild.snapshot));
writeGenerated("preset/graph-projection-v1.0.json", json(baseBuild.graphProjection));
writeGenerated("preset/graph-projection-v1.1.json", json(updateBuild.graphProjection));
writeGenerated("preset/default.json", json({
  projectId: updateBuild.snapshot.projectId,
  snapshotId: updateBuild.snapshot.snapshotId,
  knowledgeSnapshot: "knowledge-snapshot-v1.1.json",
  graphProjection: "graph-projection-v1.1.json",
  sourceCorpus: "../corpus-manifest.json",
  note: "正式產品應通過統一快照導入入口加載；不得讓圖譜單獨讀取另一套節點或關係。",
}));

function wikiFrontmatter(item) {
  return `---\nknowledge_id: ${frontmatterValue(item.knowledgeId)}\ntitle: ${frontmatterValue(item.title)}\ntype: ${frontmatterValue(item.type)}\ndomain: ${frontmatterValue(item.domain)}\nsources: [${item.sourceIds.map(frontmatterValue).join(", ")}]\nsource_versions: [${item.sourceVersionIds.map(frontmatterValue).join(", ")}]\nupdated: ${frontmatterValue(item.updatedAt)}\nstatus: ${frontmatterValue(item.reviewStatus)}\n---`;
}

const latestItemById = Object.fromEntries(updateBuild.snapshot.knowledgeItems.map(item => [item.knowledgeId, item]));
const latestRelationsByItem = new Map(updateBuild.snapshot.knowledgeItems.map(item => [item.knowledgeId, []]));
for (const relation of updateBuild.snapshot.relations) {
  latestRelationsByItem.get(relation.sourceKnowledgeId).push({ relation, direction: "out" });
  latestRelationsByItem.get(relation.targetKnowledgeId).push({ relation, direction: "in" });
}

function relationWikiLine(entry) {
  const relation = entry.relation;
  const otherId = entry.direction === "out" ? relation.targetKnowledgeId : relation.sourceKnowledgeId;
  const other = latestItemById[otherId];
  const link = `[[${other.domain}/${other.slug}|${other.title}]]`;
  const label = relationLabels[relation.type];
  return entry.direction === "out"
    ? `- ${label} ${link}（${relation.relationId}，證據 ${relation.evidenceIds.length} 條）`
    : `- [${other.title}](../${other.domain}/${other.slug}.md) ${label}本知識（${relation.relationId}，證據 ${relation.evidenceIds.length} 條）`;
}

for (const item of updateBuild.snapshot.knowledgeItems) {
  const entries = latestRelationsByItem.get(item.knowledgeId)
    .sort((a, b) => a.relation.relationId.localeCompare(b.relation.relationId));
  const sourceLines = item.sourceIds.map(sourceId => {
    const versions = currentSourceVersions("1.1").filter(version => version.sourceId === sourceId);
    return `- ${sourceId}：${versions.map(version => version.sourceVersionId).join("、")}`;
  });
  const body = `${wikiFrontmatter(item)}\n\n# ${item.title}\n\n## 摘要\n\n${item.summary}\n\n## 核心說明\n\n本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 ${item.knowledgeId} 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 ${updateBuild.snapshot.snapshotId}。\n\n## 關係\n\n${entries.map(relationWikiLine).join("\n")}\n\n## 來源\n\n${sourceLines.join("\n")}\n\n## 使用說明\n\n知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。\n`;
  writeGenerated(`reference/wiki/${item.domain}/${item.slug}.md`, body);
}

const indexSections = domains.map(domain => {
  const items = updateBuild.snapshot.knowledgeItems.filter(item => item.domain === domain.id);
  return `## ${domain.name}\n\n${items.map(item => `- [${item.title}](${item.domain}/${item.slug}.md)：${item.summary}`).join("\n")}`;
});
writeGenerated("reference/wiki/index.md", `# 企業客戶服務知識索引\n\n本索引列出版本 1.1 的全部知識頁面。查詢或人工閱讀應先從領域和摘要定位目標頁面。\n\n${indexSections.join("\n\n")}\n`);
writeGenerated("reference/wiki/log.md", `# 編譯記錄\n\n## 2026-08-03 · 版本 1.1\n\n- 輸入：60 個基礎來源版本、6 個既有來源新版本和 6 個新增來源。\n- 輸出：150 個知識項、450 條已接受關係和 ${updateBuild.snapshot.evidenceFragments.length} 個證據片段。\n- 變更：取消、退貨、庫存鎖定、首次響應、知識審核和模型連接規則更新；新增 [同城即時配送](fulfillment/instant-delivery.md)、[門店缺貨轉單](catalog/store-order-transfer.md)、[支付回調積壓事故](quality/payment-callback-backlog.md)、[引用定位偏差事故](quality/citation-offset-incident.md)、[會員敏感信息](quality/member-sensitive-data.md) 與 [版本 1.1](project/release-1-1.md)。\n\n## 2026-06-30 · 版本 1.0\n\n- 輸入：60 個基礎來源版本。\n- 輸出：144 個知識項和 432 條已接受關係。\n- 原始來源保持只讀，知識頁、關係和圖譜投影全部從同一編譯結果生成。\n`);

const evaluatedQuestions = goldenQuestions.map(question => ({
  ...question,
  knowledgeIds: question.knowledgeSlugs.map(slug => knowledgeId(nodeBySlug[slug])).filter(Boolean),
  expectedSourceVersionIds: question.sourceIds.flatMap(sourceId =>
    currentSourceVersions("1.1").filter(version => version.sourceId === sourceId).map(version => version.sourceVersionId)
  ),
  usage: "evaluation_only_not_runtime_fixed_answer",
}));
writeGenerated("evaluation/golden-questions.json", json(evaluatedQuestions));
writeGenerated("evaluation/golden-questions.md", `# 標準問答集\n\n本文件用於檢索、引用和回答質量回歸。` +
  `不得在產品運行時根據問題文本直接返回這裡的預期摘要。\n\n` +
  evaluatedQuestions.map(question => `## ${question.id} · ${question.category}\n\n**問題**：${question.question}\n\n**預期要點**：${question.expectedSummary}\n\n**相關知識**：${question.knowledgeIds.length ? question.knowledgeIds.join("、") : "無；應返回證據不足"}\n\n**預期來源**：${question.expectedSourceVersionIds.length ? question.expectedSourceVersionIds.join("、") : "無"}\n`).join("\n"));

function topology(projection) {
  const degrees = projection.nodes.map(node => node.degree).sort((a, b) => a - b);
  const quantile = ratio => degrees[Math.floor((degrees.length - 1) * ratio)];
  const domainCounts = Object.fromEntries(domains.map(domain => [domain.id, projection.nodes.filter(node => node.domainId === domain.id).length]));
  const crossDomainEdges = projection.edges.filter(edge => projection.byId[edge.source].domainId !== projection.byId[edge.target].domainId).length;
  return {
    snapshotId: projection.snapshotId,
    nodes: projection.nodes.length,
    edges: projection.edges.length,
    averageDegree: Number((projection.edges.length * 2 / projection.nodes.length).toFixed(2)),
    degreeMedian: quantile(0.5),
    degreeP90: quantile(0.9),
    degreeMax: degrees.at(-1),
    hubs: projection.nodes.filter(node => node.hub).length,
    isolatedNodes: projection.nodes.filter(node => node.degree === 0).length,
    crossDomainEdges,
    crossDomainRatio: Number((crossDomainEdges / projection.edges.length).toFixed(3)),
    domainCounts,
  };
}

const topologyReport = {
  generatedAt: GENERATED_AT,
  base: topology(baseBuild.graphProjection),
  update: topology(updateBuild.graphProjection),
};
writeGenerated("evaluation/topology.json", json(topologyReport));

const manifestEntries = renderedSources.map(item => ({
  sourceId: item.source.id,
  sourceVersionId: sourceVersionId(item.source),
  version: item.source.version,
  layer: item.layer,
  domain: item.source.domain,
  title: item.source.title,
  path: item.relativePath,
  supersedes: item.source.supersedes || null,
  characters: item.content.length,
  bytes: Buffer.byteLength(item.content, "utf8"),
  sha256: sha256(item.content),
}));
const corpusManifest = {
  schemaVersion: "1.0.0",
  datasetId: "enterprise-customer-service",
  title: "連鎖零售企業客戶服務與知識運營項目資料集",
  generatedAt: GENERATED_AT,
  generatedBy: "Codex",
  sourcePolicy: "immutable_versioned_markdown",
  counts: {
    baseSourceVersions: baseSources.length,
    updateSourceVersions: updateSources.length,
    totalSourceVersions: manifestEntries.length,
    logicalSources: new Set(manifestEntries.map(entry => entry.sourceId)).size,
  },
  files: manifestEntries,
};
writeGenerated("corpus-manifest.json", json(corpusManifest));

writeGenerated("evaluation/build-report.md", `# 數據集生成報告\n\n- 生成時間：${GENERATED_AT}\n- 基礎來源版本：${baseSources.length}\n- 更新來源版本：${updateSources.length}\n- 基礎知識項 / 關係：${baseBuild.snapshot.counts.knowledgeItems} / ${baseBuild.snapshot.counts.relations}\n- 更新知識項 / 關係：${updateBuild.snapshot.counts.knowledgeItems} / ${updateBuild.snapshot.counts.relations}\n- 更新快照證據片段：${updateBuild.snapshot.counts.evidenceFragments}\n- 互鏈知識頁：${updateBuild.snapshot.counts.knowledgeItems}\n- 標準問題：${evaluatedQuestions.length}\n- 默認預置快照：${updateBuild.snapshot.snapshotId}\n\n所有生成結果都來自 raw/ 對應的 Markdown 事實與藍圖，不包含運行時固定答案分支。\n`);

console.log(JSON.stringify({
  generatedFiles: generatedFiles.length,
  sources: corpusManifest.counts,
  baseSnapshot: baseBuild.snapshot.counts,
  updateSnapshot: updateBuild.snapshot.counts,
  topology: topologyReport,
  questions: evaluatedQuestions.length,
}, null, 2));
