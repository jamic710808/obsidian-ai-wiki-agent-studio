import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  Layers,
  LoaderCircle,
  LogOut,
  Moon,
  Palette,
  Play,
  PlugZap,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import type { CodexDeviceFlow, OAuthLoginSession, ThemePreference } from "../../api/types";
import { ErrorState, LoadingState } from "../../components/AsyncState";
import { PageHeader } from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { useUIStore } from "../../state/ui";

type ProtocolOption = "openai-completions" | "openai-responses" | "anthropic-messages";
type ReasoningOption = "low" | "medium" | "high";

interface ModelDraft {
  authType: "oauth" | "api_key";
  providerId: string;
  modelId: string;
  baseUrl: string;
  protocol: ProtocolOption;
  reasoning: ReasoningOption;
  apiKey: string;
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const setTheme = useUIStore((state) => state.setTheme);
  const setReduceMotion = useUIStore((state) => state.setReduceMotion);
  const setWorkspaceDrawerOpen = useUIStore((state) => state.setWorkspaceDrawerOpen);
  const resetWorkspaceViewState = useUIStore((state) => state.resetWorkspaceViewState);

  const bootstrap = useQuery({ queryKey: ["bootstrap"], queryFn: api.bootstrap });
  const mcpInfo = useQuery({ queryKey: ["mcp-info"], queryFn: api.mcpInfo });
  const ai = useQuery({ queryKey: ["ai-settings"], queryFn: api.aiSettings });
  const appearance = useQuery({ queryKey: ["appearance-settings"], queryFn: api.appearance });

  const [mcpTab, setMcpTab] = useState<"claudeCode" | "cursor" | "antigravity" | "streamableHttp">("claudeCode");
  const [mcpCopied, setMcpCopied] = useState(false);
  const [mcpTestState, setMcpTestState] = useState<{
    ok: boolean;
    latencyMs: number;
    toolCount: number;
    workspaces: string[];
    error?: string;
  } | null>(null);

  const testMcpConnection = useMutation({
    mutationFn: async () => {
      const started = performance.now();
      const [toolsRes, wsRes] = await Promise.all([
        api.mcpCall("tools/list", {}, 101),
        api.mcpCall("tools/call", { name: "list_workspaces", arguments: {} }, 102),
      ]);
      const latencyMs = Math.max(1, Math.round(performance.now() - started));
      const tools = Array.isArray(toolsRes.result?.tools) ? toolsRes.result.tools : [];
      const content = Array.isArray(wsRes.result?.content)
        ? (wsRes.result.content as Array<{ text?: string }>)
        : [];
      const parsedWs = content[0]?.text
        ? (JSON.parse(content[0].text) as { items?: Array<{ name: string }> })
        : { items: [] };
      return {
        ok: true,
        latencyMs,
        toolCount: tools.length,
        workspaces: (parsedWs.items ?? []).map((item) => item.name),
      };
    },
    onSuccess: (result) => setMcpTestState(result),
    onError: (err) =>
      setMcpTestState({
        ok: false,
        latencyMs: 0,
        toolCount: 0,
        workspaces: [],
        error: err instanceof Error ? err.message : "MCP 測試失敗",
      }),
  });

  const activateWorkspace = useMutation({
    mutationFn: (projectId: string) => api.activateWorkspace(projectId),
    onSuccess: (nextBootstrap) => {
      resetWorkspaceViewState();
      queryClient.removeQueries({
        predicate: (query) => {
          const key = String(query.queryKey[0] ?? "");
          return key !== "bootstrap" && key !== "ai-settings" && key !== "appearance-settings";
        },
      });
      queryClient.setQueryData(["bootstrap"], nextBootstrap);
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    },
  });

  const [draft, setDraft] = useState<ModelDraft>({
    authType: "api_key",
    providerId: "deepseek",
    modelId: "deepseek-flash",
    baseUrl: "https://api.deepseek.com",
    protocol: "openai-completions",
    reasoning: "medium",
    apiKey: "",
  });
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [codexFlow, setCodexFlow] = useState<CodexDeviceFlow | null>(null);
  const [codexCopied, setCodexCopied] = useState(false);
  const [oauthSession, setOauthSession] = useState<OAuthLoginSession | null>(null);
  const [oauthReply, setOauthReply] = useState("");
  const [codexLoginMode, setCodexLoginMode] = useState<"device" | "browser">("device");
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const initializedRef = useRef(false);
  const authWindowRef = useRef<Window | null>(null);

  useEffect(() => {
    if (!ai.data) return;
    if (ai.data.catalog.pendingCodex) {
      setCodexFlow(ai.data.catalog.pendingCodex);
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    const p = ai.data.profile;
    const authType = p.authType === "oauth" ? "oauth" : "api_key";
    const providerId = p.providerId || "deepseek";
    const provider = ai.data.catalog.providers.find((item) => item.id === providerId);
    const defaultModel =
      providerId === "custom"
        ? p.modelId || ""
        : provider?.models.some((m) => m.id === p.modelId)
          ? p.modelId
          : provider?.models[0]?.id || p.modelId || "";

    setDraft({
      authType,
      providerId,
      modelId: defaultModel,
      baseUrl: p.baseUrl || "",
      protocol: p.protocol || "openai-completions",
      reasoning: p.reasoning || "medium",
      apiKey: "",
    });
  }, [ai.data]);

  // 處理從本機 OAuth 回呼頁跳轉回來的提示
  useEffect(() => {
    if (searchParams.get("aiAuthorized") === "1") {
      const providerId = searchParams.get("aiProvider");
      setSavedNotice("帳號授權與權杖儲存已完成，請選擇模型並儲存模型設定。");
      if (providerId) {
        const provider = ai.data?.catalog.providers.find((item) => item.id === providerId);
        setDraft((current) => ({
          ...current,
          authType: "oauth",
          providerId,
          modelId: provider?.models[0]?.id || current.modelId,
        }));
      }
      void queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      setSearchParams({}, { replace: true });
    }
  }, [ai.data?.catalog.providers, queryClient, searchParams, setSearchParams]);

  // Codex 裝置碼自動輪詢
  useEffect(() => {
    if (!codexFlow || codexFlow.status !== "pending") return;
    let live = true;
    const delay = Math.max(5000, codexFlow.waitMs || codexFlow.intervalSeconds * 1000 || 5000);
    const timer = window.setTimeout(async () => {
      if (Date.now() >= codexFlow.expiresAt) {
        if (live) {
          setCodexFlow(null);
          setActionError("裝置碼已過期，請重新開始訂閱登入。");
        }
        return;
      }
      try {
        const res = await api.pollCodexLogin(codexFlow.flowId);
        if (!live) return;
        if (res.status === "connected") {
          setCodexFlow(null);
          setSavedNotice("ChatGPT Codex 訂閱授權已儲存！請確認模型並按下「儲存模型設定」。");
          void queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
          void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
        } else {
          setCodexFlow(res);
        }
      } catch (error) {
        if (live) {
          setCodexFlow(null);
          setActionError(error instanceof Error ? error.message : "裝置碼輪詢失敗");
        }
      }
    }, delay);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [codexFlow, queryClient]);

  // 本機 pi-ai OAuth 狀態輪詢
  useEffect(() => {
    if (!oauthSession || oauthSession.status !== "pending") return;
    let live = true;
    let timer = 0;
    const poll = async () => {
      try {
        const res = await api.oauthLoginStatus(oauthSession.id);
        if (!live) return;
        setOauthSession(res);
        const event = res.events?.find((item) => item.type === "auth_url" || item.type === "device_code");
        const targetUrl = event?.url || event?.verificationUri;
        if (targetUrl && authWindowRef.current && !authWindowRef.current.closed) {
          authWindowRef.current.location.href = targetUrl;
          authWindowRef.current = null;
        }
        if (res.status === "complete") {
          setSavedNotice("帳號授權已儲存，請選擇模型並按下「儲存模型設定」。");
          void queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
          void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
        } else if (res.status === "error") {
          setActionError(res.error || "帳號授權未能完成。");
        } else if (res.status === "pending") {
          timer = window.setTimeout(poll, 1400);
        }
      } catch (error) {
        if (live) {
          setActionError(error instanceof Error ? error.message : "取得授權進度失敗");
          timer = window.setTimeout(poll, 3500);
        }
      }
    };
    timer = window.setTimeout(poll, 500);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [oauthSession?.id, oauthSession?.status, queryClient]);

  const providers = ai.data?.catalog.providers ?? [];
  const activeProvider = useMemo(
    () => providers.find((item) => item.id === draft.providerId),
    [draft.providerId, providers],
  );
  const models = activeProvider?.models ?? [];
  const selectedModel = useMemo(
    () => models.find((item) => item.id === draft.modelId),
    [draft.modelId, models],
  );

  const isLoopbackCustom =
    draft.providerId === "custom" &&
    /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(draft.baseUrl.trim());

  const currentCredConfigured = useMemo(() => {
    if (!ai.data) return false;
    if (draft.providerId === "custom") {
      return ai.data.catalog.customConfigured || (ai.data.catalog.allowLocalCustom && isLoopbackCustom);
    }
    return Boolean(activeProvider?.configured && activeProvider.credentialType === draft.authType);
  }, [activeProvider, ai.data, draft.authType, draft.providerId, isLoopbackCustom]);

  const connectionOptions = useMemo(() => {
    const oauthItems = providers
      .filter((p) => p.oauth)
      .map((p) => ({
        value: `oauth:${p.id}`,
        label:
          p.id === "openai-codex"
            ? "ChatGPT Plus／Pro · Codex 訂閱"
            : p.name.includes("訂閱")
              ? `${p.name}（帳號登入）`
              : `${p.name.replace(" API", "")} · 帳號登入`,
      }));
    const apiKeyItems = providers
      .filter((p) => p.apiKey)
      .map((p) => ({
        value: `api_key:${p.id}`,
        label: p.name.includes("API") ? p.name : `${p.name} API 金鑰`,
      }));
    return [
      ...oauthItems,
      ...apiKeyItems,
      { value: "api_key:custom", label: "自訂相容 API／本機模型" },
    ];
  }, [providers]);

  const saveModel = useMutation({
    mutationFn: () =>
      api.saveAiSettings({
        authType: draft.authType,
        providerId: draft.providerId,
        modelId: draft.modelId.trim(),
        baseUrl: draft.baseUrl.trim(),
        protocol: draft.protocol,
        reasoning: draft.reasoning,
        apiKey: draft.apiKey.trim() || undefined,
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(["ai-settings"], result);
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      setDraft((current) => ({ ...current, apiKey: "" }));
      setActionError("");
      setSavedNotice("模型設定已儲存，建議執行「測試連線」確認目前模型可正常回應。");
    },
    onError: (error) => {
      setSavedNotice("");
      setActionError(error.message);
    },
  });

  const testModel = useMutation({
    mutationFn: api.testAiSettings,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      if (result.available) {
        setActionError("");
        setSavedNotice(result.message || "模型連線測試通過。");
      } else {
        setSavedNotice("");
        setActionError(result.message || "模型連線測試未通過。");
      }
    },
    onError: (error) => {
      setSavedNotice("");
      setActionError(error.message);
    },
  });

  const logoutProvider = useMutation({
    mutationFn: () => api.logoutAiProvider(draft.providerId),
    onSuccess: (result) => {
      queryClient.setQueryData(["ai-settings"], result);
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      setDraft((current) => ({ ...current, apiKey: "" }));
      setConfirmDisconnect(false);
      setCodexFlow(null);
      setOauthSession(null);
      setActionError("");
      setSavedNotice("此模型的連線憑證已移除。");
    },
    onError: (error) => setActionError(error.message),
  });

  const saveAppearance = useMutation({
    mutationFn: (payload: { themePreference: ThemePreference; reduceMotion: boolean }) =>
      api.saveAppearance(payload),
    onMutate: (payload) => {
      setTheme(payload.themePreference);
      setReduceMotion(payload.reduceMotion);
    },
    onSuccess: (result) => {
      queryClient.setQueryData(["appearance-settings"], result);
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    },
  });

  const cancelOngoingLogin = async () => {
    if (codexFlow) {
      await api.cancelCodexLogin(codexFlow.flowId).catch(() => undefined);
      setCodexFlow(null);
    }
    if (oauthSession?.status === "pending") {
      await api.cancelOAuthLogin(oauthSession.id).catch(() => undefined);
      setOauthSession(null);
    }
    authWindowRef.current?.close();
    authWindowRef.current = null;
    setOauthReply("");
  };

  const handleConnectionChange = async (value: string) => {
    await cancelOngoingLogin();
    setActionError("");
    setSavedNotice("");
    setConfirmDisconnect(false);
    const [nextAuth, nextProvider] = value.split(":") as ["oauth" | "api_key", string];
    const target = providers.find((item) => item.id === nextProvider);
    setDraft((current) => ({
      ...current,
      authType: nextAuth,
      providerId: nextProvider,
      modelId: nextProvider === "custom" ? "" : target?.models[0]?.id || "",
      baseUrl:
        nextProvider === "custom"
          ? current.baseUrl.startsWith("http") && !current.baseUrl.includes("api.deepseek.com")
            ? current.baseUrl
            : ""
          : "",
      apiKey: "",
    }));
  };

  const startCodexDevice = async () => {
    setActionError("");
    setSavedNotice("");
    try {
      const flow = await api.startCodexLogin();
      setCodexCopied(false);
      setCodexFlow(flow);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "無法啟動裝置碼登入");
    }
  };

  const startOAuth = async () => {
    setActionError("");
    setSavedNotice("");
    const win = window.open("about:blank", "_blank");
    if (win) {
      win.opener = null;
      win.document.body.textContent = "請回到設定頁面，依供應商指示完成帳號授權。";
    }
    authWindowRef.current = win;
    try {
      const { id } = await api.startOAuthLogin(draft.providerId, window.location.href);
      setOauthSession({
        id,
        providerId: draft.providerId,
        status: "pending",
        phase: "authorizing",
        events: [],
      });
    } catch (error) {
      win?.close();
      authWindowRef.current = null;
      setActionError(error instanceof Error ? error.message : "無法啟動帳號登入");
    }
  };

  const currentAppearance = appearance.data ?? {
    themePreference: useUIStore.getState().themePreference,
    reduceMotion: useUIStore.getState().reduceMotion,
  };
  const updateTheme = (themePreference: ThemePreference) =>
    saveAppearance.mutate({ themePreference, reduceMotion: currentAppearance.reduceMotion });
  const updateMotion = (reduceMotion: boolean) =>
    saveAppearance.mutate({ themePreference: currentAppearance.themePreference, reduceMotion });

  const profile = ai.data?.profile;
  const isFormValid =
    Boolean(draft.modelId.trim()) &&
    (draft.providerId !== "custom" || Boolean(draft.baseUrl.trim())) &&
    (draft.authType === "oauth"
      ? currentCredConfigured
      : Boolean(draft.apiKey.trim()) || currentCredConfigured);

  return (
    <div className="page page--settings">
      <PageHeader
        eyebrow="設定"
        title="模型與外觀"
        description="接入訂閱方案、主流供應商 API 或自訂相容模型，供知識問答與資料生成知識共用，並調整系統外觀。"
      />

      <div className="settings-layout">
        <section className="settings-section">
          <header>
            <div className="settings-section__icon"><Server size={19} /></div>
            <div>
              <h2>AI 模型服務（pi-ai 多選型）</h2>
              <p>目前選擇的模型與授權設定會同時驅動「知識問答」與「資料匯入生成知識」。</p>
            </div>
          </header>

          {ai.isLoading ? <LoadingState label="正在讀取模型目錄與連線狀態" /> : null}
          {ai.isError ? <ErrorState message={ai.error.message} onRetry={() => ai.refetch()} /> : null}

          {ai.data ? (
            <div className="model-settings">
              <div className="model-provider-card is-active">
                <div className="model-provider-card__logo"><Sparkles size={20} /></div>
                <div>
                  <strong>{profile?.name || "未設定模型"} · {profile?.modelId || "尚未選擇模型"}</strong>
                  <span>
                    {profile?.authType === "oauth" ? "訂閱／帳號授權模式" : "API 金鑰／端點模式"}
                    {profile?.lastTestedAt ? ` · 最近測試 ${formatDateTime(profile.lastTestedAt)}` : ""}
                    {profile?.lastLatencyMs ? ` · ${profile.lastLatencyMs} ms` : ""}
                  </span>
                </div>
                <StatusBadge status={profile?.status || "incomplete"} />
              </div>

              {!ai.data.catalog.bridgeReady ? (
                <div className="inline-notice inline-notice--warning" style={{ marginTop: 12 }}>
                  <div>
                    <strong>pi-ai 橋接服務未就緒</strong>
                    <span>目前僅顯示備援清單，請確認 Node.js 環境與 ai-bridge 相依套件是否正常啟動。</span>
                  </div>
                </div>
              ) : null}

              {actionError ? (
                <div className="inline-notice inline-notice--error" style={{ marginTop: 12 }}>
                  <div><strong>操作未完成</strong><span>{actionError}</span></div>
                </div>
              ) : null}

              {savedNotice ? (
                <div className="inline-notice inline-notice--success" style={{ marginTop: 12 }}>
                  <CheckCircle2 size={17} />
                  <div><strong>狀態已更新</strong><span>{savedNotice}</span></div>
                </div>
              ) : null}

              <div className="ai-model-grid">
                <form
                  className="ai-model-card"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveModel.mutate();
                  }}
                >
                  <h3>使用哪個模型？</h3>

                  <label className="ai-field">
                    <span>接入方式</span>
                    <select
                      value={`${draft.authType}:${draft.providerId}`}
                      onChange={(event) => void handleConnectionChange(event.target.value)}
                    >
                      {connectionOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>

                  {draft.providerId === "custom" ? (
                    <>
                      <label className="ai-field">
                        <span>API 網址（Base URL）</span>
                        <div className="input-with-icon">
                          <Cloud size={15} />
                          <input
                            type="url"
                            required
                            value={draft.baseUrl}
                            onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
                            placeholder={
                              ai.data.catalog.allowLocalCustom
                                ? "https://api.example.com/v1 或 http://127.0.0.1:11434/v1"
                                : "https://api.example.com/v1"
                            }
                          />
                        </div>
                        <small>
                          {ai.data.catalog.allowLocalCustom
                            ? "遠端端點須使用 HTTPS；本機 Ollama 等服務可使用 http://127.0.0.1 免金鑰連接。"
                            : "目前模式僅允許連線公開 HTTPS 端點。"}
                        </small>
                      </label>

                      <label className="ai-field">
                        <span>模型識別碼（Model ID）</span>
                        <div className="input-with-icon">
                          <Server size={15} />
                          <input
                            required
                            value={draft.modelId}
                            onChange={(event) => setDraft({ ...draft, modelId: event.target.value })}
                            placeholder="例如 qwen3:14b 或 gpt-4.1"
                          />
                        </div>
                      </label>

                      <label className="ai-field">
                        <span>相容介面協定</span>
                        <select
                          value={draft.protocol}
                          onChange={(event) =>
                            setDraft({ ...draft, protocol: event.target.value as ProtocolOption })
                          }
                        >
                          <option value="openai-completions">OpenAI Chat Completions</option>
                          <option value="openai-responses">OpenAI Responses</option>
                          <option value="anthropic-messages">Anthropic Messages</option>
                        </select>
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="ai-field">
                        <span>模型</span>
                        <select
                          value={draft.modelId}
                          onChange={(event) => setDraft({ ...draft, modelId: event.target.value })}
                        >
                          {models.map((item) => (
                            <option key={item.id} value={item.id}>{item.name}</option>
                          ))}
                        </select>
                        <small>清單來自 pi-ai（v{ai.data.catalog.libraryVersion}）；實際可用模型與額度由供應商帳戶決定。</small>
                      </label>

                      {selectedModel?.reasoning ? (
                        <label className="ai-field">
                          <span>思考分析深度</span>
                          <select
                            value={draft.reasoning}
                            onChange={(event) =>
                              setDraft({ ...draft, reasoning: event.target.value as ReasoningOption })
                            }
                          >
                            <option value="low">快速</option>
                            <option value="medium">均衡</option>
                            <option value="high">深入（等待較久）</option>
                          </select>
                        </label>
                      ) : null}
                    </>
                  )}

                  {draft.authType === "api_key" ? (
                    <label className="ai-field">
                      <span>API 金鑰</span>
                      <div className="input-with-icon">
                        <KeyRound size={15} />
                        <input
                          type={showKey ? "text" : "password"}
                          autoComplete="new-password"
                          value={draft.apiKey}
                          onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
                          placeholder={
                            isLoopbackCustom
                              ? "本機模型端點可留空（無需金鑰）"
                              : currentCredConfigured
                                ? "已加密儲存；留空保留現有金鑰"
                                : "貼上此服務的 API 金鑰"
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((value) => !value)}
                          aria-label={showKey ? "隱藏金鑰" : "顯示金鑰"}
                        >
                          {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      <small>此方式由 API 供應商計費，與訂閱額度分開；金鑰僅寫入後端加密 Vault。</small>
                    </label>
                  ) : null}

                  <div className="ai-model-save-row">
                    <span className={`ai-connection${currentCredConfigured ? " is-connected" : ""}`}>
                      {currentCredConfigured ? "已儲存連線憑證" : "尚未授權／尚未填入憑證"}
                    </span>
                    <div className="ai-model-save-actions">
                      <button
                        className="button button--secondary"
                        type="button"
                        disabled={testModel.isPending || profile?.status === "incomplete"}
                        onClick={() => testModel.mutate()}
                      >
                        {testModel.isPending ? <LoaderCircle className="spin" size={15} /> : <Cloud size={15} />}
                        測試連線
                      </button>
                      <button
                        className="button button--primary"
                        type="submit"
                        disabled={saveModel.isPending || !isFormValid}
                      >
                        {saveModel.isPending ? <LoaderCircle className="spin" size={15} /> : <Save size={15} />}
                        儲存模型設定
                      </button>
                    </div>
                  </div>
                </form>

                <div className="ai-model-side">
                  {draft.authType === "oauth" ? (
                    <section className="ai-model-card ai-subscription-card">
                      <span className="eyebrow">
                        {draft.providerId === "openai-codex" ? "CHATGPT PLUS / PRO" : "ACCOUNT CONNECTION"}
                      </span>
                      <h3>
                        {draft.providerId === "openai-codex"
                          ? "登入 Codex 訂閱"
                          : `登入 ${activeProvider?.name.replace(" API", "") || "訂閱帳號"}`}
                      </h3>
                      <p>使用你的帳戶授權。帳號密碼只在供應商自己的登入頁輸入，本平台不接觸密碼。</p>

                      {draft.providerId === "openai-codex" ? (
                        <div className="ai-auth-mode-tabs">
                          <button
                            type="button"
                            className={codexLoginMode === "device" ? "is-active" : ""}
                            onClick={() => setCodexLoginMode("device")}
                          >
                            裝置碼登入（遠端／手機適用）
                          </button>
                          <button
                            type="button"
                            className={codexLoginMode === "browser" ? "is-active" : ""}
                            onClick={() => setCodexLoginMode("browser")}
                          >
                            本機瀏覽器授權（OAuth 回呼）
                          </button>
                        </div>
                      ) : null}

                      {draft.providerId === "openai-codex" && codexLoginMode === "device" ? (
                        codexFlow ? (
                          <div className="ai-device-login" aria-live="polite">
                            <span>1. 複製這組裝置碼</span>
                            <div className="ai-device-code">
                              <code>{codexFlow.userCode}</code>
                              <button
                                type="button"
                                className="icon-button"
                                aria-label="複製裝置碼"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(codexFlow.userCode);
                                    setCodexCopied(true);
                                  } catch {
                                    setActionError("無法自動複製，請手動複製裝置碼。");
                                  }
                                }}
                              >
                                {codexCopied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                              </button>
                            </div>
                            <a
                              className="button button--primary button--full"
                              href={codexFlow.verificationUri}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              2. 前往 OpenAI 登入並輸入裝置碼 <ExternalLink size={15} />
                            </a>
                            <small>
                              <LoaderCircle className="spin" size={13} /> 等待授權中，完成後將自動儲存憑證。裝置碼有效 15 分鐘。
                            </small>
                            <button
                              className="button button--ghost"
                              type="button"
                              onClick={() => void cancelOngoingLogin()}
                            >
                              取消本次登入
                            </button>
                          </div>
                        ) : (
                          <button
                            className="button button--primary button--full"
                            type="button"
                            onClick={() => void startCodexDevice()}
                          >
                            <ExternalLink size={15} />
                            {currentCredConfigured ? "重新登入 ChatGPT 訂閱" : "開始 ChatGPT 訂閱登入"}
                          </button>
                        )
                      ) : oauthSession?.status === "pending" ? (
                        <div className="ai-device-login">
                          {oauthSession.events?.map((event, index) =>
                            event.type === "auth_url" && event.url ? (
                              <a
                                key={index}
                                className="button button--primary button--full"
                                href={event.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                前往供應商授權頁 <ExternalLink size={15} />
                              </a>
                            ) : event.type === "device_code" && event.verificationUri ? (
                              <div key={index} className="ai-device-code-inline">
                                <code>{event.userCode}</code>
                                <a href={event.verificationUri} target="_blank" rel="noopener noreferrer">
                                  開啟裝置授權頁 <ExternalLink size={14} />
                                </a>
                              </div>
                            ) : event.message ? (
                              <small key={index}>{event.message}</small>
                            ) : null,
                          )}

                          {oauthSession.prompt ? (
                            <form
                              className="ai-oauth-reply"
                              onSubmit={async (event) => {
                                event.preventDefault();
                                if (!oauthReply.trim() || !oauthSession.prompt) return;
                                try {
                                  await api.replyOAuthLogin(
                                    oauthSession.id,
                                    oauthSession.prompt.id,
                                    oauthReply.trim(),
                                  );
                                  setOauthReply("");
                                } catch (error) {
                                  setActionError(error instanceof Error ? error.message : "提交授權回覆失敗");
                                }
                              }}
                            >
                              <label>
                                <span>{oauthSession.prompt.message}</span>
                                {oauthSession.prompt.type === "select" && oauthSession.prompt.options ? (
                                  <select
                                    value={oauthReply}
                                    onChange={(event) => setOauthReply(event.target.value)}
                                  >
                                    <option value="">請選擇登入方式</option>
                                    {oauthSession.prompt.options.map((opt) => (
                                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    value={oauthReply}
                                    autoComplete="off"
                                    placeholder={oauthSession.prompt.placeholder || "貼上授權碼或回呼網址"}
                                    onChange={(event) => setOauthReply(event.target.value)}
                                  />
                                )}
                              </label>
                              <button className="button button--secondary" type="submit" disabled={!oauthReply.trim()}>
                                繼續授權
                              </button>
                            </form>
                          ) : null}

                          <button
                            className="button button--ghost"
                            type="button"
                            onClick={() => void cancelOngoingLogin()}
                          >
                            取消本次登入
                          </button>
                        </div>
                      ) : (
                        <button
                          className="button button--primary button--full"
                          type="button"
                          onClick={() => void startOAuth()}
                        >
                          <ExternalLink size={15} />
                          {currentCredConfigured ? "重新授權帳號" : "開始帳號授權登入"}
                        </button>
                      )}

                      {draft.providerId === "openai-codex" ? (
                        <small>
                          若 OpenAI 提示未啟用裝置碼登入，請至 ChatGPT「設定 → 安全性」開啟後再試。{" "}
                          <a href="https://developers.openai.com/codex/auth" target="_blank" rel="noopener noreferrer">
                            登入說明 <ExternalLink size={12} />
                          </a>
                        </small>
                      ) : null}
                    </section>
                  ) : null}

                  <section className="ai-model-card">
                    <h3><ShieldCheck size={17} /> 連線與隱私</h3>
                    <p>
                      所有 OAuth 權杖與 API 金鑰僅由後端以 AES-256-GCM 加密儲存於本機伺服器憑證庫（<code>data/ai-vault/</code>），前端頁面只接收連線狀態與模型目錄，無法讀取明文憑證。
                    </p>
                    <p>
                      詢問時僅將檢索到的證據片段與問題送往選定模型；資料匯入時則將段落證據送往選定模型生成結構化知識。
                    </p>
                    {currentCredConfigured && !(draft.providerId === "custom" && isLoopbackCustom) ? (
                      <button
                        className="button button--ghost"
                        type="button"
                        disabled={logoutProvider.isPending}
                        onClick={() => {
                          if (!confirmDisconnect) {
                            setConfirmDisconnect(true);
                          } else {
                            logoutProvider.mutate();
                          }
                        }}
                      >
                        <LogOut size={15} />
                        {confirmDisconnect ? "再次點擊確認移除此模型連線" : "移除此模型連線"}
                      </button>
                    ) : null}
                  </section>

                  <p className="ai-help-footnote">
                    模型接入採用{" "}
                    <a
                      href="https://github.com/earendil-works/pi/blob/main/packages/ai/README.md"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      pi-ai
                    </a>
                    （靜態 OAuth 註冊架構）。訂閱資格與額度依各供應商規則。
                  </p>
                </div>
              </div>

              {profile?.lastError ? (
                <div className="connection-result" style={{ marginTop: 14 }}>
                  <div>
                    <StatusBadge status={profile.status} />
                    <span>最近錯誤紀錄</span>
                  </div>
                  <p>{profile.lastError}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="settings-section">
          <header className="settings-section__header--split">
            <div className="settings-section__icon"><Layers size={19} /></div>
            <div className="settings-section__copy">
              <h2>知識工作區</h2>
              <p>管理多個彼此隔離的知識庫工作區。上方 AI 模型服務與下方外觀設定由所有工作區共享。</p>
            </div>
            <button
              className="button button--secondary settings-ws-manage-btn"
              type="button"
              onClick={() => setWorkspaceDrawerOpen(true)}
            >
              <FolderKanban size={15} /> 管理或新建工作區
            </button>
          </header>
          <div className="settings-ws-list">
            {(bootstrap.data?.workspaces ?? []).map((ws) => (
              <div key={ws.projectId} className={`settings-ws-row${ws.isActive ? " is-active" : ""}`}>
                <div>
                  <strong>
                    {ws.name}
                    {ws.isActive ? <span className="ws-badge ws-badge--active">目前使用中</span> : null}
                    {ws.isBuiltin ? <span className="ws-badge ws-badge--builtin">內置保護</span> : null}
                  </strong>
                  <span>
                    {ws.domainTemplate === "retail" ? "零售營運" : "通用知識"}模板 · {ws.sourceCount} 份資料 · {ws.knowledgeCount} 條知識 · {ws.relationCount} 條關係
                  </span>
                </div>
                {!ws.isActive ? (
                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={activateWorkspace.isPending}
                    onClick={() => activateWorkspace.mutate(ws.projectId)}
                  >
                    切換
                  </button>
                ) : null}
                {ws.knowledgeCount > 0 ? (
                  <a
                    className="button button--ghost"
                    href={api.obsidianExportUrl(ws.projectId, true)}
                    download
                    title="匯出為 Obsidian Vault (.zip)"
                  >
                    <Download size={14} /> 匯出 Vault
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <header className="settings-section__header--split">
            <div className="settings-section__icon"><PlugZap size={19} /></div>
            <div className="settings-section__copy">
              <h2>Agent 接取（MCP Server）</h2>
              <p>讓 Claude Code、Cursor、Antigravity 等外部 AI Agent 唯讀查詢本機多工作區知識、字元級原文證據與圖譜鄰居。</p>
            </div>
            <button
              className="button button--secondary settings-ws-manage-btn"
              type="button"
              disabled={testMcpConnection.isPending}
              onClick={() => testMcpConnection.mutate()}
            >
              {testMcpConnection.isPending ? <LoaderCircle className="spin" size={14} /> : <Play size={14} />}
              即時測試 MCP 連線
            </button>
          </header>
          {mcpInfo.isLoading ? <LoadingState label="正在讀取 MCP 接取設定" /> : null}
          {mcpInfo.data ? (
            <div className="mcp-panel">
              <div className="mcp-summary-strip">
                <span className="ws-badge ws-badge--active">唯讀安全模式</span>
                <span>協定 {mcpInfo.data.protocolVersion}</span>
                <span>·</span>
                <span>{mcpInfo.data.tools.length} 項唯讀工具</span>
                <span>·</span>
                <span>HTTP 端點：<code>{mcpInfo.data.httpUrl}</code></span>
              </div>

              {mcpTestState ? (
                <div className={`mcp-test-result${mcpTestState.ok ? " is-ok" : " is-err"}`}>
                  {mcpTestState.ok ? (
                    <>
                      <CheckCircle2 size={16} />
                      <div>
                        <strong>MCP 服務正常回應（{mcpTestState.latencyMs} ms）</strong>
                        <span>
                          已驗證 {mcpTestState.toolCount} 項工具，共可查詢 {mcpTestState.workspaces.length} 個工作區：
                          {mcpTestState.workspaces.join("、")}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <strong>MCP 連線測試失敗</strong>
                      <span>{mcpTestState.error}</span>
                    </div>
                  )}
                </div>
              ) : null}

              <div className="mcp-config-box">
                <div className="mcp-config-box__bar">
                  <div className="mcp-tabs" role="tablist" aria-label="MCP 客戶端設定格式">
                    {(
                      [
                        ["claudeCode", "Claude Code（Stdio）"],
                        ["cursor", "Cursor（Stdio）"],
                        ["antigravity", "Antigravity（Stdio）"],
                        ["streamableHttp", "Streamable HTTP"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={mcpTab === key}
                        className={mcpTab === key ? "is-active" : ""}
                        onClick={() => {
                          setMcpTab(key);
                          setMcpCopied(false);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(mcpInfo.data.configs[mcpTab]);
                      setMcpCopied(true);
                      window.setTimeout(() => setMcpCopied(false), 1800);
                    }}
                  >
                    {mcpCopied ? <Check size={14} /> : <Copy size={14} />}
                    {mcpCopied ? "已複製設定" : "一鍵複製設定"}
                  </button>
                </div>
                <pre className="mcp-code-block"><code>{mcpInfo.data.configs[mcpTab]}</code></pre>
                <small className="mcp-config-hint">
                  Stdio 模式會直接讀取本機 SQLite 知識庫（無須先開啟瀏覽器頁面），且嚴格唯讀不暴露任何 API 金鑰。
                </small>
              </div>

              <div className="mcp-tools-grid">
                {mcpInfo.data.tools.map((tool) => (
                  <div key={tool.name} className="mcp-tool-card">
                    <code>{tool.name}</code>
                    <span>{tool.description}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="settings-section">
          <header>
            <div className="settings-section__icon"><Palette size={19} /></div>
            <div><h2>外觀</h2><p>主題會同步適配知識問答、資料閱讀與知識圖譜。</p></div>
          </header>
          {appearance.isLoading ? <LoadingState label="正在讀取外觀設定" /> : null}
          {appearance.data ? (
            <div className="appearance-settings">
              <div className="theme-options" role="radiogroup" aria-label="主題模式">
                <button className={currentAppearance.themePreference === "system" ? "is-active" : ""} onClick={() => updateTheme("system")} type="button"><span className="theme-preview theme-preview--system"><i /><i /></span><strong>跟隨系統</strong><small>自動使用系統外觀</small></button>
                <button className={currentAppearance.themePreference === "light" ? "is-active" : ""} onClick={() => updateTheme("light")} type="button"><span className="theme-preview theme-preview--light"><Sun size={18} /></span><strong>淺色</strong><small>明亮清晰的閱讀環境</small></button>
                <button className={currentAppearance.themePreference === "dark" ? "is-active" : ""} onClick={() => updateTheme("dark")} type="button"><span className="theme-preview theme-preview--dark"><Moon size={18} /></span><strong>深色</strong><small>沉浸式圖譜與問答</small></button>
              </div>
              <div className="setting-row"><div><strong>減少動態效果</strong><span>降低頁面轉場、圖譜粒子與持續動畫。</span></div><button className={`switch${currentAppearance.reduceMotion ? " is-on" : ""}`} type="button" role="switch" aria-checked={currentAppearance.reduceMotion} onClick={() => updateMotion(!currentAppearance.reduceMotion)}><i /></button></div>
            </div>
          ) : null}
        </section>

        <section className="settings-section product-info">
          <img src="/ff-llm-wiki-logo.png" alt="FF - LLM Wiki知識庫 Logo" />
          <div><h2>FF - LLM Wiki知識庫</h2><p>從原始資料生成可閱讀、可互聯、可追溯的知識，並據此提供帶引用的問答。</p><span>版本 0.1.0</span></div>
          <small>@2026 賦範空間 獨家自研</small>
        </section>
      </div>
    </div>
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
