export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface ApiErrorShape {
  code: string;
  message: string;
  retryable: boolean;
  objectId?: string | null;
}

export interface SnapshotSummary {
  snapshotId: string;
  version: string;
  status: string;
  acceptedAt: string;
  knowledgeCount: number;
  relationCount: number;
  evidenceCount: number;
  sourceVersionCount: number;
  modelId?: string | null;
}

export interface Appearance {
  themePreference: ThemePreference;
  reduceMotion: boolean;
  updatedAt?: string | null;
}

export interface ModelProfile {
  profileId: string | null;
  name: string;
  authType?: "oauth" | "api_key";
  providerId?: string;
  baseUrl: string;
  modelId: string;
  protocol?: "openai-completions" | "openai-responses" | "anthropic-messages";
  reasoning?: "low" | "medium" | "high";
  keyConfigured: boolean;
  credentialMask: string | null;
  status: "incomplete" | "untested" | "available" | "unavailable";
  lastTestedAt: string | null;
  lastLatencyMs: number | null;
  lastError: string | null;
  available?: boolean;
  message?: string;
}

export interface AIModelOption {
  id: string;
  name: string;
  image?: boolean;
  reasoning?: boolean;
}

export interface AIProviderInfo {
  id: string;
  name: string;
  apiKey: boolean;
  oauth: boolean;
  subscription: boolean;
  loginLabel: string;
  configured: boolean;
  credentialType: "oauth" | "api_key" | null;
  models: AIModelOption[];
}

export interface CodexDeviceFlow {
  flowId: string;
  userCode: string;
  verificationUri: string;
  expiresAt: number;
  intervalSeconds: number;
  status: "pending" | "connected";
  waitMs?: number;
}

export interface AICatalog {
  providers: AIProviderInfo[];
  customConfigured: boolean;
  allowLocalCustom: boolean;
  pendingCodex: CodexDeviceFlow | null;
  libraryVersion: string;
  bridgeReady?: boolean;
}

export interface AISettingsState {
  profile: ModelProfile;
  catalog: AICatalog;
}

export interface OAuthLoginPrompt {
  id: string;
  type: "manual_code" | "select" | "text" | string;
  message: string;
  placeholder?: string;
  options?: Array<{ id: string; label: string }>;
}

export interface OAuthLoginSession {
  id: string;
  providerId: string;
  status: "pending" | "complete" | "error" | "cancelled";
  phase: string;
  events: Array<{ type: string; url?: string; verificationUri?: string; userCode?: string; message?: string }>;
  prompt?: OAuthLoginPrompt;
  error?: string;
  catalog?: AICatalog;
}

export interface ConversationSummary {
  conversationId: string;
  projectId: string;
  title: string;
  contextKnowledgeIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CompileRun {
  runId: string;
  status: string;
  stage: string;
  sourceVersionIds: string[];
  counts: Record<string, number>;
  issues: Array<{ code: string; message: string; object?: string }>;
  modelId?: string | null;
  publishedSnapshotId?: string | null;
  superseded?: boolean;
  canRetry?: boolean;
  error?: ApiErrorShape | null;
  createdAt: string;
  updatedAt: string;
}

export interface DomainTemplateOption {
  id: "general" | "retail";
  name: string;
  description: string;
  domains: Array<{ id: string; name: string; en: string; color: string }>;
}

export interface WorkspaceSummary {
  projectId: string;
  name: string;
  description: string;
  domainTemplate: "general" | "retail";
  isBuiltin: boolean;
  isActive: boolean;
  sourceCount: number;
  knowledgeCount: number;
  relationCount: number;
  currentSnapshotId: string | null;
  initializedAt: string | null;
  updatedAt: string | null;
}

export interface Bootstrap {
  productName: string;
  attribution: string;
  project: {
    projectId: string;
    name: string;
    description: string;
    domainTemplate: "general" | "retail";
    isBuiltin: boolean;
    sourceCount: number;
    sourceVersionCount: number;
    seededVersion: string | null;
  };
  workspaces: WorkspaceSummary[];
  domainTemplates: DomainTemplateOption[];
  snapshot: SnapshotSummary | null;
  appearance: Appearance;
  model: ModelProfile;
  activeCompileRuns: CompileRun[];
  recentConversations: ConversationSummary[];
}

export interface SourceSummary {
  sourceId: string;
  title: string;
  filename: string;
  domain: string;
  documentType: string;
  currentVersionId: string;
  versionCount: number;
  status: string;
  knowledgeCount: number;
  importedAt: string;
  updatedAt: string;
}

export interface SourceVersion {
  sourceVersionId: string;
  sourceId: string;
  version: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  supersedes: string | null;
  status: string;
  createdAt: string;
  content?: string;
  title?: string;
  readOnly?: boolean;
}

export interface SourceDetail extends SourceSummary {
  versions: SourceVersion[];
}

export interface KnowledgeSummary {
  knowledgeId: string;
  snapshotId: string;
  slug: string;
  title: string;
  type: string;
  domain: string;
  summary: string;
  reviewStatus: string;
  sourceCount: number;
  updatedAt: string;
}

export interface Evidence {
  evidenceId: string;
  sourceId: string;
  sourceVersionId: string;
  sourceTitle: string;
  knowledgeId?: string;
  knowledgeTitle?: string;
  kind?: string;
  charStart: number;
  charEnd: number;
  quote: string;
  context?: string;
  contextStart?: number;
  matchStart?: number;
  matchEnd?: number;
  accessible?: boolean;
}

export interface KnowledgeRelation {
  relationId: string;
  sourceKnowledgeId: string;
  targetKnowledgeId: string;
  type: string;
  directed: boolean;
  weight: number;
  reviewStatus: string;
  evidenceIds: string[];
  relatedKnowledge: KnowledgeSummary | null;
}

export interface KnowledgeDetail extends KnowledgeSummary {
  markdown: string;
  sourceIds: string[];
  sourceVersionIds: string[];
  evidence: Evidence[];
  relations: KnowledgeRelation[];
}

export interface GraphDomain {
  id: string;
  name: string;
  en: string;
  color: string;
  index: number;
}

export interface GraphNode {
  id: string;
  knowledgeId: string;
  name: string;
  summary: string;
  type: string;
  domain: number;
  domainId: string;
  hub: boolean;
  degree: number;
  sourceCount: number;
  reviewStatus: string;
  index: number;
  x?: number;
  y?: number;
  z?: number;
}

export interface GraphEdge {
  relationId: string;
  source: string | GraphNode;
  target: string | GraphNode;
  type: string;
  directed: boolean;
  weight: number;
  evidenceCount: number;
  evidenceIds: string[];
  reviewStatus: string;
}

export interface GraphProjection {
  snapshotId: string | null;
  domains: GraphDomain[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  layoutSeed: number;
  counts: { nodes: number; edges: number };
}

export interface Citation extends Evidence {
  index: number;
}

export interface AnswerResult {
  answerId: string;
  snapshotId: string;
  status: string;
  content: string;
  citations: Citation[];
  relatedKnowledgeIds: string[];
  evidenceStatus: "pending" | "sufficient" | "limited" | "insufficient";
  retrievedSourceCount: number;
  usedSourceCount: number;
  modelId: string | null;
  error: ApiErrorShape | null;
  completedAt?: string | null;
}

export interface Message {
  messageId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  answer?: AnswerResult;
}

export interface Conversation extends ConversationSummary {
  messages: Message[];
}

export interface SuggestedQuestion {
  questionId: string;
  snapshotId: string;
  text: string;
  relatedKnowledgeIds: string[];
  generatedAt: string;
  stale: boolean;
}

export interface RelationDetail {
  snapshotId: string;
  relationId: string;
  source: KnowledgeSummary;
  target: KnowledgeSummary;
  type: string;
  directed: boolean;
  weight: number;
  reviewStatus: string;
  evidence: Evidence[];
}

export interface McpToolSummary {
  name: string;
  description: string;
}

export interface McpInfo {
  serverName: string;
  serverVersion: string;
  protocolVersion: string;
  readOnly: boolean;
  httpUrl: string;
  stdio: {
    command: string;
    args: string[];
    cwd: string;
  };
  workspaceCount: number;
  tools: McpToolSummary[];
  configs: {
    claudeCode: string;
    cursor: string;
    antigravity: string;
    streamableHttp: string;
  };
}

export interface ImportResponse {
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
}

export interface LintIssue {
  issueId: string;
  category:
    | "missing_evidence"
    | "broken_relation"
    | "orphan_knowledge"
    | "stale_source_version"
    | "near_duplicate_title"
    | "uncompiled_source"
    | string;
  severity: "error" | "warning" | "info";
  objectType: "knowledge" | "relation" | "source";
  objectId: string;
  relatedObjectId?: string;
  title: string;
  message: string;
  suggestion: string;
}

export interface LintReport {
  projectId: string;
  projectName: string;
  snapshot: SnapshotSummary | null;
  checkedAt: string;
  healthScore: number;
  stats: {
    knowledgeCount: number;
    relationCount: number;
    sourceCount: number;
    issueCount: number;
    bySeverity: { error: number; warning: number; info: number };
    byCategory: Record<string, number>;
  };
  issues: LintIssue[];
}

export interface ContradictionItem {
  knowledgeIdA: string;
  titleA: string;
  knowledgeIdB: string;
  titleB: string;
  severity: "error" | "warning";
  reason: string;
  suggestion: string;
}

export interface ContradictionReport {
  projectId: string;
  snapshotId: string;
  checkedPairs: number;
  modelId: string | null;
  checkedAt: string;
  contradictions: ContradictionItem[];
}

export interface SnapshotListItem extends SnapshotSummary {
  modelId: string | null;
  isCurrent: boolean;
}

export interface SnapshotListResponse {
  projectId: string;
  projectName: string;
  currentSnapshotId: string | null;
  items: SnapshotListItem[];
}

export interface SnapshotDiffEntry {
  knowledgeId: string;
  title: string;
  domain: string;
  summary: string;
}

export interface SnapshotDiffModifiedEntry {
  knowledgeId: string;
  title: string;
  previousTitle: string;
  domain: string;
  changedFields: string[];
  previousSummary: string;
  currentSummary: string;
}

export interface SnapshotDiffResponse {
  projectId: string;
  fromSnapshot: SnapshotSummary;
  toSnapshot: SnapshotSummary;
  counts: {
    added: number;
    removed: number;
    modified: number;
    relationsAdded: number;
    relationsRemoved: number;
  };
  added: SnapshotDiffEntry[];
  removed: SnapshotDiffEntry[];
  modified: SnapshotDiffModifiedEntry[];
}

export interface RollbackResponse {
  projectId: string;
  previousSnapshotId: string | null;
  currentSnapshotId: string;
  snapshot: SnapshotSummary;
  bootstrap: Bootstrap;
}

export interface DistillAnswerResponse {
  knowledgeId: string;
  title: string;
  domain: string;
  isUpdate: boolean;
  evidenceCount: number;
  relationCount: number;
  published: boolean;
  snapshotId: string | null;
  run: CompileRun;
  bootstrap: Bootstrap;
}

