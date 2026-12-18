import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileCheck2,
  FileText,
  FolderOpen,
  Globe,
  History,
  LoaderCircle,
  RefreshCw,
  Search,
  UploadCloud,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, subscribeToEvents } from "../../api/client";
import type { CompileRun } from "../../api/types";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState";
import { MarkdownView } from "../../components/MarkdownView";
import { PageHeader } from "../../components/PageHeader";
import { SidePanel } from "../../components/SidePanel";
import { StatusBadge } from "../../components/StatusBadge";

type SourceTab = "library" | "active" | "history";

const activeStatuses = new Set(["queued", "running", "publishing", "awaiting_review"]);
const stageOrder = [
  "validating",
  "importing",
  "extracting",
  "compiling",
  "relating",
  "validating_result",
  "awaiting_review",
  "publishing",
  "completed",
];
const stageLabel: Record<string, string> = {
  validating: "驗證資料",
  importing: "寫入版本",
  extracting: "讀取證據",
  compiling: "生成知識",
  relating: "建立關係",
  validating_result: "驗證結果",
  awaiting_review: "等待確認",
  publishing: "發佈知識版本",
  completed: "處理完成",
  failed: "處理未完成",
};

export function SourcesPage() {
  const queryClient = useQueryClient();
  const [urlParams] = useSearchParams();
  const [tab, setTab] = useState<SourceTab>("library");
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [importMode, setImportMode] = useState<"file" | "url">("file");
  const [urlInput, setUrlInput] = useState("");
  const [urlTitle, setUrlTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [importResult, setImportResult] = useState<Awaited<ReturnType<typeof api.importSources>> | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(urlParams.get("source"));
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(urlParams.get("version"));
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const sourceParams = new URLSearchParams({ pageSize: "100" });
  if (search.trim()) sourceParams.set("query", search.trim());
  const sources = useQuery({
    queryKey: ["sources", search],
    queryFn: () => api.sources(sourceParams.toString()),
  });
  const runs = useQuery({ queryKey: ["compile-runs"], queryFn: () => api.compileRuns() });
  const selectedSource = useQuery({
    queryKey: ["source", selectedSourceId],
    queryFn: () => api.source(selectedSourceId!),
    enabled: Boolean(selectedSourceId),
  });
  const effectiveVersionId = selectedVersionId ?? selectedSource.data?.currentVersionId ?? null;
  const sourceContent = useQuery({
    queryKey: ["source-content", effectiveVersionId],
    queryFn: () => api.sourceContent(effectiveVersionId!),
    enabled: Boolean(effectiveVersionId),
  });
  const activeRun = useQuery({
    queryKey: ["compile-run", activeRunId],
    queryFn: () => api.compileRun(activeRunId!),
    enabled: Boolean(activeRunId),
    refetchInterval: (query) => {
      const status = (query.state.data as CompileRun | undefined)?.status;
      return status && activeStatuses.has(status) ? 1500 : false;
    },
  });
  const review = useQuery({
    queryKey: ["compile-review", activeRunId],
    queryFn: () => api.compileReview(activeRunId!),
    enabled: Boolean(activeRunId && activeRun.data?.status === "awaiting_review"),
  });

  useEffect(() => {
    if (!activeRunId) return;
    const close = subscribeToEvents(
      `/compile-runs/${activeRunId}/events`,
      ["compile", "error"],
      () => {
        queryClient.invalidateQueries({ queryKey: ["compile-run", activeRunId] });
        queryClient.invalidateQueries({ queryKey: ["compile-runs"] });
        queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      },
      () => void api.compileRun(activeRunId).then((run) => {
        queryClient.setQueryData(["compile-run", activeRunId], run);
      }).catch(() => undefined),
    );
    return close;
  }, [activeRunId, queryClient]);

  const importMutation = useMutation({
    mutationFn: () => api.importSources(files),
    onSuccess: (result) => {
      setImportResult(result);
      if (result.runId) {
        setActiveRunId(result.runId);
        setUploadOpen(false);
        setTab("active");
      }
      queryClient.invalidateQueries({ queryKey: ["sources"] });
      queryClient.invalidateQueries({ queryKey: ["compile-runs"] });
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    },
  });
  const importUrlMutation = useMutation({
    mutationFn: () =>
      api.importSourceUrl({
        url: urlInput.trim(),
        title: urlTitle.trim() || undefined,
      }),
    onSuccess: (result) => {
      setImportResult(result);
      if (result.runId) {
        setActiveRunId(result.runId);
        setUploadOpen(false);
        setUrlInput("");
        setUrlTitle("");
        setTab("active");
      }
      queryClient.invalidateQueries({ queryKey: ["sources"] });
      queryClient.invalidateQueries({ queryKey: ["compile-runs"] });
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    },
  });
  const acceptMutation = useMutation({
    mutationFn: (runId: string) => api.acceptCompile(runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compile-run", activeRunId] });
      queryClient.invalidateQueries({ queryKey: ["compile-runs"] });
      queryClient.invalidateQueries({ queryKey: ["sources"] });
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      queryClient.invalidateQueries({ queryKey: ["graph"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
    },
  });
  const retryMutation = useMutation({
    mutationFn: (runId: string) => api.retryCompile(runId),
    onSuccess: (run) => {
      setActiveRunId(run.runId);
      setTab("active");
      queryClient.invalidateQueries({ queryKey: ["compile-runs"] });
    },
  });

  const allRuns = runs.data?.items ?? [];
  const activeItems = allRuns.filter((run) => activeStatuses.has(run.status));
  const historyItems = allRuns.filter((run) => !activeStatuses.has(run.status));
  const displayedRuns = tab === "active" ? activeItems : historyItems;
  const currentRun = activeRun.data ?? allRuns.find((run) => run.runId === activeRunId);
  const runPanelOpen = Boolean(activeRunId);

  const fileSummary = useMemo(() => ({
    total: files.length,
    bytes: files.reduce((total, file) => total + file.size, 0),
    unsupported: files.filter((file) => !/\.(md|markdown|txt|pdf|docx|csv)$/i.test(file.name)).length,
  }), [files]);

  const handleImportUrlSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!urlInput.trim() || importUrlMutation.isPending) return;
    importUrlMutation.mutate();
  };

  const addFiles = (incoming: FileList | File[]) => {
    const next = Array.from(incoming);
    setFiles((current) => {
      const bySignature = new Map(current.map((file) => [`${file.name}:${file.size}:${file.lastModified}`, file]));
      next.forEach((file) => bySignature.set(`${file.name}:${file.size}:${file.lastModified}`, file));
      return Array.from(bySignature.values());
    });
    setImportResult(null);
  };

  return (
    <div className="page page--sources">
      <PageHeader
        eyebrow="資料管理"
        title="資料與知識生成"
        description="管理原始資料版本，查看每次知識生成的真實處理進度，並在確認後發佈新的知識版本。"
        actions={<button className="button button--primary" type="button" onClick={() => setUploadOpen(true)}><UploadCloud size={16} />匯入資料</button>}
      />

      <div className="metric-row">
        <Metric icon={<FolderOpen size={18} />} label="已入庫資料" value={sources.data?.total ?? 0} />
        <Metric icon={<LoaderCircle size={18} />} label="進行中任務" value={activeItems.filter((run) => run.status !== "awaiting_review").length} tone="blue" />
        <Metric icon={<Clock3 size={18} />} label="等待確認" value={activeItems.filter((run) => run.status === "awaiting_review").length} tone="amber" />
        <Metric icon={<CheckCircle2 size={18} />} label="已完成任務" value={historyItems.filter((run) => run.status === "completed").length} tone="green" />
      </div>

      <div className="segmented-tabs" role="tablist" aria-label="資料管理視圖">
        <button className={tab === "library" ? "is-active" : ""} onClick={() => setTab("library")} type="button"><FileText size={15} />已入庫資料 <span>{sources.data?.total ?? 0}</span></button>
        <button className={tab === "active" ? "is-active" : ""} onClick={() => setTab("active")} type="button"><LoaderCircle size={15} />處理任務 <span>{activeItems.length}</span></button>
        <button className={tab === "history" ? "is-active" : ""} onClick={() => setTab("history")} type="button"><History size={15} />處理紀錄 <span>{historyItems.length}</span></button>
      </div>

      {tab === "library" ? (
        <section className="content-card source-library">
          <div className="table-toolbar">
            <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜尋資料名稱或檔案名稱" /></label>
            <span>原始資料以唯讀版本保留</span>
          </div>
          {sources.isLoading ? <LoadingState label="正在讀取資料" /> : null}
          {sources.isError ? <ErrorState message={sources.error.message} onRetry={() => sources.refetch()} /> : null}
          {sources.data?.items.length === 0 ? <EmptyState icon={<FileText />} title="沒有找到資料" description="調整搜尋關鍵字，或匯入新的 Markdown、純文字或 PDF 資料。" /> : null}
          {sources.data?.items.length ? (
            <div className="data-table" role="table">
              <div className="data-table__head" role="row"><span>資料</span><span>領域</span><span>版本</span><span>關聯知識</span><span>狀態</span><span>更新時間</span><span /></div>
              {sources.data.items.map((source) => (
                <button className="data-table__row" key={source.sourceId} type="button" onClick={() => { setSelectedSourceId(source.sourceId); setSelectedVersionId(source.currentVersionId); }}>
                  <span className="source-cell"><i><FileText size={17} /></i><span><strong>{source.title}</strong><small>{source.filename}</small></span></span>
                  <span>{domainName(source.domain)}</span>
                  <span>{source.versionCount} 個版本</span>
                  <span>{source.knowledgeCount} 條</span>
                  <span><StatusBadge status={source.status} /></span>
                  <span>{formatDate(source.updatedAt)}</span>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="run-list">
          {runs.isLoading ? <LoadingState label="正在讀取處理任務" /> : null}
          {runs.isError ? <ErrorState message={runs.error.message} onRetry={() => runs.refetch()} /> : null}
          {!runs.isLoading && displayedRuns.length === 0 ? (
            <EmptyState
              icon={tab === "active" ? <LoaderCircle /> : <History />}
              title={tab === "active" ? "目前沒有進行中的任務" : "目前沒有處理紀錄"}
              description={tab === "active" ? "匯入資料後，知識生成狀態會即時顯示在這裡。" : "已完成、未完成與中斷的處理任務會保留在這裡。"}
            />
          ) : null}
          {displayedRuns.map((run) => <RunCard key={run.runId} run={run} onOpen={() => setActiveRunId(run.runId)} onRetry={() => retryMutation.mutate(run.runId)} />)}
        </section>
      )}

      <SidePanel open={uploadOpen} onOpenChange={(open) => { setUploadOpen(open); if (!open) { setImportResult(null); importMutation.reset(); importUrlMutation.reset(); } }} title="匯入資料" description="支援 Markdown、純文字、PDF、Word (.docx)、CSV 表格與公開網頁 URL 擷取，單檔不超過 50 MB。" wide>
        <div className="governance-tabs" role="tablist" aria-label="資料匯入方式">
          <button type="button" className={importMode === "file" ? "is-active" : ""} onClick={() => { setImportMode("file"); setImportResult(null); }}>
            <UploadCloud size={15} />本機檔案上傳
          </button>
          <button type="button" className={importMode === "url" ? "is-active" : ""} onClick={() => { setImportMode("url"); setImportResult(null); }}>
            <Globe size={15} />網頁 URL 擷取
          </button>
        </div>

        {importMode === "file" ? (
          <>
            <div
              className={`upload-dropzone${dragging ? " is-dragging" : ""}`}
              onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
            >
              <UploadCloud size={30} />
              <strong>將資料拖到這裡</strong>
              <span>支援 .md、.txt、.pdf、.docx、.csv</span>
              <button className="button button--secondary" type="button" onClick={() => fileInput.current?.click()}>選擇檔案</button>
              <input ref={fileInput} hidden multiple type="file" accept=".md,.markdown,.txt,.pdf,.docx,.csv,text/markdown,text/plain,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => event.target.files && addFiles(event.target.files)} />
            </div>
            {files.length ? (
              <div className="upload-files">
                <header><strong>待匯入資料</strong><span>{fileSummary.total} 個檔案 · {formatBytes(fileSummary.bytes)}</span></header>
                {files.map((file) => {
                  const supported = /\.(md|markdown|txt|pdf|docx|csv)$/i.test(file.name);
                  return <div key={`${file.name}:${file.lastModified}`}><FileText size={16} /><span><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></span>{supported ? <FileCheck2 className="success-icon" size={17} /> : <AlertTriangle className="error-icon" size={17} />}<button type="button" onClick={() => setFiles((current) => current.filter((item) => item !== file))}>移除</button></div>;
                })}
              </div>
            ) : null}
            {importResult ? <ImportResult result={importResult} /> : null}
            {importMutation.isError ? <div className="inline-notice inline-notice--error"><AlertTriangle size={17} /><div><strong>資料未能匯入</strong><span>{importMutation.error.message}</span></div></div> : null}
            <div className="panel-actions">
              <button className="button button--secondary" type="button" onClick={() => setUploadOpen(false)}>取消</button>
              <button className="button button--primary" type="button" disabled={!files.length || fileSummary.unsupported > 0 || importMutation.isPending} onClick={() => importMutation.mutate()}>{importMutation.isPending ? <LoaderCircle className="spin" size={16} /> : <UploadCloud size={16} />}匯入並生成知識</button>
            </div>
          </>
        ) : (
          <form className="url-import-form" onSubmit={handleImportUrlSubmit}>
            <label className="form-field">
              <span>公開網頁網址（http / https）</span>
              <input
                type="url"
                value={urlInput}
                onChange={(event) => setUrlInput(event.target.value)}
                placeholder="https://example.com/article"
                required
              />
            </label>
            <label className="form-field">
              <span>自訂原件標題（選填，預設自動擷取網頁標題）</span>
              <input
                type="text"
                value={urlTitle}
                onChange={(event) => setUrlTitle(event.target.value)}
                placeholder="留空將自動使用網頁標題"
                maxLength={240}
              />
            </label>
            <p className="url-import-hint">
              系統僅擷取公開可存取網頁，自動轉為唯讀 Markdown 原件並內建 SSRF 防護（阻擋本機與內網位址）。
            </p>
            {importResult ? <ImportResult result={importResult} /> : null}
            {importUrlMutation.isError ? (
              <div className="inline-notice inline-notice--error">
                <AlertTriangle size={17} />
                <div>
                  <strong>網頁擷取失敗</strong>
                  <span>{importUrlMutation.error.message}</span>
                </div>
              </div>
            ) : null}
            <div className="panel-actions">
              <button className="button button--secondary" type="button" onClick={() => setUploadOpen(false)}>取消</button>
              <button
                className="button button--primary"
                type="button"
                disabled={!urlInput.trim() || importUrlMutation.isPending}
                onClick={() => handleImportUrlSubmit()}
              >
                {importUrlMutation.isPending ? <LoaderCircle className="spin" size={16} /> : <Globe size={16} />}
                擷取並生成知識
              </button>
            </div>
          </form>
        )}
      </SidePanel>

      <SidePanel open={Boolean(selectedSourceId)} onOpenChange={(open) => { if (!open) { setSelectedSourceId(null); setSelectedVersionId(null); } }} title={selectedSource.data?.title ?? "資料內容"} description={selectedSource.data?.filename} wide>
        {selectedSource.isLoading || sourceContent.isLoading ? <LoadingState label="正在讀取資料版本" /> : null}
        {selectedSource.isError ? <ErrorState message={selectedSource.error.message} onRetry={() => selectedSource.refetch()} /> : null}
        {selectedSource.data ? (
          <>
            <div className="source-meta-strip">
              <StatusBadge status={selectedSource.data.status} />
              <span>{domainName(selectedSource.data.domain)}</span>
              <span>{selectedSource.data.knowledgeCount} 條關聯知識</span>
              <span>{formatBytes(sourceContent.data?.sizeBytes ?? 0)}</span>
            </div>
            <div className="version-switcher">
              <span>資料版本</span>
              <div>{selectedSource.data.versions.map((version) => <button className={effectiveVersionId === version.sourceVersionId ? "is-active" : ""} key={version.sourceVersionId} onClick={() => setSelectedVersionId(version.sourceVersionId)} type="button">v{version.version}</button>)}</div>
            </div>
            {sourceContent.data?.content ? <article className="document-reader"><div className="document-reader__notice"><FileCheck2 size={15} />原始資料 · 唯讀</div><MarkdownView content={sourceContent.data.content} /></article> : null}
          </>
        ) : null}
      </SidePanel>

      <SidePanel open={runPanelOpen} onOpenChange={(open) => { if (!open) setActiveRunId(null); }} title="知識生成任務" description={currentRun?.runId} wide>
        {activeRun.isLoading ? <LoadingState label="正在讀取任務狀態" /> : null}
        {currentRun ? (
          <div className="run-detail">
            <div className="run-detail__summary"><StatusBadge status={currentRun.superseded ? "superseded" : currentRun.status} /><span>{formatDateTime(currentRun.updatedAt)}</span></div>
            <CompileTimeline run={currentRun} />
            <div className="run-count-grid">
              <Count label="已讀取資料" value={currentRun.counts.sourcesRead ?? 0} />
              <Count label="證據片段" value={currentRun.counts.evidenceFragments ?? 0} />
              <Count label="新增知識" value={currentRun.counts.knowledgeAdded ?? 0} />
              <Count label="更新知識" value={currentRun.counts.knowledgeUpdated ?? 0} />
              <Count label="有效關係" value={currentRun.counts.relationsValid ?? 0} />
              <Count label="需要注意" value={currentRun.counts.warnings ?? 0} />
            </div>
            {currentRun.error ? <div className="inline-notice inline-notice--error"><AlertTriangle size={17} /><div><strong>任務未完成</strong><span>{currentRun.error.message}</span></div></div> : null}
            {currentRun.issues.length ? <div className="issue-list"><strong>處理說明</strong>{currentRun.issues.map((issue, index) => <div key={`${issue.code}-${index}`}><AlertTriangle size={14} /><span>{issue.message}</span></div>)}</div> : null}
            {currentRun.status === "awaiting_review" ? (
              <section className="review-summary">
                <header><div><span className="eyebrow">輕量審核</span><h3>確認本次知識變更</h3></div><StatusBadge status="awaiting_review" /></header>
                {review.isLoading ? <LoadingState label="正在整理審核摘要" /> : null}
                {review.data ? (
                  <>
                    <div className="review-numbers"><Count label="新增" value={review.data.summary.added ?? 0} /><Count label="更新" value={review.data.summary.updated ?? 0} /><Count label="關係" value={review.data.summary.relations ?? 0} /><Count label="警告" value={review.data.summary.warnings ?? 0} /></div>
                    <div className="review-items">{review.data.knowledgeItems.slice(0, 8).map((item, index) => <div key={String(item.knowledgeId ?? index)}><FileText size={15} /><span><strong>{String(item.title ?? "未命名知識")}</strong><small>{String(item.summary ?? "")}</small></span><StatusBadge status="accepted" label={item.changeType === "updated" ? "更新" : "新增"} /></div>)}</div>
                    <p>確認後將生成新的知識版本；知識頁面、圖譜和後續問答會同步使用該版本。</p>
                    <button className="button button--primary button--full" type="button" disabled={acceptMutation.isPending} onClick={() => acceptMutation.mutate(currentRun.runId)}>{acceptMutation.isPending ? <LoaderCircle className="spin" size={16} /> : <CheckCircle2 size={16} />}確認並發佈知識版本</button>
                  </>
                ) : null}
              </section>
            ) : null}
            {currentRun.superseded ? (
              <div className="inline-notice inline-notice--warning">
                <CheckCircle2 size={17} />
                <div><strong>此失敗紀錄已由後續任務完成</strong><span>同一批資料版本已在較新的編譯任務中發佈，無須再次重新處理。</span></div>
              </div>
            ) : null}
            {currentRun.canRetry !== false && !currentRun.superseded && ["failed", "interrupted"].includes(currentRun.status) ? <button className="button button--primary button--full" type="button" disabled={retryMutation.isPending} onClick={() => retryMutation.mutate(currentRun.runId)}><RefreshCw size={16} />重新處理</button> : null}
          </div>
        ) : null}
      </SidePanel>
    </div>
  );
}

function Metric({ icon, label, value, tone = "default" }: { icon: React.ReactNode; label: string; value: number; tone?: string }) {
  return <div className={`metric-card metric-card--${tone}`}><i>{icon}</i><div><strong>{value}</strong><span>{label}</span></div></div>;
}

function resolveRunStageIndex(run: CompileRun): number {
  const direct = stageOrder.indexOf(run.stage);
  if (direct >= 0) return direct;
  if (run.publishedSnapshotId) return stageOrder.indexOf("publishing");
  if ((run.counts.knowledgeCandidates ?? 0) > 0) return stageOrder.indexOf("validating_result");
  if ((run.counts.sourcesRead ?? 0) > 0 || (run.counts.evidenceFragments ?? 0) > 0) {
    return stageOrder.indexOf("compiling");
  }
  if ((run.counts.filesAccepted ?? 0) > 0) return stageOrder.indexOf("extracting");
  return 0;
}

function RunCard({ run, onOpen, onRetry }: { run: CompileRun; onOpen: () => void; onRetry: () => void }) {
  const progressIndex = resolveRunStageIndex(run);
  const progress = Math.min(100, Math.round((progressIndex / (stageOrder.length - 1)) * 100));
  const showRetry = run.canRetry !== false && !run.superseded && ["failed", "interrupted"].includes(run.status);
  return <article className="run-card"><div className="run-card__icon">{activeStatuses.has(run.status) ? <LoaderCircle className={run.status !== "awaiting_review" ? "spin" : ""} size={20} /> : run.status === "completed" || run.superseded ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}</div><div className="run-card__main"><header><div><strong>{run.superseded ? "歷史紀錄（已由後續完成）" : stageLabel[run.stage] ?? "知識生成任務"}</strong><span>{run.sourceVersionIds.length} 個資料版本 · {formatDateTime(run.createdAt)}</span></div><StatusBadge status={run.superseded ? "superseded" : run.status} /></header><div className="run-progress"><i style={{ width: `${run.status === "failed" ? Math.max(progress, 12) : progress}%` }} /></div><div className="run-card__stats"><span>{run.counts.evidenceFragments ?? 0} 個證據片段</span><span>{(run.counts.knowledgeAdded ?? 0) + (run.counts.knowledgeUpdated ?? 0)} 條知識變更</span><span>{run.counts.relationsValid ?? 0} 條關係</span></div></div><div className="run-card__actions">{showRetry ? <button className="button button--ghost" onClick={(event) => { event.stopPropagation(); onRetry(); }} type="button"><RefreshCw size={14} />重新處理</button> : null}<button className="button button--secondary" onClick={onOpen} type="button">檢視詳情 <ChevronRight size={14} /></button></div></article>;
}

function CompileTimeline({ run }: { run: CompileRun }) {
  const isStopped = run.status === "failed" || run.status === "interrupted";
  const currentIndex = resolveRunStageIndex(run);
  return (
    <ol className="compile-timeline">
      {stageOrder.slice(0, -1).map((stage, index) => {
        const done = run.status === "completed" || index < currentIndex;
        const failedHere = isStopped && index === currentIndex;
        const current = !isStopped && index === currentIndex && run.status !== "completed";
        return (
          <li
            key={stage}
            className={`${done ? "is-done" : ""}${failedHere ? " is-failed" : ""}${current ? " is-current" : ""}`}
          >
            <i>
              {done ? (
                <CheckCircle2 size={14} />
              ) : failedHere ? (
                <AlertTriangle size={14} />
              ) : current ? (
                <LoaderCircle className={run.status === "awaiting_review" ? "" : "spin"} size={14} />
              ) : (
                <span />
              )}
            </i>
            <div>
              <strong>{stageLabel[stage]}</strong>
              {failedHere ? (
                <small>{run.status === "interrupted" ? "任務已中斷" : "此階段未完成"}</small>
              ) : current ? (
                <small>
                  {run.status === "awaiting_review" ? "請確認本次知識變更" : "正在處理目前階段"}
                </small>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Count({ label, value }: { label: string; value: number }) { return <div><strong>{value}</strong><span>{label}</span></div>; }

function ImportResult({ result }: { result: Awaited<ReturnType<typeof api.importSources>> }) {
  return <div className="import-result"><strong>匯入結果</strong>{result.items.map((item) => <div key={item.filename}><StatusBadge status={item.status === "imported" ? "ready" : item.status === "duplicate" ? "accepted" : "failed"} label={item.status === "imported" ? "已接收" : item.status === "duplicate" ? "內容已存在" : "未匯入"} /><span><b>{item.filename}</b><small>{item.message}</small></span></div>)}</div>;
}

function domainName(domain: string) {
  return (
    {
      project: "專案與角色",
      catalog: "商品與庫存",
      order: "訂單與支付",
      fulfillment: "履約與售後",
      service: "客戶服務",
      knowledge: "知識與模型",
      system: "系統與介面",
      quality: "品質、安全與營運",
      concept: "核心概念",
      process: "流程與 SOP",
      architecture: "系統架構",
      guide: "實戰指南",
      case: "案例與復盤",
      research: "研究與觀點",
      tooling: "工具與資源",
      other: "其他與參考",
    } as Record<string, string>
  )[domain] ?? domain;
}
function formatBytes(bytes: number) { if (!bytes) return "0 B"; const units = ["B", "KB", "MB", "GB"]; const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1); return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`; }
function formatDate(value: string) { return new Intl.DateTimeFormat("zh-TW", { month: "2-digit", day: "2-digit", year: "numeric" }).format(new Date(value)); }
function formatDateTime(value: string) { return new Intl.DateTimeFormat("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
