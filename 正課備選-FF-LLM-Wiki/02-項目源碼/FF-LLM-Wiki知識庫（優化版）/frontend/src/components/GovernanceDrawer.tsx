import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitCompare,
  History,
  Info,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { LintIssue } from "../api/types";
import { ErrorState, LoadingState } from "./AsyncState";
import { SidePanel } from "./SidePanel";

type GovernanceTab = "lint" | "snapshots";

const CATEGORY_LABELS: Record<string, string> = {
  missing_evidence: "缺失證據",
  broken_relation: "關係斷鏈",
  orphan_knowledge: "孤兒知識頁",
  stale_source_version: "原件版本漂移",
  near_duplicate_title: "近似重複標題",
  uncompiled_source: "未納編原件",
};

export function GovernanceDrawer({
  open,
  onOpenChange,
  onSelectKnowledge,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectKnowledge?: (knowledgeId: string) => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState<GovernanceTab>("lint");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [fromSnapshotId, setFromSnapshotId] = useState<string>("");
  const [toSnapshotId, setToSnapshotId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  const lint = useQuery({
    queryKey: ["governance-lint"],
    queryFn: () => api.governanceLint(),
    enabled: open && tab === "lint",
  });

  const snapshots = useQuery({
    queryKey: ["governance-snapshots"],
    queryFn: () => api.governanceSnapshots(),
    enabled: open && tab === "snapshots",
  });

  // 自動為快照對比預設「前一版 → 目前最新」
  useEffect(() => {
    const items = snapshots.data?.items ?? [];
    if (items.length >= 2) {
      setToSnapshotId((prev) => (prev && items.some((i) => i.snapshotId === prev) ? prev : items[0].snapshotId));
      setFromSnapshotId((prev) => (prev && items.some((i) => i.snapshotId === prev) ? prev : items[1].snapshotId));
    } else if (items.length === 1) {
      setToSnapshotId(items[0].snapshotId);
      setFromSnapshotId(items[0].snapshotId);
    } else {
      setToSnapshotId("");
      setFromSnapshotId("");
    }
  }, [snapshots.data?.items]);

  const diffEnabled = Boolean(
    open && tab === "snapshots" && fromSnapshotId && toSnapshotId && fromSnapshotId !== toSnapshotId,
  );
  const diff = useQuery({
    queryKey: ["governance-diff", fromSnapshotId, toSnapshotId],
    queryFn: () => api.governanceSnapshotDiff(fromSnapshotId, toSnapshotId),
    enabled: diffEnabled,
  });

  const contradictionMutation = useMutation({
    mutationFn: () => api.governanceContradictions(10),
  });

  const rollbackMutation = useMutation({
    mutationFn: (snapshotId: string) => api.rollbackSnapshot(snapshotId),
    onSuccess: (res) => {
      // 保留設定與 bootstrap，僅同步刷新知識與圖譜檢索快取
      queryClient.setQueryData(["bootstrap"], res.bootstrap);
      queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge-detail"] });
      queryClient.invalidateQueries({ queryKey: ["graph"] });
      queryClient.invalidateQueries({ queryKey: ["sources"] });
      queryClient.invalidateQueries({ queryKey: ["suggested-questions"] });
      queryClient.invalidateQueries({ queryKey: ["governance-snapshots"] });
      queryClient.invalidateQueries({ queryKey: ["governance-lint"] });
      setNotice(`已無損切換至快照版本 v${res.snapshot.version}，檢索索引與圖譜已同步更新。`);
    },
  });

  const filteredIssues = useMemo(() => {
    const issues = lint.data?.issues ?? [];
    if (categoryFilter === "all") return issues;
    return issues.filter((item) => item.category === categoryFilter);
  }, [lint.data?.issues, categoryFilter]);

  const handleOpenIssue = (issue: LintIssue) => {
    if (issue.objectType === "knowledge") {
      onOpenChange(false);
      if (onSelectKnowledge) {
        onSelectKnowledge(issue.objectId);
      } else {
        navigate(`/knowledge/${encodeURIComponent(issue.objectId)}`);
      }
      return;
    }
    if (issue.objectType === "source") {
      onOpenChange(false);
      navigate(`/sources?source=${encodeURIComponent(issue.objectId)}`);
    }
  };

  const scoreTone = (score: number) => {
    if (score >= 85) return "good";
    if (score >= 60) return "warn";
    return "bad";
  };

  return (
    <SidePanel
      open={open}
      onOpenChange={(next) => {
        if (!next) setNotice(null);
        onOpenChange(next);
      }}
      title="知識庫體檢與版本"
      description="持續巡檢知識完整度、跨頁矛盾，並隨時對比與回滾歷史知識快照。"
      wide
    >
      <div className="governance-tabs" role="tablist" aria-label="治理功能分頁">
        <button
          type="button"
          className={tab === "lint" ? "is-active" : ""}
          onClick={() => setTab("lint")}
        >
          <ShieldCheck size={15} />
          健康體檢（Lint）
        </button>
        <button
          type="button"
          className={tab === "snapshots" ? "is-active" : ""}
          onClick={() => setTab("snapshots")}
        >
          <History size={15} />
          歷史快照與回滾
        </button>
      </div>

      {notice ? (
        <div className="inline-notice inline-notice--success">
          <CheckCircle2 size={16} />
          <div>
            <strong>版本切換完成</strong>
            <span>{notice}</span>
          </div>
        </div>
      ) : null}

      {tab === "lint" ? (
        <div className="governance-section">
          {lint.isLoading ? <LoadingState label="正在巡檢目前知識庫…" /> : null}
          {lint.isError ? (
            <ErrorState message={lint.error.message} onRetry={() => lint.refetch()} />
          ) : null}
          {lint.data ? (
            <>
              <div className="governance-score-card">
                <div className="governance-score-card__main">
                  <span className="eyebrow">{lint.data.projectName}</span>
                  <div className="governance-score-card__value">
                    <strong data-tone={scoreTone(lint.data.healthScore)}>
                      {lint.data.healthScore}
                    </strong>
                    <span>/ 100 健康度</span>
                  </div>
                  <div className="governance-score-bar">
                    <i
                      data-tone={scoreTone(lint.data.healthScore)}
                      style={{ width: `${lint.data.healthScore}%` }}
                    />
                  </div>
                  <small>
                    知識 {lint.data.stats.knowledgeCount} 條 · 關係 {lint.data.stats.relationCount} 條 · 原件{" "}
                    {lint.data.stats.sourceCount} 份
                  </small>
                </div>
                <div className="governance-score-card__actions">
                  <button
                    className="button button--secondary"
                    type="button"
                    onClick={() => lint.refetch()}
                    disabled={lint.isFetching}
                  >
                    <RefreshCw size={14} className={lint.isFetching ? "spin" : ""} />
                    重新巡檢
                  </button>
                  <button
                    className="button button--primary"
                    type="button"
                    onClick={() => contradictionMutation.mutate()}
                    disabled={contradictionMutation.isPending || lint.data.stats.knowledgeCount < 2}
                  >
                    {contradictionMutation.isPending ? (
                      <LoaderCircle size={14} className="spin" />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    AI 矛盾掃描
                  </button>
                </div>
              </div>

              <div className="governance-stat-strip">
                <div data-severity="error">
                  <span>嚴重錯誤</span>
                  <strong>{lint.data.stats.bySeverity.error}</strong>
                </div>
                <div data-severity="warning">
                  <span>需要注意</span>
                  <strong>{lint.data.stats.bySeverity.warning}</strong>
                </div>
                <div data-severity="info">
                  <span>待辦提示</span>
                  <strong>{lint.data.stats.bySeverity.info}</strong>
                </div>
              </div>

              {contradictionMutation.isError ? (
                <div className="inline-notice inline-notice--error">
                  <AlertTriangle size={16} />
                  <div>
                    <strong>AI 矛盾掃描未完成</strong>
                    <span>{contradictionMutation.error.message}</span>
                  </div>
                </div>
              ) : null}

              {contradictionMutation.data ? (
                <section className="governance-ai-box">
                  <header>
                    <strong>
                      <Sparkles size={14} /> AI 跨頁矛盾掃描結果
                    </strong>
                    <span>
                      已比對 {contradictionMutation.data.checkedPairs} 組配對
                      {contradictionMutation.data.modelId
                        ? ` · ${contradictionMutation.data.modelId}`
                        : ""}
                    </span>
                  </header>
                  {contradictionMutation.data.contradictions.length === 0 ? (
                    <p className="governance-empty-hint">
                      未發現明確的跨頁規則衝突或數值矛盾。
                    </p>
                  ) : (
                    <div className="governance-issue-list">
                      {contradictionMutation.data.contradictions.map((item, idx) => (
                        <article
                          key={`${item.knowledgeIdA}-${item.knowledgeIdB}-${idx}`}
                          className={`governance-issue governance-issue--${item.severity}`}
                        >
                          <div className="governance-issue__head">
                            <span className="governance-tag">跨頁矛盾</span>
                            <strong>
                              {item.titleA} ↔ {item.titleB}
                            </strong>
                          </div>
                          <p>{item.reason}</p>
                          <small>建議：{item.suggestion}</small>
                          <div className="governance-issue__links">
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChange(false);
                                if (onSelectKnowledge) onSelectKnowledge(item.knowledgeIdA);
                                else navigate(`/knowledge/${encodeURIComponent(item.knowledgeIdA)}`);
                              }}
                            >
                              開啟 A 頁 <ArrowRight size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChange(false);
                                if (onSelectKnowledge) onSelectKnowledge(item.knowledgeIdB);
                                else navigate(`/knowledge/${encodeURIComponent(item.knowledgeIdB)}`);
                              }}
                            >
                              開啟 B 頁 <ArrowRight size={12} />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              ) : null}

              {Object.keys(lint.data.stats.byCategory).length > 0 ? (
                <div className="filter-pills">
                  <button
                    type="button"
                    className={categoryFilter === "all" ? "is-active" : ""}
                    onClick={() => setCategoryFilter("all")}
                  >
                    全部 ({lint.data.stats.issueCount})
                  </button>
                  {Object.entries(lint.data.stats.byCategory).map(([cat, count]) => (
                    <button
                      type="button"
                      key={cat}
                      className={categoryFilter === cat ? "is-active" : ""}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {CATEGORY_LABELS[cat] ?? cat} ({count})
                    </button>
                  ))}
                </div>
              ) : null}

              {filteredIssues.length === 0 ? (
                <div className="governance-healthy-banner">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>未檢出結構異常</strong>
                    <span>此範圍內所有知識頁、關係邊與原件版本均保持一致。</span>
                  </div>
                </div>
              ) : (
                <div className="governance-issue-list">
                  {filteredIssues.map((issue) => (
                    <article
                      key={issue.issueId}
                      className={`governance-issue governance-issue--${issue.severity}`}
                    >
                      <div className="governance-issue__head">
                        {issue.severity === "error" ? (
                          <AlertCircle size={15} />
                        ) : issue.severity === "warning" ? (
                          <AlertTriangle size={15} />
                        ) : (
                          <Info size={15} />
                        )}
                        <span className="governance-tag">
                          {CATEGORY_LABELS[issue.category] ?? issue.category}
                        </span>
                        <strong>{issue.title}</strong>
                      </div>
                      <p>{issue.message}</p>
                      <small>建議：{issue.suggestion}</small>
                      {issue.objectType !== "relation" ? (
                        <div className="governance-issue__links">
                          <button type="button" onClick={() => handleOpenIssue(issue)}>
                            {issue.objectType === "source" ? "檢視來源原件" : "定位知識頁"}{" "}
                            <ArrowRight size={12} />
                          </button>
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      ) : (
        <div className="governance-section">
          {snapshots.isLoading ? <LoadingState label="正在讀取歷史快照…" /> : null}
          {snapshots.isError ? (
            <ErrorState message={snapshots.error.message} onRetry={() => snapshots.refetch()} />
          ) : null}
          {rollbackMutation.isError ? (
            <div className="inline-notice inline-notice--error">
              <AlertTriangle size={16} />
              <div>
                <strong>快照切換失敗</strong>
                <span>{rollbackMutation.error.message}</span>
              </div>
            </div>
          ) : null}

          {snapshots.data && snapshots.data.items.length === 0 ? (
            <div className="governance-empty-hint">
              此工作區目前尚未發佈任何知識快照。請先匯入原件並確認發佈。
            </div>
          ) : null}

          {snapshots.data && snapshots.data.items.length > 0 ? (
            <>
              <div className="snapshot-list">
                {snapshots.data.items.map((snap) => (
                  <article
                    key={snap.snapshotId}
                    className={`snapshot-card${snap.isCurrent ? " is-current" : ""}`}
                  >
                    <div className="snapshot-card__info">
                      <div className="snapshot-card__title">
                        <strong>v{snap.version}</strong>
                        {snap.isCurrent ? (
                          <span className="governance-tag governance-tag--current">目前使用中</span>
                        ) : null}
                        <code>{snap.snapshotId}</code>
                      </div>
                      <small>
                        知識 {snap.knowledgeCount} 條 · 關係 {snap.relationCount} 條 · 證據{" "}
                        {snap.evidenceCount} 條 · {formatDateTime(snap.acceptedAt)}
                      </small>
                    </div>
                    {!snap.isCurrent ? (
                      <button
                        type="button"
                        className="button button--secondary"
                        disabled={rollbackMutation.isPending}
                        onClick={() => rollbackMutation.mutate(snap.snapshotId)}
                      >
                        {rollbackMutation.isPending ? (
                          <LoaderCircle size={14} className="spin" />
                        ) : (
                          <RotateCcw size={14} />
                        )}
                        切換至此版
                      </button>
                    ) : null}
                  </article>
                ))}
              </div>

              {snapshots.data.items.length >= 2 ? (
                <section className="snapshot-diff-panel">
                  <header className="snapshot-diff-panel__header">
                    <strong>
                      <GitCompare size={15} /> 版本差異對比（Diff）
                    </strong>
                    <div className="snapshot-diff-selectors">
                      <select
                        aria-label="基準版本"
                        value={fromSnapshotId}
                        onChange={(e) => setFromSnapshotId(e.target.value)}
                      >
                        {snapshots.data.items.map((snap) => (
                          <option key={snap.snapshotId} value={snap.snapshotId}>
                            基準：v{snap.version}
                          </option>
                        ))}
                      </select>
                      <ArrowRight size={14} />
                      <select
                        aria-label="對比版本"
                        value={toSnapshotId}
                        onChange={(e) => setToSnapshotId(e.target.value)}
                      >
                        {snapshots.data.items.map((snap) => (
                          <option key={snap.snapshotId} value={snap.snapshotId}>
                            目標：v{snap.version}
                          </option>
                        ))}
                      </select>
                    </div>
                  </header>

                  {fromSnapshotId === toSnapshotId ? (
                    <p className="governance-empty-hint">請選擇兩個不同的快照版本以檢視差異。</p>
                  ) : null}
                  {diff.isLoading ? <LoadingState label="正在計算版本差異…" /> : null}
                  {diff.isError ? (
                    <ErrorState message={diff.error.message} onRetry={() => diff.refetch()} />
                  ) : null}
                  {diff.data ? (
                    <div className="snapshot-diff-body">
                      <div className="snapshot-diff-counts">
                        <span data-diff="added">+{diff.data.counts.added} 新增條目</span>
                        <span data-diff="modified">~{diff.data.counts.modified} 修改條目</span>
                        <span data-diff="removed">-{diff.data.counts.removed} 移除條目</span>
                        <span>
                          關係 +{diff.data.counts.relationsAdded} / -{diff.data.counts.relationsRemoved}
                        </span>
                      </div>

                      {diff.data.counts.added === 0 &&
                      diff.data.counts.removed === 0 &&
                      diff.data.counts.modified === 0 ? (
                        <p className="governance-empty-hint">兩個版本間的知識條目完全一致。</p>
                      ) : null}

                      {diff.data.added.length > 0 ? (
                        <div className="snapshot-diff-group">
                          <h4>新增條目</h4>
                          {diff.data.added.slice(0, 20).map((entry) => (
                            <div key={entry.knowledgeId} className="snapshot-diff-row" data-diff="added">
                              <strong>+ {entry.title}</strong>
                              <small>{entry.summary}</small>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {diff.data.modified.length > 0 ? (
                        <div className="snapshot-diff-group">
                          <h4>修改條目</h4>
                          {diff.data.modified.slice(0, 20).map((entry) => (
                            <div key={entry.knowledgeId} className="snapshot-diff-row" data-diff="modified">
                              <strong>
                                ~ {entry.title}{" "}
                                <em>（變更：{entry.changedFields.join("、")}）</em>
                              </strong>
                              <small>{entry.currentSummary}</small>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {diff.data.removed.length > 0 ? (
                        <div className="snapshot-diff-group">
                          <h4>移除條目</h4>
                          {diff.data.removed.slice(0, 20).map((entry) => (
                            <div key={entry.knowledgeId} className="snapshot-diff-row" data-diff="removed">
                              <strong>- {entry.title}</strong>
                              <small>{entry.summary}</small>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </>
          ) : null}
        </div>
      )}
    </SidePanel>
  );
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
