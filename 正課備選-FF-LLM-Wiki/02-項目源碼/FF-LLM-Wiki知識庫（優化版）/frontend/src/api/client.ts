import type {
  AICatalog,
  AISettingsState,
  AnswerResult,
  Appearance,
  Bootstrap,
  CodexDeviceFlow,
  CompileRun,
  Conversation,
  ConversationSummary,
  DomainTemplateOption,
  Evidence,
  GraphProjection,
  KnowledgeDetail,
  KnowledgeSummary,
  McpInfo,
  ModelProfile,
  OAuthLoginSession,
  RelationDetail,
  SourceDetail,
  SourceSummary,
  SourceVersion,
  SuggestedQuestion,
  WorkspaceSummary,
} from "./types";

const API_PREFIX = "/api/v1";

export class ApiError extends Error {
  code: string;
  retryable: boolean;

  constructor(code: string, message: string, retryable = false) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.retryable = retryable;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_PREFIX}${path}`, { ...init, headers });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(error?.code ?? "request_failed", error?.message ?? "請求未完成", error?.retryable);
  }
  return payload as T;
}

export const api = {
  bootstrap: () => request<Bootstrap>("/bootstrap"),
  workspaces: () =>
    request<{ items: WorkspaceSummary[]; domainTemplates: DomainTemplateOption[] }>("/workspaces"),
  createWorkspace: (payload: {
    name: string;
    description?: string;
    domainTemplate: "general" | "retail";
    activate?: boolean;
  }) =>
    request<WorkspaceSummary>("/workspaces", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateWorkspace: (projectId: string, payload: { name: string; description?: string }) =>
    request<WorkspaceSummary>(`/workspaces/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  activateWorkspace: (projectId: string) =>
    request<Bootstrap>(`/workspaces/${encodeURIComponent(projectId)}/activate`, {
      method: "POST",
    }),
  deleteWorkspace: (projectId: string, confirmName: string) =>
    request<{ deletedProjectId: string; bootstrap: Bootstrap }>(
      `/workspaces/${encodeURIComponent(projectId)}`,
      {
        method: "DELETE",
        body: JSON.stringify({ confirmName }),
      },
    ),
  obsidianExportUrl: (projectId: string, includeRaw = true) =>
    `${API_PREFIX}/workspaces/${encodeURIComponent(projectId)}/export/obsidian.zip?includeRaw=${includeRaw ? "true" : "false"}`,
  mcpInfo: () => request<McpInfo>("/mcp/info"),
  mcpCall: (method: string, params: Record<string, unknown> = {}, id: number | string = Date.now()) =>
    request<{ jsonrpc: string; id: number | string | null; result?: Record<string, unknown>; error?: { code: number; message: string } }>(
      "/mcp",
      {
        method: "POST",
        body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      },
    ),
  sources: (params = "pageSize=100") =>
    request<{ items: SourceSummary[]; total: number }>(`/sources?${params}`),
  source: (sourceId: string) => request<SourceDetail>(`/sources/${encodeURIComponent(sourceId)}`),
  sourceContent: (versionId: string) =>
    request<SourceVersion>(`/source-versions/${encodeURIComponent(versionId)}/content`),
  importSources: async (files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append("files", file));
    return request<{
      runId: string | null;
      items: Array<{
        filename: string;
        status: string;
        message: string;
        sourceId?: string;
        sourceVersionId?: string;
      }>;
      acceptedCount: number;
      failedCount: number;
    }>("/sources/import", { method: "POST", body: form });
  },
  compileRun: (runId: string) => request<CompileRun>(`/compile-runs/${runId}`),
  compileRuns: (params = "pageSize=100") =>
    request<{ items: CompileRun[] }>(`/compile-runs?${params}`),
  compileReview: (runId: string) =>
    request<CompileRun & {
      knowledgeItems: Array<Record<string, unknown>>;
      relations: Array<Record<string, unknown>>;
      summary: Record<string, number>;
    }>(`/compile-runs/${runId}/review`),
  acceptCompile: (runId: string) =>
    request<{ run: CompileRun; snapshotId: string }>(`/compile-runs/${runId}/accept`, { method: "POST" }),
  retryCompile: (runId: string) =>
    request<CompileRun>(`/compile-runs/${runId}/retry`, { method: "POST" }),
  knowledge: (params = "pageSize=100") =>
    request<{ snapshotId: string | null; items: KnowledgeSummary[]; total: number; domains: Array<{ id: string; name: string; en: string; color: string }> }>(
      `/knowledge?${params}`,
    ),
  knowledgeDetail: (knowledgeId: string) =>
    request<KnowledgeDetail>(`/knowledge/${encodeURIComponent(knowledgeId)}`),
  evidence: (evidenceId: string) => request<Evidence>(`/evidence/${encodeURIComponent(evidenceId)}`),
  relation: (relationId: string) => request<RelationDetail>(`/relations/${encodeURIComponent(relationId)}`),
  graph: () => request<GraphProjection>("/graph"),
  suggestedQuestions: () =>
    request<{ snapshotId: string | null; items: SuggestedQuestion[] }>("/suggested-questions"),
  conversations: () => request<{ items: ConversationSummary[] }>("/conversations"),
  conversation: (conversationId: string) =>
    request<Conversation>(`/conversations/${encodeURIComponent(conversationId)}`),
  createConversation: (contextKnowledgeIds: string[] = []) =>
    request<ConversationSummary>("/conversations", {
      method: "POST",
      body: JSON.stringify({ contextKnowledgeIds }),
    }),
  ask: (conversationId: string, question: string) =>
    request<{ answerId: string; conversationId: string; snapshotId: string; status: string }>(
      `/conversations/${encodeURIComponent(conversationId)}/questions`,
      { method: "POST", body: JSON.stringify({ question }) },
    ),
  answer: (answerId: string) => request<AnswerResult>(`/answers/${answerId}`),
  retryAnswer: (answerId: string) =>
    request<{ answerId: string; conversationId: string }>(`/answers/${answerId}/retry`, { method: "POST" }),
  deepseek: () => request<ModelProfile>("/settings/deepseek"),
  saveDeepseek: (payload: { name: string; baseUrl: string; modelId: string; apiKey?: string }) =>
    request<ModelProfile>("/settings/deepseek", { method: "PUT", body: JSON.stringify(payload) }),
  testDeepseek: () => request<ModelProfile>("/settings/deepseek/test", { method: "POST" }),
  aiSettings: () => request<AISettingsState>("/settings/ai"),
  saveAiSettings: (payload: {
    authType: "oauth" | "api_key";
    providerId: string;
    modelId: string;
    name?: string;
    baseUrl?: string;
    protocol?: "openai-completions" | "openai-responses" | "anthropic-messages";
    reasoning?: "low" | "medium" | "high";
    apiKey?: string;
  }) => request<AISettingsState>("/settings/ai", { method: "PUT", body: JSON.stringify(payload) }),
  testAiSettings: () => request<ModelProfile>("/settings/ai/test", { method: "POST" }),
  logoutAiProvider: (providerId: string) =>
    request<AISettingsState>("/settings/ai/logout", {
      method: "POST",
      body: JSON.stringify({ providerId }),
    }),
  startCodexLogin: () => request<CodexDeviceFlow>("/settings/ai/codex/start", { method: "POST" }),
  pollCodexLogin: (flowId: string) =>
    request<CodexDeviceFlow & { catalog?: AICatalog }>("/settings/ai/codex/poll", {
      method: "POST",
      body: JSON.stringify({ flowId }),
    }),
  cancelCodexLogin: (flowId: string) =>
    request<{ cancelled: boolean }>("/settings/ai/codex/cancel", {
      method: "POST",
      body: JSON.stringify({ flowId }),
    }),
  startOAuthLogin: (providerId: string, returnUrl: string) =>
    request<{ id: string }>("/settings/ai/oauth/start", {
      method: "POST",
      body: JSON.stringify({ providerId, returnUrl }),
    }),
  oauthLoginStatus: (id: string) =>
    request<OAuthLoginSession>(`/settings/ai/oauth/status?id=${encodeURIComponent(id)}`),
  replyOAuthLogin: (id: string, promptId: string, value: string) =>
    request<{ ok: boolean }>("/settings/ai/oauth/reply", {
      method: "POST",
      body: JSON.stringify({ id, promptId, value }),
    }),
  cancelOAuthLogin: (id: string) =>
    request<{ ok: boolean }>("/settings/ai/oauth/cancel", {
      method: "POST",
      body: JSON.stringify({ id }),
    }),
  appearance: () => request<Appearance>("/settings/appearance"),
  saveAppearance: (payload: Appearance) =>
    request<Appearance>("/settings/appearance", { method: "PUT", body: JSON.stringify(payload) }),
};

export interface StreamEvent<T = Record<string, unknown>> {
  type: string;
  data: T;
  id?: string;
}

export function subscribeToEvents(
  path: string,
  eventTypes: string[],
  onEvent: (event: StreamEvent) => void,
  onConnectionError: () => void,
): () => void {
  const source = new EventSource(`${API_PREFIX}${path}`);
  eventTypes.forEach((type) => {
    source.addEventListener(type, (rawEvent) => {
      const event = rawEvent as MessageEvent<string>;
      try {
        onEvent({ type, data: JSON.parse(event.data), id: event.lastEventId });
      } catch {
        onConnectionError();
      }
    });
  });
  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) onConnectionError();
  };
  return () => source.close();
}
