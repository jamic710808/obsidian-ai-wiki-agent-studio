import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronsUpDown,
  Download,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { Bootstrap, DomainTemplateOption, WorkspaceSummary } from "../api/types";
import { useUIStore } from "../state/ui";
import { SidePanel } from "./SidePanel";

const TEMPLATE_LABELS: Record<string, string> = {
  general: "通用知識",
  retail: "零售營運",
};

export function WorkspaceSwitcher({
  data,
  collapsed,
}: {
  data: Bootstrap;
  collapsed: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const drawerOpen = useUIStore((state) => state.workspaceDrawerOpen);
  const setDrawerOpen = useUIStore((state) => state.setWorkspaceDrawerOpen);
  const resetWorkspaceViewState = useUIStore((state) => state.resetWorkspaceViewState);

  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"manage" | "create">("manage");
  const [createName, setCreateName] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createTemplate, setCreateTemplate] = useState<"general" | "retail">("general");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [includeRawExport, setIncludeRawExport] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const workspaces = data.workspaces ?? [];
  const templates: DomainTemplateOption[] = data.domainTemplates ?? [];

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    const submitCreate = () => {
    if (createMutation.isPending) return;
    if (!createName.trim()) {
      setErrorMessage("請輸入工作區名稱");
      return;
    }
    createMutation.mutate();
  };

  return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const applyWorkspaceSwitch = (nextBootstrap?: Bootstrap) => {
    resetWorkspaceViewState();
    queryClient.removeQueries({
      predicate: (query) => {
        const key = String(query.queryKey[0] ?? "");
        return key !== "bootstrap" && key !== "ai-settings" && key !== "appearance-settings";
      },
    });
    if (nextBootstrap) {
      queryClient.setQueryData(["bootstrap"], nextBootstrap);
    }
    void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    if (location.pathname.startsWith("/conversations/")) {
      navigate("/", { replace: true });
    } else if (location.pathname.startsWith("/knowledge/")) {
      navigate("/knowledge", { replace: true });
    }
  };

  const activateMutation = useMutation({
    mutationFn: (projectId: string) => api.activateWorkspace(projectId),
    onSuccess: (nextBootstrap) => {
      setMenuOpen(false);
      setErrorMessage(null);
      applyWorkspaceSwitch(nextBootstrap);
    },
    onError: (err) => {
      setErrorMessage(err instanceof Error ? err.message : "切換工作區失敗");
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createWorkspace({
        name: createName.trim(),
        description: createDescription.trim(),
        domainTemplate: createTemplate,
        activate: true,
      }),
    onSuccess: () => {
      setCreateName("");
      setCreateDescription("");
      setCreateTemplate("general");
      setErrorMessage(null);
      setDrawerOpen(false);
      applyWorkspaceSwitch();
    },
    onError: (err) => {
      setErrorMessage(err instanceof Error ? err.message : "建立工作區失敗");
    },
  });

  const updateMutation = useMutation({
    mutationFn: (projectId: string) =>
      api.updateWorkspace(projectId, {
        name: editName.trim(),
        description: editDescription.trim(),
      }),
    onSuccess: () => {
      setEditingId(null);
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
    onError: (err) => {
      setErrorMessage(err instanceof Error ? err.message : "更新工作區失敗");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ projectId, name }: { projectId: string; name: string }) =>
      api.deleteWorkspace(projectId, name),
    onSuccess: (result) => {
      setDeletingId(null);
      setConfirmName("");
      setErrorMessage(null);
      applyWorkspaceSwitch(result.bootstrap);
    },
    onError: (err) => {
      setErrorMessage(err instanceof Error ? err.message : "刪除工作區失敗");
    },
  });

  const openDrawer = (mode: "manage" | "create") => {
    setMenuOpen(false);
    setDrawerMode(mode);
    setErrorMessage(null);
    setEditingId(null);
    setDeletingId(null);
    setConfirmName("");
    setDrawerOpen(true);
  };

  const startEdit = (ws: WorkspaceSummary) => {
    setDeletingId(null);
    setConfirmName("");
    setErrorMessage(null);
    setEditingId(ws.projectId);
    setEditName(ws.name);
    setEditDescription(ws.description ?? "");
  };

  const startDelete = (ws: WorkspaceSummary) => {
    setEditingId(null);
    setErrorMessage(null);
    setDeletingId(ws.projectId);
    setConfirmName("");
  };

  const submitCreate = () => {
    if (createMutation.isPending) return;
    if (!createName.trim()) {
      setErrorMessage("請輸入工作區名稱");
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="ws-switcher" ref={wrapRef}>
      <button
        type="button"
        className={`ws-switcher__trigger${menuOpen ? " is-open" : ""}`}
        onClick={() => {
          if (collapsed) {
            openDrawer("manage");
          } else {
            setMenuOpen((prev) => !prev);
          }
        }}
        title={`目前工作區：${data.project.name}（點擊切換或管理）`}
        aria-label="切換知識工作區"
        aria-expanded={menuOpen}
      >
        <span className="ws-switcher__icon">
          <Layers size={15} />
        </span>
        {!collapsed ? (
          <>
            <span className="ws-switcher__copy">
              <strong>{data.project.name}</strong>
              <small>
                {TEMPLATE_LABELS[data.project.domainTemplate] ?? "通用知識"} ·{" "}
                {data.snapshot ? `${data.snapshot.knowledgeCount} 條知識` : "尚未匯入"}
              </small>
            </span>
            <ChevronsUpDown size={14} className="ws-switcher__chevron" />
          </>
        ) : null}
      </button>

      {menuOpen && !collapsed ? (
        <div className="ws-menu" role="menu" aria-label="工作區切換清單">
          <div className="ws-menu__header">
            <span>知識工作區（{workspaces.length}）</span>
          </div>
          <div className="ws-menu__list">
            {workspaces.map((ws) => (
              <button
                key={ws.projectId}
                type="button"
                role="menuitemradio"
                aria-checked={ws.isActive}
                className={`ws-menu__item${ws.isActive ? " is-active" : ""}`}
                disabled={activateMutation.isPending}
                onClick={() => {
                  if (ws.isActive) {
                    setMenuOpen(false);
                    return;
                  }
                  activateMutation.mutate(ws.projectId);
                }}
              >
                <span className="ws-menu__item-copy">
                  <strong>{ws.name}</strong>
                  <small>
                    {TEMPLATE_LABELS[ws.domainTemplate] ?? "通用知識"} · {ws.sourceCount} 份資料 ·{" "}
                    {ws.knowledgeCount} 條知識
                  </small>
                </span>
                {ws.isActive ? <Check size={15} className="ws-menu__check" /> : null}
              </button>
            ))}
          </div>
          <div className="ws-menu__footer">
            <button type="button" onClick={() => openDrawer("create")}>
              <Plus size={14} /> 新建工作區
            </button>
            <button type="button" onClick={() => openDrawer("manage")}>
              <FolderKanban size={14} /> 管理工作區
            </button>
          </div>
        </div>
      ) : null}

      <SidePanel
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) {
            setErrorMessage(null);
            setEditingId(null);
            setDeletingId(null);
            setConfirmName("");
          }
        }}
        title="知識工作區管理"
        description="各工作區的原始資料、知識快照、3D 圖譜與對話各自獨立；AI 模型憑證與主題外觀全域共用。"
        wide
      >
        <div className="ws-drawer">
          <div className="ws-drawer__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={drawerMode === "manage"}
              className={drawerMode === "manage" ? "is-active" : ""}
              onClick={() => {
                setDrawerMode("manage");
                setErrorMessage(null);
              }}
            >
              全部工作區（{workspaces.length}）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerMode === "create"}
              className={drawerMode === "create" ? "is-active" : ""}
              onClick={() => {
                setDrawerMode("create");
                setErrorMessage(null);
              }}
            >
              <Plus size={14} /> 新建工作區
            </button>
          </div>

          {errorMessage ? (
            <div className="inline-notice inline-notice--warning ws-drawer__error">
              <div>
                <strong>操作未完成</strong>
                <span>{errorMessage}</span>
              </div>
            </div>
          ) : null}

          {drawerMode === "create" ? (
            <form
              className="ws-form"
              onSubmit={(event) => {
                event.preventDefault();
                submitCreate();
              }}
            >
              <label className="ws-field">
                <span>工作區名稱 *</span>
                <input
                  type="text"
                  value={createName}
                  onChange={(event) => setCreateName(event.target.value)}
                  placeholder="例如：AI 架構研究、研發規範 SOP、個人讀書筆記"
                  maxLength={120}
                  autoFocus
                />
              </label>

              <label className="ws-field">
                <span>簡介（選填）</span>
                <textarea
                  value={createDescription}
                  onChange={(event) => setCreateDescription(event.target.value)}
                  placeholder="簡述此知識庫收納的文件主題與使用情境…"
                  rows={2}
                  maxLength={500}
                />
              </label>

              <div className="ws-field">
                <span>領域分類模板（建立後鎖定以確保圖譜分類一致）</span>
                <div className="ws-template-grid">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      className={`ws-template-card${createTemplate === template.id ? " is-active" : ""}`}
                      onClick={() => setCreateTemplate(template.id)}
                    >
                      <div className="ws-template-card__head">
                        <strong>{template.name}</strong>
                        {createTemplate === template.id ? <Check size={15} /> : null}
                      </div>
                      <p>{template.description}</p>
                      <div className="ws-template-card__chips">
                        {template.domains.slice(0, 6).map((dom) => (
                          <span key={dom.id}>
                            <i style={{ background: dom.color }} />
                            {dom.name}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ws-form__actions">
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => setDrawerMode("manage")}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="button button--primary"
                  disabled={!createName.trim() || createMutation.isPending}
                  onClick={submitCreate}
                >
                  <Plus size={15} />
                  {createMutation.isPending ? "正在建立…" : "建立並立即切換"}
                </button>
              </div>
            </form>
          ) : (
            <div className="ws-list">
              <label className="ws-export-option">
                <input
                  type="checkbox"
                  checked={includeRawExport}
                  onChange={(event) => setIncludeRawExport(event.target.checked)}
                />
                <span>匯出 Obsidian Vault 時同時打包 <code>raw/</code> 不可變原件（供雙向連結回溯原文）</span>
              </label>
              {workspaces.map((ws) => {
                const isEditing = editingId === ws.projectId;
                const isDeleting = deletingId === ws.projectId;
                const submitCreate = () => {
    if (createMutation.isPending) return;
    if (!createName.trim()) {
      setErrorMessage("請輸入工作區名稱");
      return;
    }
    createMutation.mutate();
  };

  return (
                  <article
                    key={ws.projectId}
                    className={`ws-card${ws.isActive ? " is-active" : ""}`}
                  >
                    {isEditing ? (
                      <div className="ws-card__edit">
                        <label className="ws-field">
                          <span>名稱</span>
                          <input
                            type="text"
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            maxLength={120}
                          />
                        </label>
                        <label className="ws-field">
                          <span>簡介</span>
                          <textarea
                            value={editDescription}
                            onChange={(event) => setEditDescription(event.target.value)}
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                        <div className="ws-card__actions">
                          <button
                            type="button"
                            className="button button--secondary"
                            onClick={() => setEditingId(null)}
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            className="button button--primary"
                            disabled={!editName.trim() || updateMutation.isPending}
                            onClick={() => updateMutation.mutate(ws.projectId)}
                          >
                            儲存變更
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="ws-card__head">
                          <div>
                            <div className="ws-card__title-row">
                              <strong>{ws.name}</strong>
                              {ws.isActive ? <span className="ws-badge ws-badge--active">目前使用中</span> : null}
                              {ws.isBuiltin ? (
                                <span className="ws-badge ws-badge--builtin">
                                  <Shield size={11} /> 內置保護
                                </span>
                              ) : null}
                            </div>
                            {ws.description ? <p className="ws-card__desc">{ws.description}</p> : null}
                          </div>
                        </div>

                        <div className="ws-card__meta">
                          <span>模板：{TEMPLATE_LABELS[ws.domainTemplate] ?? "通用知識"}</span>
                          <span>·</span>
                          <span>{ws.sourceCount} 份資料</span>
                          <span>·</span>
                          <span>{ws.knowledgeCount} 條知識</span>
                          <span>·</span>
                          <span>{ws.relationCount} 條關係</span>
                        </div>

                        <div className="ws-card__actions">
                          {!ws.isActive ? (
                            <button
                              type="button"
                              className="button button--primary"
                              disabled={activateMutation.isPending}
                              onClick={() => {
                                activateMutation.mutate(ws.projectId);
                                setDrawerOpen(false);
                              }}
                            >
                              切換至此工作區
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="button button--secondary"
                            onClick={() => startEdit(ws)}
                          >
                            <Pencil size={13} /> 編輯
                          </button>
                          {ws.knowledgeCount > 0 ? (
                            <a
                              className="button button--secondary"
                              href={api.obsidianExportUrl(ws.projectId, includeRawExport)}
                              download
                            >
                              <Download size={13} /> 匯出 Obsidian
                            </a>
                          ) : null}
                          {!ws.isBuiltin ? (
                            <button
                              type="button"
                              className="button button--ghost ws-danger-btn"
                              onClick={() => startDelete(ws)}
                            >
                              <Trash2 size={13} /> 刪除
                            </button>
                          ) : null}
                        </div>

                        {isDeleting ? (
                          <div className="ws-delete-box">
                            <p>
                              此操作會永久刪除「<strong>{ws.name}</strong>」內所有原始檔案、知識快照、全文索引與對話紀錄，且無法復原。請輸入完整工作區名稱以確認刪除：
                            </p>
                            <input
                              type="text"
                              value={confirmName}
                              onChange={(event) => setConfirmName(event.target.value)}
                              placeholder={`請輸入「${ws.name}」`}
                            />
                            <div className="ws-card__actions">
                              <button
                                type="button"
                                className="button button--secondary"
                                onClick={() => {
                                  setDeletingId(null);
                                  setConfirmName("");
                                }}
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                className="button ws-danger-confirm"
                                disabled={
                                  confirmName.trim() !== ws.name.trim() || deleteMutation.isPending
                                }
                                onClick={() =>
                                  deleteMutation.mutate({
                                    projectId: ws.projectId,
                                    name: confirmName.trim(),
                                  })
                                }
                              >
                                {deleteMutation.isPending ? "正在刪除…" : "確認永久刪除"}
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </SidePanel>
    </div>
  );
}
