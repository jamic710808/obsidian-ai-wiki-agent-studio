import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpenText,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  GitFork,
  Link2,
  Network,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import type { Evidence, KnowledgeRelation } from "../../api/types";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState";
import { GovernanceDrawer } from "../../components/GovernanceDrawer";
import { MarkdownView } from "../../components/MarkdownView";
import { SidePanel } from "../../components/SidePanel";
import { StatusBadge } from "../../components/StatusBadge";
import { useUIStore } from "../../state/ui";

export function KnowledgePage() {
  const { knowledgeId } = useParams();
  const navigate = useNavigate();
  const [urlParams] = useSearchParams();
  const [search, setSearch] = useState(urlParams.get("query") ?? "");
  const [domain, setDomain] = useState("");
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<Evidence | null>(null);
  const [governanceOpen, setGovernanceOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const setGraphSelectedId = useUIStore((state) => state.setGraphSelectedId);

  const params = new URLSearchParams({ pageSize: "100" });
  if (search.trim()) params.set("query", search.trim());
  if (domain) params.set("domain", domain);
  const bootstrap = useQuery({ queryKey: ["bootstrap"], queryFn: api.bootstrap });
  const list = useQuery({ queryKey: ["knowledge", search, domain], queryFn: () => api.knowledge(params.toString()) });
  const effectiveId = knowledgeId ?? localSelectedId ?? list.data?.items[0]?.knowledgeId ?? null;
  const detail = useQuery({
    queryKey: ["knowledge-detail", effectiveId],
    queryFn: () => api.knowledgeDetail(effectiveId!),
    enabled: Boolean(effectiveId),
  });
  const evidenceDetail = useQuery({
    queryKey: ["evidence", selectedEvidence?.evidenceId],
    queryFn: () => api.evidence(selectedEvidence!.evidenceId),
    enabled: Boolean(selectedEvidence),
  });

  useEffect(() => {
    if (knowledgeId) setLocalSelectedId(knowledgeId);
  }, [knowledgeId]);

  const domains = useMemo(() => list.data?.domains ?? [], [list.data?.domains]);
  const domainById = useMemo(
    () => new Map(domains.map((item) => [item.id, item])),
    [domains],
  );
  const isWorkspaceEmpty = Boolean(list.data && !list.data.snapshotId);
  const relatedByType = useMemo(() => {
    const groups = new Map<string, KnowledgeRelation[]>();
    for (const relation of detail.data?.relations ?? []) {
      const current = groups.get(relation.type) ?? [];
      current.push(relation);
      groups.set(relation.type, current);
    }
    return Array.from(groups.entries());
  }, [detail.data?.relations]);

  const selectKnowledge = (id: string) => {
    setLocalSelectedId(id);
    navigate(`/knowledge/${encodeURIComponent(id)}`);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="knowledge-workspace">
      <aside className="knowledge-index">
        <header>
          <div><span className="eyebrow">知識頁面</span><h1>知識目錄</h1></div>
          <div className="knowledge-index__header-actions">
            <button
              className="icon-button"
              type="button"
              onClick={() => setGovernanceOpen(true)}
              title="知識庫體檢（Lint）與歷史快照回滾"
              aria-label="知識庫體檢與版本"
            >
              <ShieldCheck size={15} />
            </button>
            {bootstrap.data?.project.projectId && !isWorkspaceEmpty ? (
              <a
                className="icon-button"
                href={api.obsidianExportUrl(bootstrap.data.project.projectId, true)}
                download
                title="匯出目前工作區為 Obsidian Vault (.zip)"
                aria-label="匯出 Obsidian Vault"
              >
                <Download size={15} />
              </a>
            ) : null}
            <span>{list.data?.total ?? 0}</span>
          </div>
        </header>
        <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜尋知識標題或內容" /></label>
        <div className="filter-pills">
          <button className={!domain ? "is-active" : ""} onClick={() => setDomain("")} type="button">全部</button>
          {domains.map((item) => <button className={domain === item.id ? "is-active" : ""} key={item.id} onClick={() => setDomain(item.id)} type="button">{item.name}</button>)}
        </div>
        <div className="knowledge-index__list">
          {list.isLoading ? <LoadingState label="正在讀取知識目錄" /> : null}
          {list.isError ? <ErrorState message={list.error.message} onRetry={() => list.refetch()} /> : null}
          {isWorkspaceEmpty ? (
            <EmptyState
              icon={<BookOpenText />}
              title="此工作區尚未建立知識"
              description="先前往資料管理匯入原始檔案並確認發佈，即可在此瀏覽結構化知識頁面。"
              action={<Link className="button button--primary" to="/sources">前往資料管理</Link>}
            />
          ) : null}
          {!isWorkspaceEmpty && list.data?.items.length === 0 ? <EmptyState icon={<BookOpenText />} title="沒有匹配的知識" description="調整搜尋關鍵字或領域篩選。" /> : null}
          {list.data?.items.map((item) => (
            <button className={effectiveId === item.knowledgeId ? "is-active" : ""} key={item.knowledgeId} onClick={() => selectKnowledge(item.knowledgeId)} type="button">
              <i data-domain={item.domain} style={domainById.get(item.domain)?.color ? { color: domainById.get(item.domain)?.color } : undefined}><BookOpenText size={16} /></i>
              <span><strong>{item.title}</strong><small>{item.summary}</small><em>{domainById.get(item.domain)?.name ?? item.domain} · {typeName(item.type)}</em></span>
              <ChevronRight size={14} />
            </button>
          ))}
        </div>
      </aside>

      <main className="knowledge-reader">
        {detail.isLoading ? <LoadingState label="正在開啟知識頁面" /> : null}
        {detail.isError ? <ErrorState message={detail.error.message} onRetry={() => detail.refetch()} /> : null}
        {!effectiveId && !detail.isLoading ? (
          isWorkspaceEmpty ? (
            <EmptyState
              icon={<BookOpenText />}
              title="準備開始建立此工作區知識"
              description="匯入 Markdown、純文字或 PDF 檔案後，系統將自動編譯主題知識頁並建立原文證據回溯。"
              action={<Link className="button button--primary" to="/sources">匯入第一份資料</Link>}
            />
          ) : (
            <EmptyState icon={<BookOpenText />} title="選擇一條知識" description="從左側目錄開啟知識頁面，並檢視來源與關係。" />
          )
        ) : null}
        {detail.data ? (
          <>
            <header className="knowledge-reader__header">
              <div className="knowledge-reader__breadcrumb"><span>知識頁面</span><ChevronRight size={13} /><span>{domainById.get(detail.data.domain)?.name ?? detail.data.domain}</span></div>
              <div className="knowledge-reader__title"><div><span className="type-label">{typeName(detail.data.type)}</span><h2>{detail.data.title}</h2><p>{detail.data.summary}</p></div><div className="reader-actions"><button className="icon-button" onClick={copyLink} type="button" title="複製頁面連結">{copied ? <Check size={17} /> : <Link2 size={17} />}</button><button className="button button--secondary" type="button" onClick={() => { setGraphSelectedId(detail.data.knowledgeId); navigate("/graph"); }}><GitFork size={15} />在圖譜中檢視</button></div></div>
              <div className="knowledge-reader__meta"><StatusBadge status={detail.data.reviewStatus} /><span>{detail.data.sourceCount} 個來源</span><span>{detail.data.relations.length} 條關係</span><span>更新於 {formatDate(detail.data.updatedAt)}</span></div>
            </header>

            <div className="knowledge-reader__layout">
              <article className="knowledge-article"><MarkdownView content={detail.data.markdown} /></article>
              <aside className="knowledge-context">
                <section>
                  <header><div><FileText size={16} /><strong>來源依據</strong></div><span>{detail.data.evidence.length}</span></header>
                  <div className="evidence-list">
                    {detail.data.evidence.map((evidence, index) => (
                      <button key={evidence.evidenceId} type="button" onClick={() => setSelectedEvidence({ ...evidence, index: index + 1 } as Evidence)}>
                        <span>[{index + 1}]</span><div><strong>{evidence.sourceTitle}</strong><p>{evidence.quote}</p></div><ChevronRight size={14} />
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <header><div><Network size={16} /><strong>關聯知識</strong></div><span>{detail.data.relations.length}</span></header>
                  <div className="relation-groups">
                    {relatedByType.map(([relationType, relations]) => <div key={relationType}><span>{relationType}</span>{relations.map((relation) => relation.relatedKnowledge ? <button key={relation.relationId} onClick={() => selectKnowledge(relation.relatedKnowledge!.knowledgeId)} type="button"><i data-domain={relation.relatedKnowledge.domain} /><div><strong>{relation.relatedKnowledge.title}</strong><small>{relation.directed ? "有向關係" : "雙向關係"} · {relation.evidenceIds.length} 個依據</small></div><ArrowRight size={13} /></button> : null)}</div>)}
                  </div>
                </section>
              </aside>
            </div>
          </>
        ) : null}
      </main>

      <SidePanel open={Boolean(selectedEvidence)} onOpenChange={(open) => { if (!open) setSelectedEvidence(null); }} title="來源證據" description={selectedEvidence?.sourceTitle} wide>
        {evidenceDetail.isLoading ? <LoadingState label="正在定位原始資料" /> : null}
        {evidenceDetail.isError ? <ErrorState message={evidenceDetail.error.message} onRetry={() => evidenceDetail.refetch()} /> : null}
        {evidenceDetail.data ? (
          <div className="evidence-detail">
            <div className="source-meta-strip"><StatusBadge status={evidenceDetail.data.accessible ? "ready" : "failed"} label={evidenceDetail.data.accessible ? "原文可存取" : "原文無法存取"} /><span>{evidenceDetail.data.sourceVersionId}</span><span>字元 {evidenceDetail.data.charStart}–{evidenceDetail.data.charEnd}</span></div>
            <section><span className="eyebrow">引用內容</span><blockquote>{evidenceDetail.data.quote}</blockquote></section>
            {evidenceDetail.data.context ? <section><span className="eyebrow">原文上下文</span><ContextExcerpt evidence={evidenceDetail.data} /></section> : null}
            <Link className="button button--primary button--full" to={`/sources?source=${encodeURIComponent(evidenceDetail.data.sourceId)}&version=${encodeURIComponent(evidenceDetail.data.sourceVersionId)}`}><FileText size={15} />開啟完整原始資料</Link>
          </div>
        ) : null}
      </SidePanel>
      <GovernanceDrawer
        open={governanceOpen}
        onOpenChange={setGovernanceOpen}
        onSelectKnowledge={selectKnowledge}
      />
    </div>
  );
}

function ContextExcerpt({ evidence }: { evidence: Evidence }) {
  const start = evidence.matchStart ?? 0;
  const end = evidence.matchEnd ?? start;
  const context = evidence.context ?? "";
  return <pre className="context-excerpt">{context.slice(0, start)}<mark>{context.slice(start, end)}</mark>{context.slice(end)}</pre>;
}

function typeName(type: string) { return ({ concept: "概念", process: "流程", workflow: "流程", rule: "規則", standard: "規範", system: "系統", role: "角色", domain: "領域", interface: "介面", metric: "指標", entity: "實體", reference: "參考", synthesis: "問答沉澱" } as Record<string, string>)[type] ?? type; }
function formatDate(value: string) { return new Intl.DateTimeFormat("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)); }
